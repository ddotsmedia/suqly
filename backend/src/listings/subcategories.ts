// Allowed subcategory slugs per category. Keep in sync with frontend/src/lib/subcategories.ts.
import { GOODS_TAXONOMY, MOTORS_TAXONOMY } from './goods-taxonomy';

export const SUBCATEGORIES: Record<string, string[]> = {
  goods: GOODS_TAXONOMY.map((s) => s.slug),
  property: ['apartments', 'villas', 'rooms', 'commercial', 'holiday-homes', 'short-term-monthly', 'short-term-daily', 'new-projects', 'off-plan', 'land', 'multiple-units'],
  motors: MOTORS_TAXONOMY.map((s) => s.slug),
  jobs: ['sales', 'accounting-finance', 'admin-secretarial', 'driver-delivery', 'other'],
  services: ['home-services', 'professional', 'education', 'other'],
  businesses: ['for-sale', 'partnership', 'franchise'],
};

export function isValidSubcategory(category: string, subcategory: string): boolean {
  return (SUBCATEGORIES[category] ?? []).includes(subcategory);
}
