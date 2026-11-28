// Subcategory slugs per category. Mirror of backend/src/listings/subcategories.ts — keep in sync.
import { GOODS_TAXONOMY, MOTORS_TAXONOMY } from './goods-taxonomy';

export interface Subcategory {
  slug: string;
  name: string;
}

export const SUBCATEGORIES: Record<string, Subcategory[]> = {
  goods: GOODS_TAXONOMY.map(({ slug, name }) => ({ slug, name })),
  property: [
    { slug: 'apartments', name: 'Apartments' },
    { slug: 'villas', name: 'Villas' },
    { slug: 'rooms', name: 'Rooms' },
    { slug: 'commercial', name: 'Commercial' },
    { slug: 'holiday-homes', name: 'Holiday homes' },
    { slug: 'short-term-monthly', name: 'Monthly short term' },
    { slug: 'short-term-daily', name: 'Daily short term' },
    { slug: 'new-projects', name: 'New projects' },
    { slug: 'off-plan', name: 'Off-plan' },
    { slug: 'land', name: 'Land' },
    { slug: 'multiple-units', name: 'Multiple units' },
  ],
  motors: MOTORS_TAXONOMY.map(({ slug, name }) => ({ slug, name })),
  jobs: [
    { slug: 'sales', name: 'Sales' },
    { slug: 'accounting-finance', name: 'Accounting & finance' },
    { slug: 'admin-secretarial', name: 'Admin & secretarial' },
    { slug: 'driver-delivery', name: 'Driver & delivery' },
    { slug: 'other', name: 'Other' },
  ],
  services: [
    { slug: 'home-services', name: 'Home services' },
    { slug: 'professional', name: 'Professional' },
    { slug: 'education', name: 'Education' },
    { slug: 'other', name: 'Other' },
  ],
  businesses: [
    { slug: 'for-sale', name: 'For sale' },
    { slug: 'partnership', name: 'Partnership' },
    { slug: 'franchise', name: 'Franchise' },
  ],
};

export function subcategoriesFor(category: string): Subcategory[] {
  return SUBCATEGORIES[category] ?? [];
}

export function findSubcategory(category: string, slug: string | undefined): Subcategory | undefined {
  if (!slug) return undefined;
  return subcategoriesFor(category).find((s) => s.slug === slug);
}
