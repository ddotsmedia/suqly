'use client';

import { useState } from 'react';
import { Attributes, EXPERIENCE_LEVELS, PRICE_UNITS, SERVICE_TYPES, JOB_SECTORS, JOB_TYPES, WORK_MODES, BEDROOM_OPTIONS, BODY_TYPES, CAR_MAKES, CAR_MODELS, CAR_YEARS, FUELS, OTHER_MODEL, PROPERTY_TYPES, PURPOSES, RENT_PERIODS, ADVERTISER_TYPES, TRANSMISSIONS, SHARED_PROPERTY_TYPES, TENANT_TYPES, FOOD_PREFERENCES } from '@/lib/verticals';

const inputClass =
  'mt-1.5 w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-gray-900 shadow-xs focus:border-blue-500 focus:outline-hidden focus:ring-4 focus:ring-blue-100';

function Chips({ value, options, onChange, label }: { value: unknown; options: Record<string, string>; onChange: (v: string | undefined) => void; label: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-gray-700">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {Object.entries(options).map(([v, l]) => (
          <button
            key={v}
            type="button"
            aria-pressed={value === v}
            onClick={() => onChange(value === v ? undefined : v)}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
              value === v ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-indigo-300'
            }`}
          >
            {l}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

// Extra fields for motors and property listings. Renders nothing for other categories.
const NO_CAR_DETAILS = ['auto-parts', 'boats', 'number-plates'];

export default function VerticalDetailsFields({
  category,
  subcategory,
  value,
  onChange,
}: {
  category: string;
  subcategory?: string;
  value: Attributes;
  onChange: (next: Attributes) => void;
}) {
  const [customModel, setCustomModel] = useState(false);
  const set = (key: string, v: string | number | boolean | undefined) => onChange({ ...value, [key]: v });
  const str = (k: string) => (value[k] === undefined ? '' : String(value[k]));

  // Car details don't apply to parts, boats or number plates (their type is picked above).
  if (category === 'motors' && subcategory && NO_CAR_DETAILS.includes(subcategory)) return null;
  if (category === 'motors') {
    const models = CAR_MODELS[str('make')] ?? [];
    // A saved model that is not in the list (typed earlier) shows in the text box.
    const typingModel = customModel || (!!str('model') && !models.includes(str('model')));
    return (
      <div className="space-y-5 rounded-2xl bg-blue-50/60 p-5 ring-1 ring-blue-100">
        <p className="text-sm font-semibold text-blue-900">Car details <span className="font-normal text-blue-700">— buyers filter by these</span></p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Make</span>
            <select
              value={str('make')}
              onChange={(e) => {
                const make = e.target.value || undefined;
                // A different make means a different model list, so the old model is cleared.
                onChange({ ...value, make, model: make && CAR_MODELS[make]?.includes(String(value.model)) ? value.model : undefined });
                setCustomModel(false);
              }}
              className={inputClass}
            >
              <option value="">Select make</option>
              {CAR_MAKES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Model</span>
            {models.length && !typingModel ? (
              <select
                value={str('model')}
                onChange={(e) => {
                  if (e.target.value === OTHER_MODEL) {
                    setCustomModel(true);
                    set('model', undefined);
                  } else set('model', e.target.value || undefined);
                }}
                className={inputClass}
              >
                <option value="">Select model</option>
                {models.map((m) => <option key={m} value={m}>{m}</option>)}
                <option value={OTHER_MODEL}>Other (type it)</option>
              </select>
            ) : (
              <div className="relative">
                <input value={str('model')} maxLength={60} autoFocus={customModel} placeholder={str('make') && str('make') !== 'Other' ? 'Type the model' : 'Choose a make first, or type the model'} onChange={(e) => set('model', e.target.value || undefined)} className={inputClass} />
                {models.length > 0 && (
                  <button type="button" onClick={() => { setCustomModel(false); set('model', undefined); }} className="absolute right-3 top-1/2 mt-0.5 -translate-y-1/2 text-xs font-semibold text-blue-600 hover:underline">
                    Pick from list
                  </button>
                )}
              </div>
            )}
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Year</span>
            <select value={str('year')} onChange={(e) => set('year', e.target.value ? Number(e.target.value) : undefined)} className={inputClass}>
              <option value="">Select year</option>
              {CAR_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Mileage (km)</span>
            <input type="number" inputMode="numeric" min={0} value={str('mileage')} placeholder="e.g. 85000" onChange={(e) => set('mileage', e.target.value ? Number(e.target.value) : undefined)} className={inputClass} />
          </label>
        </div>
        <Chips label="Transmission" value={value.transmission} options={TRANSMISSIONS} onChange={(v) => set('transmission', v)} />
        <Chips label="Fuel" value={value.fuel} options={FUELS} onChange={(v) => set('fuel', v)} />
        <Chips label="Body type" value={value.bodyType} options={BODY_TYPES} onChange={(v) => set('bodyType', v)} />
      </div>
    );
  }

  if (category === 'property') {
    return (
      <div className="space-y-5 rounded-2xl bg-emerald-50/60 p-5 ring-1 ring-emerald-100">
        <p className="text-sm font-semibold text-emerald-900">Property details <span className="font-normal text-emerald-700">— buyers and tenants filter by these</span></p>
        <Chips label="Purpose" value={value.purpose} options={PURPOSES} onChange={(v) => set('purpose', v)} />
        <Chips
          label="Property type"
          value={value.propertyType}
          options={PROPERTY_TYPES}
          // Rooms and bed spaces are let by the month, so pick that for the seller.
          onChange={(v) => onChange(v && SHARED_PROPERTY_TYPES.includes(v) ? { ...value, propertyType: v, purpose: 'rent', rentPeriod: 'monthly' } : { ...value, propertyType: v })}
        />
        {SHARED_PROPERTY_TYPES.includes(str('propertyType')) && (
          <>
            <Chips label="Suitable for" value={value.tenant} options={TENANT_TYPES} onChange={(v) => set('tenant', v)} />
            <Chips label="Kitchen" value={value.food} options={FOOD_PREFERENCES} onChange={(v) => set('food', v)} />
            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Nearest metro or landmark</span>
              <input type="text" maxLength={60} value={str('metro')} placeholder="e.g. Al Nahda" onChange={(e) => set('metro', e.target.value || undefined)} className={inputClass} />
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              <input type="checkbox" checked={value.billsIncluded === true} onChange={(e) => set('billsIncluded', e.target.checked || undefined)} /> Water, electricity and internet included
            </label>
            <p className="text-xs text-emerald-800">Sharing or partitioning a home needs the landlord's permission and must follow the emirate's rules on how many people may live there.</p>
          </>
        )}
        <fieldset>
          <legend className="text-sm font-semibold text-gray-700">Bedrooms</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {BEDROOM_OPTIONS.map((b) => {
              const selected = value.bedrooms !== undefined && String(value.bedrooms) === b.value;
              return (
                <button
                  key={b.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => set('bedrooms', selected ? undefined : Number(b.value))}
                  className={`min-w-12 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                    selected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-emerald-300'
                  }`}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Bathrooms</span>
            <input type="number" inputMode="numeric" min={0} max={20} value={str('bathrooms')} onChange={(e) => set('bathrooms', e.target.value ? Number(e.target.value) : undefined)} className={inputClass} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Size (sqft)</span>
            <input type="number" inputMode="numeric" min={50} value={str('sizeSqft')} placeholder="e.g. 1100" onChange={(e) => set('sizeSqft', e.target.value ? Number(e.target.value) : undefined)} className={inputClass} />
          </label>
        </div>
        <Chips
          label="Furnished"
          value={value.furnished === true ? 'yes' : value.furnished === false ? 'no' : undefined}
          options={{ yes: 'Furnished', no: 'Unfurnished' }}
          onChange={(v) => set('furnished', v === undefined ? undefined : v === 'yes')}
        />
        {value.purpose === 'rent' && (
          <Chips label="Rent is" value={value.rentPeriod ?? 'yearly'} options={RENT_PERIODS} onChange={(v) => set('rentPeriod', v === 'monthly' ? 'monthly' : undefined)} />
        )}
        <Chips label="Listed by" value={value.advertiserType} options={ADVERTISER_TYPES} onChange={(v) => set('advertiserType', v)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Advertising permit number</span>
            <input type="text" maxLength={40} value={str('permitNumber')} placeholder="e.g. Trakheesi or Madhmoun permit" onChange={(e) => set('permitNumber', e.target.value || undefined)} className={inputClass} />
          </label>
          {(value.advertiserType === 'agent' || value.advertiserType === 'developer') && (
            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Broker number (BRN)</span>
              <input type="text" maxLength={20} value={str('brn')} onChange={(e) => set('brn', e.target.value || undefined)} className={inputClass} />
            </label>
          )}
        </div>
        <p className="text-xs text-emerald-800">
          {value.purpose === 'rent' ? (value.rentPeriod === 'monthly' ? 'Enter the monthly rent as the price. ' : 'Enter the yearly rent as the price. ') : ''}
          Property ads in the UAE need an advertising permit from the local authority (for example DLD in Dubai). Ads without one are reviewed by Suqly.
        </p>
      </div>
    );
  }

  if (category === 'jobs') {
    return (
      <div className="space-y-4 rounded-2xl bg-sky-50/60 p-4 ring-1 ring-sky-100">
        <p className="text-sm font-semibold text-sky-900">Job details</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Company (optional)</span>
            <input value={str('company')} maxLength={80} placeholder="e.g. Al Noor Trading LLC" onChange={(e) => set('company', e.target.value || undefined)} className={inputClass} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">Sector</span>
            <select value={str('sector')} onChange={(e) => set('sector', e.target.value || undefined)} className={inputClass}>
              <option value="">Choose a sector</option>
              {Object.entries(JOB_SECTORS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        <Chips label="Job type" value={value.jobType} options={JOB_TYPES} onChange={(v) => set('jobType', v)} />
        <Chips label="Where" value={value.workMode} options={WORK_MODES} onChange={(v) => set('workMode', v)} />
        <Chips label="Experience needed" value={value.experience} options={EXPERIENCE_LEVELS} onChange={(v) => set('experience', v)} />
        <label className="block">
          <span className="text-sm font-semibold text-gray-700">Salary up to (optional, AED / month)</span>
          <input type="number" inputMode="numeric" min={0} value={str('salaryMax')} placeholder="Leave empty for a fixed salary" onChange={(e) => set('salaryMax', e.target.value ? Number(e.target.value) : undefined)} className={inputClass} />
        </label>
        <Chips
          label="Visa"
          value={value.visa === true ? 'yes' : value.visa === false ? 'no' : undefined}
          options={{ yes: 'Visa provided', no: 'No visa' }}
          onChange={(v) => set('visa', v === undefined ? undefined : v === 'yes')}
        />
        <Chips
          label="Candidates"
          value={value.nationals === true ? 'yes' : undefined}
          options={{ yes: 'UAE nationals preferred' }}
          onChange={(v) => set('nationals', v === 'yes' ? true : undefined)}
        />
        <Chips
          label="Walk-in interview"
          value={value.walkIn === true ? 'yes' : undefined}
          options={{ yes: 'Walk-in interview' }}
          onChange={(v) => onChange(v === 'yes' ? { ...value, walkIn: true } : { ...value, walkIn: undefined, walkInDate: undefined, walkInTime: undefined, walkInPlace: undefined })}
        />
        {value.walkIn === true && (
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Date</span>
              <input type="date" value={str('walkInDate')} onChange={(e) => set('walkInDate', e.target.value || undefined)} className={inputClass} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Time</span>
              <input value={str('walkInTime')} maxLength={40} placeholder="e.g. 9am to 1pm" onChange={(e) => set('walkInTime', e.target.value || undefined)} className={inputClass} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-gray-700">Place</span>
              <input value={str('walkInPlace')} maxLength={120} placeholder="e.g. Office 204, Al Quoz" onChange={(e) => set('walkInPlace', e.target.value || undefined)} className={inputClass} />
            </label>
          </div>
        )}
        <fieldset>
          <legend className="text-sm font-semibold text-gray-700">Questions for applicants (optional)</legend>
          <p className="text-xs text-gray-500">Up to three short questions. Everyone who applies must answer them.</p>
          <div className="mt-2 space-y-2">
            {(['q1', 'q2', 'q3'] as const).map((k, i) => (
              (i === 0 || str(`q${i}`) || str(k)) && (
                <input key={k} value={str(k)} maxLength={150} placeholder={['e.g. Do you have a UAE driving licence?', 'e.g. What is your notice period?', 'e.g. Expected salary?'][i]} onChange={(e) => set(k, e.target.value || undefined)} className={inputClass} aria-label={`Question ${i + 1}`} />
              )
            ))}
          </div>
        </fieldset>
        <p className="text-xs text-sky-900">Enter the starting monthly salary as the price. Never ask candidates to pay for a job or a visa.</p>
      </div>
    );
  }

  if (category === 'services') {
    return (
      <div className="space-y-4 rounded-2xl bg-teal-50/60 p-4 ring-1 ring-teal-100">
        <p className="text-sm font-semibold text-teal-900">Service details</p>
        <label className="block">
          <span className="text-sm font-semibold text-gray-700">Type of service</span>
          <select value={str('serviceType')} onChange={(e) => set('serviceType', e.target.value || undefined)} className={inputClass}>
            <option value="">Choose a service</option>
            {Object.entries(SERVICE_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <Chips label="How you charge" value={value.priceUnit} options={PRICE_UNITS} onChange={(v) => set('priceUnit', v)} />
        <label className="block">
          <span className="text-sm font-semibold text-gray-700">Areas you cover (optional)</span>
          <input value={str('areas')} maxLength={120} placeholder="e.g. All Dubai, Sharjah" onChange={(e) => set('areas', e.target.value || undefined)} className={inputClass} />
        </label>
        <Chips
          label="Trade licence"
          value={value.licensed === true ? 'yes' : value.licensed === false ? 'no' : undefined}
          options={{ yes: 'Licensed business', no: 'Individual' }}
          onChange={(v) => set('licensed', v === undefined ? undefined : v === 'yes')}
        />
        <Chips
          label="Same-day service"
          value={value.sameDay === true ? 'yes' : undefined}
          options={{ yes: 'Available same day' }}
          onChange={(v) => set('sameDay', v === 'yes' ? true : undefined)}
        />
        <p className="text-xs text-teal-900">Enter your starting rate as the price, or 0 with &ldquo;On quote&rdquo;. Never ask customers to pay in full before the job.</p>
      </div>
    );
  }

  return null;
}
