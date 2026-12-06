import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThan, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { User } from '../users/user.entity';
import { Listing } from '../listings/listing.entity';
import { Notification } from '../notifications/notification.entity';
import { AuditLog } from '../subscriptions/subscription.entity';
import { AccountService, isDeletedUser } from '../users/account.service';
import { formatPhone, legacyPhoneDigits, normalizePhone } from '../auth/phone';
import { STAFF_ROLES } from '../common/guards/staff.guard';

type Actor = { id: number; role: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const VERIFY_FLAGS = ['emailVerified', 'phoneVerified', 'idVerified', 'profileVerified'] as const;
const LIVE = ['active', 'reserved', 'pending_review'];

// Account management for staff. Staff accounts can only be changed by admins, nobody can
// act on their own account here, and every change is written to the audit log.
@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
    @InjectRepository(AuditLog) private audit: Repository<AuditLog>,
    private accounts: AccountService,
  ) {}

  private async log(actor: Actor, action: string, id: number, oldValues: unknown, newValues: unknown) {
    await this.audit.save(this.audit.create({ userId: actor.id, action, tableName: 'users', recordId: id, oldValues, newValues }));
  }

  private async target(actor: Actor, id: number, opts: { adminOnly?: boolean } = {}) {
    if (opts.adminOnly && actor.role !== 'admin') throw new ForbiddenException('Only admins can do this');
    if (actor.id === id) throw new BadRequestException('Use your own account settings for your account');
    const user = await this.users.findOne({
      where: { id },
      select: ['id', 'username', 'email', 'phone', 'role', 'displayName', 'sellerBio', 'emailVerified', 'phoneVerified', 'idVerified', 'profileVerified', 'suspendedAt', 'suspensionReason'],
    });
    if (!user || isDeletedUser(user)) throw new NotFoundException('User not found or deleted');
    if ((STAFF_ROLES as readonly string[]).includes(user.role) && actor.role !== 'admin') {
      throw new ForbiddenException('Only admins can change staff accounts');
    }
    return user;
  }

  private notify(userId: number, title: string, body: string) {
    return this.notifications.save(this.notifications.create({ userId, title, body, topic: 'account' }));
  }

  async updateProfile(actor: Actor, id: number, body: { displayName?: unknown; email?: unknown; phone?: unknown; sellerBio?: unknown }) {
    const user = await this.target(actor, id);
    const patch: Partial<User> = {};

    if (body.displayName !== undefined) {
      const name = String(body.displayName ?? '').trim();
      if (name.length < 2 || name.length > 100) throw new BadRequestException('Name must be 2 to 100 characters.');
      patch.displayName = name;
    }
    if (body.email !== undefined) {
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!EMAIL_RE.test(email) || email.length > 255) throw new BadRequestException('Enter a valid email address.');
      if (email !== user.email?.toLowerCase()) {
        const taken = await this.users.createQueryBuilder('u').where('lower(u.email) = :email AND u.id <> :id', { email, id }).getCount();
        if (taken) throw new ConflictException(`The email ${email} is already used by another account.`);
        patch.email = email;
        patch.emailVerified = false; // the new address has not been confirmed
      }
    }
    if (body.phone !== undefined) {
      if (body.phone === null || String(body.phone).trim() === '') {
        patch.phone = null as any;
        patch.phoneVerified = false;
      } else {
        const phone = normalizePhone(String(body.phone));
        if (!phone) throw new BadRequestException('Enter a valid mobile number, e.g. 050 123 4567 or +971 50 123 4567.');
        if (phone !== user.phone) {
          const taken = await this.users
            .createQueryBuilder('u')
            .where("regexp_replace(u.phone, '[^0-9]', '', 'g') IN (:...digits) AND u.id <> :id", { digits: legacyPhoneDigits(phone), id })
            .getCount();
          if (taken) throw new ConflictException(`The mobile number ${formatPhone(phone)} is already used by another account.`);
          patch.phone = phone;
          patch.phoneVerified = false;
        }
      }
    }
    if (body.sellerBio !== undefined) {
      const bio = String(body.sellerBio ?? '').trim();
      if (bio.length > 1000) throw new BadRequestException('About must be at most 1000 characters.');
      patch.sellerBio = bio || (null as any);
    }

    const keys = Object.keys(patch) as (keyof User)[];
    if (!keys.length) return { id, changed: [] };
    await this.users.update({ id }, patch);
    await this.log(actor, 'user.edit', id, Object.fromEntries(keys.map((k) => [k, user[k] ?? null])), patch);
    return { id, changed: keys };
  }

  async setVerification(actor: Actor, id: number, body: Record<string, unknown>) {
    const user = await this.target(actor, id);
    const patch: Record<string, boolean> = {};
    for (const k of VERIFY_FLAGS) if (typeof body?.[k] === 'boolean') patch[k] = body[k] as boolean;
    if (!Object.keys(patch).length) throw new BadRequestException(`Send one of: ${VERIFY_FLAGS.join(', ')}`);
    if (patch.emailVerified && !user.email) throw new BadRequestException('This account has no email to verify.');
    if (patch.phoneVerified && !user.phone) throw new BadRequestException('This account has no mobile number to verify.');
    await this.users.update({ id }, patch);
    await this.log(actor, 'user.verify', id, Object.fromEntries(Object.keys(patch).map((k) => [k, (user as any)[k]])), patch);
    return { id, ...patch };
  }

  async resetPassword(actor: Actor, id: number) {
    const user = await this.target(actor, id, { adminOnly: true });
    const password = randomBytes(12).toString('base64url');
    await this.users.update({ id }, { passwordHash: await bcrypt.hash(password, 10) });
    await this.log(actor, 'user.password.reset', id, null, { by: 'admin' });
    await this.notify(id, 'Your password was reset', 'Suqly support set a new password for your account. Sign in with the password you were given, then change it in Account settings.');
    return { id, email: user.email, password };
  }

  // For a staff member who lost their phone and their recovery codes: turns two-step sign-in off
  // so they can sign in with their password and set it up again. Admin only, and logged.
  async resetTwoStep(actor: Actor, id: number) {
    await this.target(actor, id, { adminOnly: true });
    await this.users.update({ id }, { mfaEnabled: false, mfaSecret: null, mfaRecovery: null, mfaLastStep: null });
    await this.log(actor, 'user.mfa.reset', id, null, { by: 'admin' });
    await this.notify(id, 'Two-step sign-in was turned off', 'Suqly support turned off two-step sign-in for your admin account. Sign in and set it up again under Two-step sign-in.');
    return { id };
  }

  async setAds(actor: Actor, id: number, action: unknown, note: unknown) {
    await this.target(actor, id);
    const text = typeof note === 'string' ? note.trim().slice(0, 300) : '';
    if (action === 'hide') {
      const ads = await this.listings.find({ where: { userId: id, status: In(LIVE) }, select: ['id', 'status'] });
      if (!ads.length) return { id, changed: 0 };
      await this.listings.update({ id: In(ads.map((a) => a.id)) }, { status: 'on_hold' });
      await this.log(actor, 'user.ads.hide', id, { ads: ads.map((a) => ({ id: a.id, status: a.status })) }, { status: 'on_hold', note: text || null });
      await this.notify(id, 'Your ads were taken offline', `Suqly support took your ${ads.length} live ad${ads.length === 1 ? '' : 's'} offline.${text ? ` Reason: ${text}` : ''} Contact support from the Help page if you think this is a mistake.`);
      return { id, changed: ads.length };
    }
    if (action === 'restore') {
      // Only ads taken offline from this page; ads held after a report stay with the Reports/Appeals flow.
      const lastRestore = await this.audit.findOne({ where: { action: 'user.ads.restore', tableName: 'users', recordId: id }, order: { timestamp: 'DESC' } });
      const hides = await this.audit.find({
        where: { action: 'user.ads.hide', tableName: 'users', recordId: id, ...(lastRestore ? { timestamp: MoreThan(lastRestore.timestamp) } : {}) },
        order: { timestamp: 'DESC' },
        take: 20,
      });
      const hidden = [...new Set(hides.flatMap((h: any) => (h.oldValues?.ads ?? []).map((a: { id: number }) => Number(a.id))))];
      const ads = hidden.length ? await this.listings.find({ where: { userId: id, status: 'on_hold', id: In(hidden) }, select: ['id'] }) : [];
      if (!ads.length) return { id, changed: 0 };
      await this.listings.update({ id: In(ads.map((a) => a.id)) }, { status: 'active' });
      await this.log(actor, 'user.ads.restore', id, { status: 'on_hold', ids: ads.map((a) => a.id) }, { status: 'active', note: text || null });
      await this.notify(id, 'Your ads are live again', `${ads.length} of your ad${ads.length === 1 ? ' is' : 's are'} back on Suqly.${text ? ` ${text}` : ''}`);
      return { id, changed: ads.length };
    }
    throw new BadRequestException("Action must be 'hide' or 'restore'");
  }

  // Suspend: the person can no longer sign in or use open sessions, and their live ads go on
  // hold. Unsuspend reverses both, restoring only the ads this suspension took down.
  async suspend(actor: Actor, id: number, reason: unknown) {
    const user = await this.target(actor, id);
    if (user.suspendedAt) throw new ConflictException('This account is already suspended.');
    const text = typeof reason === 'string' ? reason.trim().slice(0, 300) : '';
    if (text.length < 5) throw new BadRequestException('Give a reason (at least 5 characters). The member sees it.');
    const ads = await this.listings.find({ where: { userId: id, status: In(LIVE) }, select: ['id', 'status'] });
    if (ads.length) await this.listings.update({ id: In(ads.map((a) => a.id)) }, { status: 'on_hold' });
    await this.users.update({ id }, { suspendedAt: new Date(), suspensionReason: text });
    await this.log(actor, 'user.suspend', id, { ads: ads.map((a) => ({ id: a.id, status: a.status })) }, { reason: text });
    await this.notify(id, 'Your account is suspended', `Suqly support suspended your account. Reason: ${text} Your ads are offline while it is suspended. Contact support from the Help page if you think this is a mistake.`);
    return { id, suspended: true, adsHeld: ads.length };
  }

  async unsuspend(actor: Actor, id: number) {
    const user = await this.target(actor, id);
    if (!user.suspendedAt) throw new ConflictException('This account is not suspended.');
    const last = await this.audit.findOne({ where: { action: 'user.suspend', tableName: 'users', recordId: id }, order: { timestamp: 'DESC' } });
    const held = ((last?.oldValues as { ads?: { id: number; status: string }[] })?.ads ?? []).map((a) => ({ id: Number(a.id), status: a.status }));
    const still = held.length ? await this.listings.find({ where: { userId: id, status: 'on_hold', id: In(held.map((a) => a.id)) }, select: ['id'] }) : [];
    const stillIds = new Set(still.map((a) => a.id));
    // Put each ad back as it was (active, reserved or awaiting review).
    for (const status of LIVE) {
      const ids = held.filter((a) => a.status === status && stillIds.has(a.id)).map((a) => a.id);
      if (ids.length) await this.listings.update({ id: In(ids) }, { status });
    }
    await this.users.update({ id }, { suspendedAt: null, suspensionReason: null });
    await this.log(actor, 'user.unsuspend', id, { reason: user.suspensionReason }, { adsRestored: still.length });
    await this.notify(id, 'Your account is active again', `Your Suqly account is no longer suspended.${still.length ? ` ${still.length} ad${still.length === 1 ? ' is' : 's are'} back online.` : ''}`);
    return { id, suspended: false, adsRestored: still.length };
  }

  async message(actor: Actor, id: number, title: unknown, body: unknown) {
    await this.target(actor, id);
    const t = typeof title === 'string' ? title.trim() : '';
    const b = typeof body === 'string' ? body.trim() : '';
    if (t.length < 3 || t.length > 120) throw new BadRequestException('Title must be 3 to 120 characters.');
    if (b.length < 5 || b.length > 1000) throw new BadRequestException('Message must be 5 to 1000 characters.');
    await this.notifications.save(this.notifications.create({ userId: id, title: t, body: b, topic: 'announcement' }));
    await this.log(actor, 'user.message', id, null, { title: t, message: b });
    return { id, sent: 1 };
  }

  async deleteAccount(actor: Actor, id: number, confirm: unknown) {
    const user = await this.target(actor, id, { adminOnly: true });
    if (confirm !== 'DELETE') throw new BadRequestException('Type DELETE to confirm.');
    await this.accounts.deleteAccount(id, 'DELETE');
    await this.log(actor, 'user.delete', id, { email: user.email, phone: user.phone, displayName: user.displayName, role: user.role }, { deleted: true });
    return { id, deleted: true };
  }

  async adSummary(id: number) {
    const rows = await this.listings
      .createQueryBuilder('l')
      .select('l.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('l.userId = :id', { id })
      .groupBy('l.status')
      .getRawMany();
    const by = Object.fromEntries(rows.map((r) => [r.status, Number(r.count)]));
    return { live: LIVE.reduce((n, s) => n + (by[s] ?? 0), 0), onHold: by.on_hold ?? 0 };
  }
}
