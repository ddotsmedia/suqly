import * as fs from 'fs';
import * as path from 'path';
import { GOODS_TAXONOMY, MOTORS_TAXONOMY, isGoodsType, isItemType } from './goods-taxonomy';
import { attributeFilterClauses, sanitizeAttributes } from './listing-attributes';
import { isValidSubcategory } from './subcategories';

describe('goods taxonomy', () => {
  it('is the same file as the frontend copy (apart from the cross-reference comment)', () => {
    const norm = (p: string) => fs.readFileSync(p, 'utf8').replace(/^\/\/ SAME CONTENT as .*$/m, '');
    const front = path.resolve(__dirname, '../../../frontend/src/lib/goods-taxonomy.ts');
    expect(norm(path.resolve(__dirname, 'goods-taxonomy.ts'))).toBe(norm(front));
  });

  it('keeps every sub-category slug that existing ads use, and slugs are unique', () => {
    for (const old of ['electronics', 'mobile-phones', 'furniture', 'home-appliances', 'fashion', 'sports-outdoors', 'other']) {
      expect(isValidSubcategory('goods', old)).toBe(true);
    }
    const slugs = GOODS_TAXONOMY.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of GOODS_TAXONOMY) {
      const types = s.types.map((t) => t.slug);
      expect(new Set(types).size).toBe(types.length);
      for (const t of types) expect(t).toMatch(/^[a-z0-9-]{1,40}$/);
    }
  });

  it('accepts an item type only within its own sub-category', () => {
    expect(isGoodsType('mobile-phones', 'apple')).toBe(true);
    expect(isGoodsType('furniture', 'apple')).toBe(false);
    expect(sanitizeAttributes('goods', { itemType: 'Apple' }, 'mobile-phones')).toEqual({ itemType: 'apple' });
    expect(sanitizeAttributes('goods', { itemType: 'apple' }, 'furniture')).toEqual({});
    expect(sanitizeAttributes('goods', { itemType: 'sofas', evil: 'x' }, 'furniture')).toEqual({ itemType: 'sofas' });
    expect(sanitizeAttributes('goods', { itemType: 'sofas' }, undefined)).toEqual({});
  });

  it('filters search by item type with a bound value, and ignores odd input', () => {
    expect(attributeFilterClauses({ itemType: 'apple' })).toEqual([{ sql: "listing.attributes->>'itemType' = :attrItemType", params: { attrItemType: 'apple' } }]);
    expect(attributeFilterClauses({ itemType: "x'; drop table listings;--" })).toEqual([]);
  });

  it('motors: types belong to their sub-category, cars keep old slugs and use make', () => {
    for (const old of ['used-cars', 'new-cars', 'export-cars', 'rental-cars', 'motorcycles', 'boats', 'number-plates']) {
      expect(isValidSubcategory('motors', old)).toBe(true);
    }
    for (const p of ['apartments', 'villas', 'off-plan', 'commercial', 'rooms', 'land', 'holiday-homes', 'short-term-daily']) {
      expect(isValidSubcategory('property', p)).toBe(true);
    }
    const slugs = MOTORS_TAXONOMY.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(isItemType('motors', 'boats', 'yachts')).toBe(true);
    expect(isItemType('motors', 'used-cars', 'yachts')).toBe(false);
    expect(sanitizeAttributes('motors', { itemType: 'Yachts', year: 2020 }, 'boats')).toEqual({ itemType: 'yachts', year: 2020 });
    expect(sanitizeAttributes('motors', { itemType: 'yachts', make: 'Toyota' }, 'used-cars')).toEqual({ make: 'Toyota' });
    expect(sanitizeAttributes('property', { itemType: 'yachts', purpose: 'rent' }, 'land')).toEqual({ purpose: 'rent' });
  });
});
