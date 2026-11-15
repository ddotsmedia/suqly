import { ClassSerializerInterceptor, Controller, Get, INestApplication } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { User } from './user.entity';
import { Listing } from '../listings/listing.entity';

// Public listing responses embed the seller entity. Private user fields must never reach the client.
const PRIVATE = ['passwordHash', 'email', 'phone', 'emailVerificationTokenHash', 'emailVerificationExpiresAt'];

function seller(): User {
  return Object.assign(new User(), {
    id: 7,
    username: 'seller7',
    displayName: 'Seller Seven',
    phoneVerified: true,
    email: 'seller7@example.com',
    phone: '+971500000007',
    passwordHash: '$2b$10$abcdefghijklmnopqrstuv',
    emailVerificationTokenHash: 'f'.repeat(64),
    emailVerificationExpiresAt: new Date('2026-12-01T00:00:00Z'),
    createdAt: new Date('2026-01-01T00:00:00Z'),
  });
}

@Controller()
class FakeController {
  @Get('listings')
  list() {
    const listing = Object.assign(new Listing(), { id: 1, title: 'Bike', price: 100, user: seller(), images: [] });
    return { success: true, data: [listing], pagination: { page: 1 } };
  }

  @Get('listing')
  one() {
    return { success: true, data: Object.assign(new Listing(), { id: 2, title: 'Desk', user: seller() }) };
  }

  @Get('me')
  me() {
    const u = seller();
    // Mirrors UsersController.getMe: a plain object built for the signed-in user.
    return { success: true, data: { id: u.id, email: u.email, phone: u.phone, displayName: u.displayName } };
  }
}

describe('User serialization (private fields never leak)', () => {
  let app: INestApplication;
  let base: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ controllers: [FakeController] }).compile();
    app = moduleRef.createNestApplication();
    // Same registration as main.ts.
    app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
    await app.listen(0);
    base = await app.getUrl();
  });

  afterAll(() => app.close());

  it('strips private seller fields from listing lists', async () => {
    const body: any = await (await fetch(`${base}/listings`)).json();
    const user = body.data[0].user;
    for (const key of PRIVATE) expect(user).not.toHaveProperty(key);
    expect(user).toMatchObject({ id: 7, displayName: 'Seller Seven', phoneVerified: true });
    expect(body.data[0]).toMatchObject({ id: 1, title: 'Bike', price: 100 });
    expect(JSON.stringify(body)).not.toContain('$2b$');
  });

  it('strips private seller fields from a single listing', async () => {
    const body: any = await (await fetch(`${base}/listing`)).json();
    for (const key of PRIVATE) expect(body.data.user).not.toHaveProperty(key);
    expect(body.data.user.createdAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it("keeps the signed-in user's own email and phone on /users/me-style responses", async () => {
    const body: any = await (await fetch(`${base}/me`)).json();
    expect(body.data).toMatchObject({ email: 'seller7@example.com', phone: '+971500000007' });
  });
});
