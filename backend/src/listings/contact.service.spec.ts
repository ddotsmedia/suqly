import { ForbiddenException, HttpException, NotFoundException } from '@nestjs/common';
import { ContactService, CONTACT_REVEALS_PER_DAY } from './contact.service';

const seller = (over: any = {}) => ({ id: 7, phone: '+971501234567', phoneVerified: true, showPhoneContact: true, ...over });
const listing = (over: any = {}) => ({ id: 42, title: 'iPhone 15', status: 'active', user: seller(), ...over });

function make(l: any, used = 0) {
  const listings = { findOne: jest.fn().mockResolvedValue(l) };
  const saved: any[] = [];
  const qb: any = { select: () => qb, addSelect: () => qb, where: () => qb, groupBy: () => qb, getRawMany: jest.fn().mockResolvedValue([{ method: 'call', n: '3' }, { method: 'whatsapp', n: '5' }]) };
  const reveals = {
    count: jest.fn().mockResolvedValue(used),
    create: (x: any) => x,
    save: jest.fn(async (x: any) => saved.push(x)),
    createQueryBuilder: () => qb,
  };
  return { svc: new ContactService(listings as any, reveals as any), saved, reveals };
}

describe('ContactService', () => {
  it('gives the number and a WhatsApp link with the ad, and logs the tap', async () => {
    const { svc, saved } = make(listing());
    const r = await svc.reveal(42, 9, 'whatsapp');
    expect(r.phone).toBe('+971501234567');
    expect(r.telUrl).toBe('tel:+971501234567');
    expect(r.whatsappUrl).toMatch(/^https:\/\/wa\.me\/971501234567\?text=/);
    expect(decodeURIComponent(r.whatsappUrl)).toContain('iPhone 15');
    expect(decodeURIComponent(r.whatsappUrl)).toContain('/listings/42');
    expect(saved).toEqual([{ listingId: 42, viewerId: 9, method: 'whatsapp' }]);
  });

  it('refuses when the seller has not switched it on (default)', async () => {
    const { svc, saved } = make(listing({ user: seller({ showPhoneContact: false }) }));
    await expect(svc.reveal(42, 9, 'call')).rejects.toBeInstanceOf(ForbiddenException);
    expect(saved).toHaveLength(0);
  });

  it('refuses when the phone is not verified', async () => {
    const { svc } = make(listing({ user: seller({ phoneVerified: false }) }));
    await expect(svc.reveal(42, 9, 'call')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('refuses ads that are not active', async () => {
    const { svc } = make(listing({ status: 'sold' }));
    await expect(svc.reveal(42, 9, 'call')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('refuses unknown methods', async () => {
    const { svc } = make(listing());
    await expect(svc.reveal(42, 9, 'sms' as any)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('stops a buyer after the daily limit', async () => {
    const { svc, saved } = make(listing(), CONTACT_REVEALS_PER_DAY);
    await expect(svc.reveal(42, 9, 'call')).rejects.toBeInstanceOf(HttpException);
    expect(saved).toHaveLength(0);
  });

  it('does not count or log the seller opening their own ad', async () => {
    const { svc, saved, reveals } = make(listing());
    await svc.reveal(42, 7, 'call');
    expect(reveals.count).not.toHaveBeenCalled();
    expect(saved).toHaveLength(0);
  });

  it('shows tap counts to the owner only', async () => {
    const { svc } = make(listing());
    await expect(svc.stats(42, 7)).resolves.toEqual({ call: 3, whatsapp: 5 });
    await expect(svc.stats(42, 9)).rejects.toBeInstanceOf(ForbiddenException);
  });
});
