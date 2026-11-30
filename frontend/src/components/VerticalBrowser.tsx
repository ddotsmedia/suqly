'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Loader2, SlidersHorizontal, X } from 'lucide-react';
import ListingCards from '@/components/ListingCards';
import JobAlertButton from '@/components/jobs/JobAlertButton';
import { apiCall } from '@/lib/api';
import { EMIRATES, ListingSummary, readListingsBody } from '@/lib/site';
import { SERVICE_TYPES, EXPERIENCE_LEVELS, JOB_SECTORS, JOB_TYPES, SALARY_FLOORS, WORK_MODES, BEDROOM_OPTIONS, BODY_TYPES, CAR_MAKES, CAR_MODELS, CURRENT_YEAR, FUELS, PROPERTY_TYPES, TRANSMISSIONS } from '@/lib/verticals';

type Vertical = 'motors' | 'property' | 'jobs' | 'services';

// Filters each vertical reads from and writes to the URL, so results can be shared and bookmarked.
const KEYS: Record<Vertical, string[]> = {
  motors: ['emirate', 'make', 'model', 'yearMin', 'yearMax', 'mileageMax', 'transmission', 'fuel', 'bodyType', 'priceMin', 'priceMax', 'sort'],
  property: ['emirate', 'propertyType', 'bedrooms', 'furnished', 'priceMin', 'priceMax', 'sort'],
  jobs: ['q', 'emirate', 'sector', 'jobType', 'workMode', 'experience', 'salaryFrom', 'visa', 'verifiedEmployer', 'walkIn', 'nationals', 'sort'],
  services: ['emirate', 'serviceType', 'licensed', 'sameDay', 'priceMin', 'priceMax', 'sort'],
};

const SORTS = { newest: 'Newest', 'price-asc': 'Price: low to high', 'price-desc': 'Price: high to low' };
const JOB_SORTS = { newest: 'Newest', 'price-desc': 'Highest salary', 'price-asc': 'Lowest salary' };
const PAGE_SIZE = 24;

const fieldClass =
  'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-hidden focus:ring-2 focus:ring-blue-100';

