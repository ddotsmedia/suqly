'use client';

import { GOODS_TAXONOMY, goodsTypes } from '@/lib/goods-taxonomy';

const select = 'mt-1.5 w-full rounded-lg border-2 border-gray-200 bg-white px-3 py-2.5 text-sm outline-hidden focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';
const groups = [...new Set(GOODS_TAXONOMY.map((s) => s.group))];

// Goods have many sub-categories (grouped like Dubizzle's menu) and an item type within each,
// e.g. Mobile phones → Samsung, Furniture → Sofas. The type is stored as attributes.itemType.
export default function GoodsTypePicker({
  subcategory,
  itemType,
  onChange,
}: {
  subcategory: string;
  itemType: string;
  onChange: (next: { subcategory: string; itemType: string }) => void;
}) {
  const types = goodsTypes(subcategory);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block">
        <span className="text-sm font-semibold text-gray-700">Sub-category</span>
        <select
          value={subcategory}
          onChange={(e) => onChange({ subcategory: e.target.value, itemType: '' })}
          className={select}
        >
          <option value="">Choose…</option>
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {GOODS_TAXONOMY.filter((s) => s.group === g).map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      {types.length > 0 && (
        <label className="block">
          <span className="text-sm font-semibold text-gray-700">{subcategory === 'mobile-phones' || subcategory === 'tablets' ? 'Brand' : 'Type'}</span>
          <select value={itemType} onChange={(e) => onChange({ subcategory, itemType: e.target.value })} className={select}>
            <option value="">Choose…</option>
            {types.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}
