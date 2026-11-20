import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { publicTextProblem } from './text-rules';
import { codeFor, userIdFor, ReferralsService } from './referrals.service';
import { QuestionsService } from './questions.service';
import { WantedService } from './wanted.service';

describe('public text rules', () => {
  it('blocks links, phone numbers and emails, allows normal questions', () => {
    expect(publicTextProblem('Is the battery original? Any scratches?')).toBeNull();
    expect(publicTextProblem('Price 1,200 for 2 pieces?')).toBeNull();
    expect(publicTextProblem('call me 050 123 4567')).toMatch(/phone/);
    expect(publicTextProblem('see www.cheap.ae')).toMatch(/links/);
    expect(publicTextProblem('mail me at a@b.com')).toMatch(/links|email/);
  });
});

describe('invite codes', () => {
  it('round-trip and reject junk', () => {
    for (const id of [1, 42, 98765]) expect(userIdFor(codeFor(id))).toBe(id);
    expect(userIdFor('s0')).toBeNull();
    expect(userIdFor('hello')).toBeNull();
    expect(userIdFor(codeFor(5).replace(/.$/, 'z'))).toBeNull();
  });

  it('only new accounts can claim, once, and not their own code', async () => {
    const now = new Date();
    const users: any = { findOne: jest.fn(async ({ where }: any): Promise<any> => (where.id === 2 ? { id: 2, createdAt: now, username: 'new' } : where.id === 1 ? { id: 1, username: 'inviter' } : null)) };
    const refs = { findOne: jest.fn(async () => null), save: jest.fn(async (x) => x), create: jest.fn((x) => x) };
    const s = new ReferralsService(refs as any, users as any, {} as any);
    await expect(s.claim(2, codeFor(1))).resolves.toEqual({ claimed: true });
    await expect(s.claim(1, codeFor(1))).resolves.toEqual({ claimed: false });
    users.findOne.mockImplementation(async ({ where }: any) => (where.id === 2 ? { id: 2, createdAt: new Date(Date.now() - 5 * 86400000) } : { id: 1, username: 'x' }));
    await expect(s.claim(2, codeFor(1))).resolves.toEqual({ claimed: false });
  });
});

describe('questions', () => {
  const listing = { id: 9, userId: 1, status: 'active', title: 'Sofa' };
  const make = (open = 0): { s: QuestionsService; notifications: any } => {
    const questions = { count: jest.fn(async () => open), save: jest.fn(async (x) => ({ id: 3, ...x })), create: jest.fn((x) => x), find: jest.fn(async () => [
      { id: 1, askerId: 5, question: 'Q1?', answer: 'Yes', createdAt: new Date() },
      { id: 2, askerId: 6, question: 'Q2?', answer: null, createdAt: new Date() },
    ]) };
    const listings = { findOne: jest.fn(async () => listing) };
    const users = { find: jest.fn(async () => [{ id: 5, displayName: 'Ali' }]) };
    const notifications = { save: jest.fn(), create: jest.fn((x) => x) };
    return { s: new QuestionsService(questions as any, listings as any, users as any, notifications as any), notifications };
  };
  it('asks, notifies the seller, and limits open questions', async () => {
    const { s, notifications } = make();
    await s.ask(9, 5, 'Is it still available?');
    expect(notifications.save).toHaveBeenCalled();
    await expect(s.ask(9, 1, 'My own ad question')).rejects.toBeInstanceOf(BadRequestException);
    await expect(make(3).s.ask(9, 5, 'Another question?')).rejects.toThrow(/Wait for the seller/);
  });
  it('shows answered questions to everyone and unanswered only to the seller and asker', async () => {
    const { s } = make();
    expect((await s.list(9, null)).data.map((q) => q.id)).toEqual([1]);
    expect((await s.list(9, 6)).data.map((q) => q.id)).toEqual([1, 2]);
    expect((await s.list(9, 1)).data).toHaveLength(2);
  });
});

describe('wanted', () => {
  it('validates posts and only lets sellers reply with their own live ad', async () => {
    const wanted = { count: jest.fn(async () => 0), save: jest.fn(async (x) => x), create: jest.fn((x) => x), findOne: jest.fn(async () => ({ id: 1, userId: 2, title: 'iPhone 15', status: 'open', expiresAt: new Date(Date.now() + 86400000) })), increment: jest.fn() };
    const listings = { findOne: jest.fn(async ({ where }: any) => (where.id === 7 ? { id: 7, userId: 3, status: 'active', title: 'iPhone 15 Pro' } : { id: 8, userId: 4, status: 'active' })) };
    const messages = { createMessage: jest.fn() };
    const blocks = { isBlocked: jest.fn(async () => false) };
    const notifications = { save: jest.fn(), create: jest.fn((x) => x) };
    const s = new WantedService(wanted as any, listings as any, {} as any, notifications as any, messages as any, blocks as any);
    await expect(s.create(2, { title: 'iPhone 15 Pro, good battery', category: 'goods', emirate: 'dubai', budget: '3,000' })).resolves.toMatchObject({ budget: 3000, status: 'open' });
    await expect(s.create(2, { title: 'Call 0501234567', category: 'goods', emirate: 'dubai' })).rejects.toThrow(/phone/);
    await expect(s.respond(1, 3, { listingId: 8 })).rejects.toThrow(/one of your ads/);
    await expect(s.respond(1, 2, { listingId: 7 })).rejects.toThrow(/own request/);
    await s.respond(1, 3, { listingId: 7, message: 'Can deliver today' });
    expect(messages.createMessage).toHaveBeenCalledWith(7, 3, 2, expect.stringContaining('Re your Wanted post "iPhone 15"'));
    blocks.isBlocked.mockResolvedValueOnce(true);
    await expect(s.respond(1, 3, { listingId: 7 })).rejects.toBeInstanceOf(ForbiddenException);
  });
});
