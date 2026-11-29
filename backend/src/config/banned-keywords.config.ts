export const BANNED_KEYWORDS = [
  'casino',
  'gambling',
  'illegal',
  'counterfeit',
  'scam',
];

export const SUSPICIOUS_PATTERNS = [
  'contact me outside',
  'whatsapp only',
  'no inspection',
];

// Job-scam warning signs published by the UAE Ministry of Human Resources (MoHRE):
// fees to get a job, opening a bank account, receiving or moving money, messaging-only contact.
export const JOB_SCAM_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /(registration|processing|visa|recruitment|placement|training|medical|joining|security|application|agency|service)\s+(fee|fees|charges?|cost|deposit)/i, label: 'asks candidates to pay a fee' },
  { re: /\bpay\s+(for\s+)?(your\s+|the\s+)?(visa|job|training|offer|interview|registration)/i, label: 'asks candidates to pay a fee' },
  { re: /open\s+(a\s+|an\s+|new\s+)?(bank\s+)?account/i, label: 'asks candidates to open a bank account' },
  { re: /(share|send)\s+(your\s+)?(bank|account|card)\s+(details|number|info)/i, label: 'asks for bank details' },
  { re: /(receive|transfer|move|forward)\s+(money|funds|payments?)\s+(in|into|to|through|via)/i, label: 'asks candidates to receive or move money' },
  { re: /(contact|reply|apply)\s+(only\s+)?(on|via|through)\s+(whatsapp|telegram)\s+only|only\s+(on\s+|via\s+)?(whatsapp|telegram)/i, label: 'messaging-app contact only' },
  { re: /رسوم\s*(التسجيل|التأشيرة|التوظيف|المعاملة)|ادفع\s*رسوم|فتح\s*حساب\s*بنكي|استلام\s*أموال|تحويل\s*أموال/, label: 'Arabic: fee, bank account or money transfer' },
];

export function jobScamSigns(text: string): string[] {
  if (!text) return [];
  return Array.from(new Set(JOB_SCAM_PATTERNS.filter((p) => p.re.test(text)).map((p) => p.label)));
}
