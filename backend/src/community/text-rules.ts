// Public text (questions, answers, wanted posts) must not carry links or phone numbers:
// contact happens through Suqly chat, which has scam warnings and blocking.
export function publicTextProblem(text: string): string | null {
  if (/https?:\/\/|www\.|\.(com|net|ae|org|io|ly)\b/i.test(text)) return 'Please remove links. Buyers and sellers talk through Suqly chat.';
  if ((text.match(/\d/g) ?? []).length >= 7 && /(\+?\d[\d\s-]{6,})/.test(text)) return 'Please remove phone numbers. Buyers and sellers talk through Suqly chat.';
  if (/@[a-z0-9-]+\.[a-z]{2,}/i.test(text)) return 'Please remove email addresses. Buyers and sellers talk through Suqly chat.';
  return null;
}

export const cleanText = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