export default function VerticalBrowser({ vertical, fixed: fixedProp }: { vertical: Vertical; fixed?: Record<string, string> }) {
  // Compare fixed filters by value: a new object on every render must not refetch.
  const fixedKey = JSON.stringify(fixedProp ?? {});
  const fixed = useMemo(() => JSON.parse(fixedKey) as Record<string, string>, [fixedKey]);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [items, setItems] = useState<ListingSummary[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Current filter values from the URL, minus anything the page fixes (e.g. make on /motors/toyota).
  const values = useMemo(() => {
    const v: Record<string, string> = {};
    for (const k of KEYS[vertical]) {
      const x = params.get(k);
      if (x && !(k in fixed)) v[k] = x;
    }
    return v;
  }, [params, vertical, fixed]);

  const query = useMemo(() => {
    const q = new URLSearchParams({ category: vertical, limit: String(PAGE_SIZE), ...fixed, ...values });
    return q;
  }, [vertical, fixed, values]);

  useEffect(() => {
    let cancelled = false;
    setItems(null);
    setError('');
    setPage(1);
    apiCall(`/listings?${query.toString()}&page=1`)
      .then((res) => {
        if (cancelled) return;
        const body = readListingsBody(res);
        setItems(body.items);
        setTotal(body.total);
      })
      .catch(() => {
        if (!cancelled) {
          setItems([]);
          setError('Could not load listings. Please try again.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  function setValue(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === 'make') next.delete('model'); // models belong to a make
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function clearAll() {
    router.replace(pathname, { scroll: false });
  }

  async function loadMore() {
    setLoadingMore(true);
    try {
      const res = await apiCall(`/listings?${query.toString()}&page=${page + 1}`);
      setItems((prev) => [...(prev ?? []), ...readListingsBody(res).items]);
      setPage((p) => p + 1);
    } catch {
      setError('Could not load more listings.');
    } finally {
      setLoadingMore(false);
    }
  }

  const activeCount = Object.keys(values).filter((k) => k !== 'sort').length;

  const filters = (
    <div className="space-y-4">
      {!('emirate' in fixed) && (
        <label className="block text-sm font-medium text-gray-700">
          Emirate
          <select value={values.emirate ?? ''} onChange={(e) => setValue('emirate', e.target.value)} className={fieldClass}>
            <option value="">All emirates</option>
            {EMIRATES.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
          </select>
        </label>
      )}

      {vertical === 'motors' && (
        <>
          {!('make' in fixed) && (
            <label className="block text-sm font-medium text-gray-700">
              Make
              <select value={values.make ?? ''} onChange={(e) => setValue('make', e.target.value)} className={fieldClass}>
                <option value="">Any make</option>
                {CAR_MAKES.filter((m) => m !== 'Other').map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
          )}
          <label className="block text-sm font-medium text-gray-700">
            Model
            {(CAR_MODELS[fixed.make ?? values.make ?? ''] ?? []).length ? (
              <select value={values.model ?? ''} onChange={(e) => setValue('model', e.target.value)} className={fieldClass}>
                <option value="">Any model</option>
                {values.model && !CAR_MODELS[fixed.make ?? values.make ?? ''].includes(values.model) && <option value={values.model}>{values.model}</option>}
                {CAR_MODELS[fixed.make ?? values.make ?? ''].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            ) : (
              <input key={values.make ?? ''} defaultValue={values.model ?? ''} placeholder="Choose a make, or type e.g. Camry" onBlur={(e) => setValue('model', e.target.value.trim())} onKeyDown={(e) => e.key === 'Enter' && setValue('model', (e.target as HTMLInputElement).value.trim())} className={fieldClass} />
            )}
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm font-medium text-gray-700">
              Year from
              <select value={values.yearMin ?? ''} onChange={(e) => setValue('yearMin', e.target.value)} className={fieldClass}>
                <option value="">Any</option>
                {Array.from({ length: 30 }, (_, i) => CURRENT_YEAR + 1 - i).map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Year to
              <select value={values.yearMax ?? ''} onChange={(e) => setValue('yearMax', e.target.value)} className={fieldClass}>
                <option value="">Any</option>
                {Array.from({ length: 30 }, (_, i) => CURRENT_YEAR + 1 - i).map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700">
            Max mileage
            <select value={values.mileageMax ?? ''} onChange={(e) => setValue('mileageMax', e.target.value)} className={fieldClass}>
              <option value="">Any</option>
              {[20000, 50000, 80000, 100000, 150000, 200000].map((k) => <option key={k} value={k}>{k.toLocaleString('en-US')} km</option>)}
            </select>
          </label>
          {([['transmission', 'Transmission', TRANSMISSIONS], ['fuel', 'Fuel', FUELS], ['bodyType', 'Body type', BODY_TYPES]] as const).filter(([key]) => !(key in fixed)).map(([key, label, opts]) => (
            <label key={key} className="block text-sm font-medium text-gray-700">
              {label}
              <select value={values[key] ?? ''} onChange={(e) => setValue(key, e.target.value)} className={fieldClass}>
                <option value="">Any</option>
                {Object.entries(opts).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          ))}
        </>
      )}

      {vertical === 'property' && (
        <>
          <label className="block text-sm font-medium text-gray-700">
            Property type
            <select value={values.propertyType ?? ''} onChange={(e) => setValue('propertyType', e.target.value)} className={fieldClass}>
              <option value="">Any</option>
              {Object.entries(PROPERTY_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <fieldset>
            <legend className="text-sm font-medium text-gray-700">Bedrooms</legend>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {BEDROOM_OPTIONS.map((b) => (
                <button
                  key={b.value}
                  type="button"
                  aria-pressed={values.bedrooms === b.value}
                  onClick={() => setValue('bedrooms', values.bedrooms === b.value ? '' : b.value)}
                  className={`min-w-11 rounded-lg border px-2.5 py-1.5 text-sm font-medium ${values.bedrooms === b.value ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-gray-200 bg-white text-gray-700'}`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-medium text-gray-700">
            Furnishing
            <select value={values.furnished ?? ''} onChange={(e) => setValue('furnished', e.target.value)} className={fieldClass}>
              <option value="">Any</option>
              <option value="true">Furnished</option>
              <option value="false">Unfurnished</option>
            </select>
          </label>
        </>
      )}

      {vertical === 'jobs' && (
        <>
          {([['sector', 'Sector', JOB_SECTORS], ['jobType', 'Job type', JOB_TYPES], ['workMode', 'Where', WORK_MODES], ['experience', 'Experience', EXPERIENCE_LEVELS]] as const).filter(([key]) => !(key in fixed)).map(([key, label, opts]) => (
            <label key={key} className="block text-sm font-medium text-gray-700">
              {label}
              <select value={values[key] ?? ''} onChange={(e) => setValue(key, e.target.value)} className={fieldClass}>
                <option value="">Any</option>
                {Object.entries(opts).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          ))}
          <label className="block text-sm font-medium text-gray-700">
            Salary at least
            <select value={values.salaryFrom ?? ''} onChange={(e) => setValue('salaryFrom', e.target.value)} className={fieldClass}>
              <option value="">Any</option>
              {SALARY_FLOORS.map((n) => <option key={n} value={n}>AED {n.toLocaleString('en-US')} / month</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={values.visa === 'true'} onChange={(e) => setValue('visa', e.target.checked ? 'true' : '')} className="h-4 w-4 rounded" />
            Visa provided
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={values.verifiedEmployer === 'true'} onChange={(e) => setValue('verifiedEmployer', e.target.checked ? 'true' : '')} className="h-4 w-4 rounded" />
            Verified employers only
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={values.walkIn === 'true'} onChange={(e) => setValue('walkIn', e.target.checked ? 'true' : '')} className="h-4 w-4 rounded" />
            Walk-in interviews
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={values.nationals === 'true'} onChange={(e) => setValue('nationals', e.target.checked ? 'true' : '')} className="h-4 w-4 rounded" />
            UAE nationals preferred
          </label>
        </>
      )}

      {vertical === 'services' && (
        <>
          {!('serviceType' in fixed) && (
            <label className="block text-sm font-medium text-gray-700">
              Service
              <select value={values.serviceType ?? ''} onChange={(e) => setValue('serviceType', e.target.value)} className={fieldClass}>
                <option value="">Any</option>
                {Object.entries(SERVICE_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          )}
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={values.licensed === 'true'} onChange={(e) => setValue('licensed', e.target.checked ? 'true' : '')} className="h-4 w-4 rounded" />
            Licensed businesses only
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={values.sameDay === 'true'} onChange={(e) => setValue('sameDay', e.target.checked ? 'true' : '')} className="h-4 w-4 rounded" />
            Same-day service
          </label>
        </>
      )}

      {vertical !== 'jobs' && <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm font-medium text-gray-700">
          Min price
          <input type="number" inputMode="numeric" min={0} defaultValue={values.priceMin ?? ''} onBlur={(e) => setValue('priceMin', e.target.value)} className={fieldClass} placeholder="AED" />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Max price
          <input type="number" inputMode="numeric" min={0} defaultValue={values.priceMax ?? ''} onBlur={(e) => setValue('priceMax', e.target.value)} className={fieldClass} placeholder="AED" />
        </label>
      </div>}
      {activeCount > 0 && (
        <button type="button" onClick={clearAll} className="inline-flex items-center gap-1 text-sm font-semibold text-red-600 hover:underline">
          <X className="h-4 w-4" aria-hidden="true" /> Clear filters
        </button>
      )}
    </div>
  );

  return (
    <section className="max-w-7xl mx-auto px-4 py-8 grid gap-6 lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-gray-900"><SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filters</h2>
          {filters}
        </div>
      </aside>

      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-600" aria-live="polite">
            {items === null ? 'Loading…' : `${total.toLocaleString('en-US')} ${vertical === 'jobs' ? (total === 1 ? 'job' : 'jobs') : vertical === 'services' ? (total === 1 ? 'provider' : 'providers') : total === 1 ? 'listing' : 'listings'}`}
          </p>
          {values.q && (
            <button type="button" onClick={() => setValue('q', '')} className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 text-sm font-medium text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100">
              &ldquo;{values.q}&rdquo; <X className="h-3.5 w-3.5" aria-label="Clear search" />
            </button>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {vertical === 'jobs' && <JobAlertButton filters={{ ...fixed, ...values }} />}
            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              aria-expanded={showFilters}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filters{activeCount ? ` (${activeCount})` : ''}
            </button>
            <label className="text-sm text-gray-600">
              <span className="sr-only">Sort</span>
              <select value={values.sort ?? 'newest'} onChange={(e) => setValue('sort', e.target.value === 'newest' ? '' : e.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
                {Object.entries(vertical === 'jobs' ? JOB_SORTS : SORTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>
        </div>

        {showFilters && <div className="mb-5 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-gray-100 lg:hidden">{filters}</div>}

        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {items === null ? (
          <div className="flex min-h-screen justify-center py-20 text-gray-400"><Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" /></div>
        ) : (
          <>
            <ListingCards listings={items} emptyText="No listings match these filters yet. Try widening your search." />
            {items.length < total && (
              <div className="mt-8 flex justify-center">
                <button type="button" onClick={loadMore} disabled={loadingMore} className="rounded-xl bg-gray-900 px-6 py-3 font-semibold text-white hover:bg-gray-800 disabled:opacity-50">
                  {loadingMore ? 'Loading…' : 'Show more'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
