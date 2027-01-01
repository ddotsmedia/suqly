import 'reflect-metadata';
import { instanceToPlain } from 'class-transformer';
import { publicListing } from '../listings/listings.controller';
import { User } from './user.entity';

// Usernames are built from the phone number or email, so they must never reach the public.
describe('username privacy', () => {
  const user = Object.assign(new User(), { id: 1, username: 'user_971501234567', displayName: 'Sara' });

  it('is left out when a user is serialised, on its own or nested', () => {
    expect(instanceToPlain(user)).not.toHaveProperty('username');
    expect(JSON.stringify(instanceToPlain({ data: { user } }))).not.toContain('971501234567');
  });

  it('is left out of public listing cards', () => {
    const card = publicListing({ user: user as unknown as Record<string, unknown> });
    expect(JSON.stringify(card)).not.toContain('971501234567');
  });
});
