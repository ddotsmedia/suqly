'use client';

import { Briefcase, Store, UserRound } from 'lucide-react';
import Link from 'next/link';

export type SellerType = 'individual' | 'business' | 'employer';

export const ACCOUNT_TYPE_TEXT = {
  en: {
    legend: 'I am joining as',
    individual: ['Individual', 'Selling my own personal or used items'],
    business: ['Business', 'Shop, dealer, agent or company selling goods or services'],
    employer: ['Employer', 'Company hiring staff (posting jobs)'],
    businessNote: 'Business sellers must upload a valid UAE trade licence before posting ads.',
    employerNote: 'Anyone can post jobs. Employers can add their trade licence to get a "Verified employer" badge.',
    rules: 'See the rules',
  },
  ar: {
    legend: 'أنضم بصفتي',
    individual: ['فرد', 'أبيع أغراضي الشخصية أو المستعملة'],
    business: ['نشاط تجاري', 'متجر أو تاجر أو وسيط أو شركة تبيع سلعاً أو خدمات'],
    employer: ['صاحب عمل', 'شركة توظّف (نشر وظائف)'],
    businessNote: 'يجب على البائعين التجاريين رفع رخصة تجارية سارية في الإمارات قبل نشر الإعلانات.',
    employerNote: 'يمكن لأي شخص نشر الوظائف. يمكن لأصحاب العمل إضافة رخصتهم التجارية للحصول على شارة "صاحب عمل موثّق".',
    rules: 'اطّلع على القواعد',
  },
};

const ICONS = { individual: UserRound, business: Store, employer: Briefcase };

// Individual / Business / Employer choice, with the trade-licence rule shown right under it.
export default function AccountTypePicker({
  value,
  onChange,
  lang = 'en',
  disabled = false,
}: {
  value: SellerType;
  onChange: (v: SellerType) => void;
  lang?: 'en' | 'ar';
  disabled?: boolean;
}) {
  const t = ACCOUNT_TYPE_TEXT[lang];
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-semibold text-gray-800">{t.legend}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        {(['individual', 'business', 'employer'] as const).map((k) => {
          const Icon = ICONS[k];
          const [label, desc] = t[k];
          const on = value === k;
          return (
            <label
              key={k}
              className={`flex cursor-pointer flex-col rounded-xl border-2 p-3 text-sm transition ${on ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}
            >
              <input type="radio" name="sellerType" value={k} checked={on} onChange={() => onChange(k)} className="sr-only" />
              <span className="flex items-center gap-2 font-semibold text-gray-900">
                <Icon className={`h-4 w-4 ${on ? 'text-blue-600' : 'text-gray-500'}`} aria-hidden="true" />
                {label}
              </span>
              <span className="mt-1 text-xs text-gray-600">{desc}</span>
            </label>
          );
        })}
      </div>
      <p className={`mt-2 rounded-lg px-3 py-2 text-xs ${value === 'business' ? 'bg-amber-50 font-semibold text-amber-900' : 'bg-gray-50 text-gray-600'}`}>
        {value === 'employer' ? t.employerNote : t.businessNote}{' '}
        <Link href="/terms#trade-licence" target="_blank" className="font-semibold text-blue-700 underline">{t.rules}</Link>
      </p>
    </fieldset>
  );
}
