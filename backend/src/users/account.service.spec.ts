import { BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AccountService, isDeletedUser } from './account.service';
import { User } from './user.entity';
import { Listing } from '../listings/listing.entity';
import { SavedSearch } from '../subscriptions/subscription.entity';
import { SavedSearch as ListingSavedSearch } from '../listings/saved-search.entity';
import { WishlistItem, WishlistShare } from '../listings/wishlist.entity';
import { PushSubscription } from '../notifications/push-subscription.entity';
import { Notification } from '../notifications/notification.entity';

describe('AccountService', () => {
  let users: { findOne: jest.Mock; update: jest.Mock };
  let manager: { update: jest.Mock; delete: jest.Mock; query: jest.Mock };
  let service: AccountService;

  beforeEach(() => {
    users = { findOne: jest.fn(), update: jest.fn() };
    manager = { update: jest.fn(), delete: jest.fn(), query: jest.fn(async (sql: string) => (sql.includes('to_regclass') ? [{ t: 'wishlist_items' }] : [])) };
    const dataSource = { transaction: jest.fn(async (fn: any) => fn(manager)) };
    service = new AccountService(users as any, dataSource as any);
  });

  describe('changePassword', () => {
    it('sets a first password without asking for a current one', async () => {
      users.findOne.mockResolvedValue({ id: 1, username: 'a', passwordHash: null });
      await service.changePassword(1, undefined, 'new-password-1');
      const hash = users.update.mock.calls[0][1].passwordHash;
      expect(await bcrypt.compare('new-password-1', hash)).toBe(true);
    });

    it('requires the correct current password when one exists', async () => {
      users.findOne.mockResolvedValue({ id: 1, username: 'a', passwordHash: await bcrypt.hash('old-pass-1', 4) });
      await expect(service.changePassword(1, 'wrong', 'new-password-1')).rejects.toBeInstanceOf(UnauthorizedException);
      await expect(service.changePassword(1, undefined, 'new-password-1')).rejects.toBeInstanceOf(UnauthorizedException);
      expect(users.update).not.toHaveBeenCalled();
      await service.changePassword(1, 'old-pass-1', 'new-password-1');
      expect(users.update).toHaveBeenCalledTimes(1);
    });

    it('rejects short, oversized, common or personal passwords without saving', async () => {
      users.findOne.mockResolvedValue({ id: 1, username: 'a', email: 'ahmed.k@example.com', phone: '+971501234567', passwordHash: null });
      for (const bad of ['short', 'x'.repeat(129), 'password123', 'Password1', 'ahmed.k2024', 'pw01234567']) {
        await expect(service.changePassword(1, undefined, bad)).rejects.toBeInstanceOf(BadRequestException);
      }
      expect(users.update).not.toHaveBeenCalled();
    });

    it('lets an account made by phone code set a first password (no current one to ask for)', async () => {
      users.findOne.mockResolvedValue({ id: 1, username: 'a', passwordHash: 'otp-auth' });
      expect(await service.hasPassword(1)).toBe(false);
      await service.changePassword(1, undefined, 'new-password-1');
      expect(users.update).toHaveBeenCalledTimes(1);
    });

    it('refuses the same password again', async () => {
      users.findOne.mockResolvedValue({ id: 1, username: 'a', passwordHash: await bcrypt.hash('old-pass-1', 4) });
      await expect(service.changePassword(1, 'old-pass-1', 'old-pass-1')).rejects.toBeInstanceOf(BadRequestException);
    });

    it('refuses deleted accounts', async () => {
      users.findOne.mockResolvedValue({ id: 1, username: 'deleted-1-abc', passwordHash: null });
      await expect(service.changePassword(1, undefined, 'new-password-1')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('deleteAccount', () => {
    it('needs the exact confirmation word', async () => {
      await expect(service.deleteAccount(1, 'delete')).rejects.toBeInstanceOf(BadRequestException);
      expect(manager.update).not.toHaveBeenCalled();
    });

    it('removes personal data, takes listings down and clears personal lists', async () => {
      users.findOne.mockResolvedValue({ id: 7, username: 'ahmed' });
      await service.deleteAccount(7, 'DELETE');

      const [entity, id, patch] = manager.update.mock.calls[0];
      expect(entity).toBe(User);
      expect(id).toBe(7);
      expect(patch).toMatchObject({ phone: null, displayName: 'Deleted user', avatarUrl: null, bio: null, sellerBio: null });
      expect(patch.username).toMatch(/^deleted-7-[0-9a-f]{12}$/);
      expect(patch.email).toMatch(/^deleted-7-[0-9a-f]{12}@deleted\.invalid$/);
      expect(patch.passwordHash).toMatch(/^\$2[aby]\$/);
      expect(isDeletedUser({ username: patch.username })).toBe(true);

      expect(manager.update).toHaveBeenCalledWith(Listing, { userId: 7 }, { status: 'expired' });
      for (const e of [SavedSearch, ListingSavedSearch, WishlistItem, WishlistShare, PushSubscription, Notification]) {
        expect(manager.delete).toHaveBeenCalledWith(e, { userId: 7 });
      }
    });

    it('cannot delete an account twice', async () => {
      users.findOne.mockResolvedValue({ id: 7, username: 'deleted-7-abc' });
      await expect(service.deleteAccount(7, 'DELETE')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  it('treats missing users as deleted', () => {
    expect(isDeletedUser(null)).toBe(true);
    expect(isDeletedUser({ username: 'ahmed' })).toBe(false);
  });
});
