import { passwordProblem } from '@/lib/account';

describe('passwordProblem', () => {
  it('accepts a valid first password', () => {
    expect(passwordProblem('long-enough', 'long-enough')).toBeNull();
  });
  it('requires the current password when changing', () => {
    expect(passwordProblem('long-enough', 'long-enough', '')).toMatch(/current password/);
    expect(passwordProblem('long-enough', 'long-enough', 'old-one-1')).toBeNull();
  });
  it('checks length, match and reuse', () => {
    expect(passwordProblem('short', 'short')).toMatch(/at least 8/);
    expect(passwordProblem('x'.repeat(129), 'x'.repeat(129))).toMatch(/at most 128/);
    expect(passwordProblem('long-enough', 'long-enougH')).toMatch(/do not match/);
    expect(passwordProblem('same-pass-1', 'same-pass-1', 'same-pass-1')).toMatch(/different/);
  });
});

import { isPlaceholderEmail, NAME_PROBLEM, passwordPolicyProblem, passwordScore } from '@/lib/account';

describe('password policy (mirrors the API)', () => {
  it('refuses common and personal passwords', () => {
    expect(passwordPolicyProblem('Password123')).toMatch(/easy/);
    expect(passwordPolicyProblem('aaaaaaaaa')).toMatch(/easy/);
    expect(passwordPolicyProblem('sara.k-1990', { email: 'sara.k@x.com' })).toMatch(/email/);
    expect(passwordPolicyProblem('0501234567', { phone: '+971501234567' })).toMatch(/mobile/);
    expect(passwordPolicyProblem('blue camel sunset')).toBeNull();
  });
  it('scores 0–4', () => {
    expect(passwordScore('')).toBe(0);
    expect(passwordScore('password1')).toBe(1);
    expect(passwordScore('blue camel')).toBe(2);
    expect(passwordScore('Blue camel 7')).toBe(4);
  });
  it('checks names and spots placeholder emails', () => {
    expect(NAME_PROBLEM('A')).toMatch(/2 characters/);
    expect(NAME_PROBLEM('visit www.x.com')).toMatch(/link/);
    expect(NAME_PROBLEM('مريم')).toBeNull();
    expect(isPlaceholderEmail('971501234567@suqly.local')).toBe(true);
    expect(isPlaceholderEmail('a@b.co')).toBe(false);
  });
});

import { messagePreview, parseChatPhoto } from '@/lib/chatPhotos';

describe('chat photos', () => {
  const url = 'https://images.suqly.com/chat/chat-0f8fad5b-d9cb-469f-a165-70867728950e.webp';
  it('recognises only chat photo messages', () => {
    expect(parseChatPhoto(`Photo: ${url}`)).toBe(url);
    expect(parseChatPhoto('Photo: https://evil.com/x.png')).toBeNull();
    expect(parseChatPhoto('Hello')).toBeNull();
    expect(messagePreview(`Photo: ${url}`)).toBe('📷 Photo');
    expect(messagePreview('Hi')).toBe('Hi');
  });
});
