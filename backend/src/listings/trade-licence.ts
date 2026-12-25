// Commercial sellers (shops, dealers, agents, companies selling goods or services) must have a UAE
// trade licence on file before posting. Anyone can post job ads; "Employer" is an optional account type
// whose trade licence (for the "Verified employer" badge) stays optional.
export const SELLER_TYPES = ['individual', 'business', 'employer'] as const;
export type SellerType = (typeof SELLER_TYPES)[number];

export const asSellerType = (v: unknown): SellerType | null =>
  SELLER_TYPES.includes(v as SellerType) ? (v as SellerType) : null;

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- category kept so a future rule can target categories
export const needsTradeLicence = (sellerType: string | null | undefined, _category?: string | null) =>
  sellerType === 'business';

export const TRADE_LICENCE_REQUIRED =
  'Business sellers must upload their trade licence before posting ads. Go to Account → Business & trade licence to upload it.';
export const TRADE_LICENCE_REJECTED =
  'Your trade licence was not approved. Upload a valid trade licence at Account → Business & trade licence to post ads.';
