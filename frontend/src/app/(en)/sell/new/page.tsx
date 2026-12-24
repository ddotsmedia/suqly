'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, MapPin, Pencil, RotateCcw, Star, X } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { ListingCard } from '@/components/ListingCards';
import AdStrength from '@/components/AdStrength';
import VerticalDetailsFields from '@/components/VerticalDetailsFields';
import { Attributes, attributeSummary, compactAttributes, priceSuffix } from '@/lib/verticals';
import { formatBytes, prepareImage } from '@/lib/image-prep';
import { CATEGORY_FALLBACK, CATEGORY_STYLE } from '@/components/CategoriesGrid';
import { ApiError, apiCall } from '@/lib/api';
import AiPhotoDraft, { type AiDraft } from '@/components/AiPhotoDraft';
import AiJobWriter from '@/components/jobs/AiJobWriter';
import { sellCopy } from '@/lib/sell-copy';
import { CATEGORIES, CONDITION_LABELS, communitiesFor, EMIRATES } from '@/lib/site';
import { subcategoriesFor } from '@/lib/subcategories';
import GoodsTypePicker from '@/components/GoodsTypePicker';
import {
  DESCRIPTION_MAX,
  PHOTO_LIMITS,
  TITLE_MAX,
  dimensionProblem,
  photoProblem,
  stepProblem,
} from '@/lib/sell-validation';
import HeroBackdrop from '@/components/HeroBackdrop';
import SellerTypeBar from '@/components/SellerTypeBar';
import { checkPhotoQuality, PHOTO_ISSUE_TEXT, type PhotoIssue } from '@/lib/photo-quality';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const STEPS = [
  { n: 1, label: 'What are you selling?', short: 'Details' },
  { n: 2, label: 'Photos & price', short: 'Photos & price' },
  { n: 3, label: 'Location & review', short: 'Location & review' },
] as const;

interface Photo {
  file: File;
  url: string;
  before?: number; // original size, when the photo was optimised
  issues?: PhotoIssue[]; // blurry / dark / bright, checked in the browser
}

const DRAFT_KEY = 'suqly_sell_draft_v1';
// Condition only makes sense for things you own and resell.
const HAS_CONDITION = ['goods', 'motors'];
const PRICE_LABEL: Record<string, { label: string; hint?: string }> = {
  jobs: { label: 'Monthly salary', hint: 'In AED per month.' },
  property: { label: 'Price', hint: 'Sale price, or yearly rent if the property is for rent.' },
  services: { label: 'Price from', hint: 'Your starting price in AED.' },
  businesses: { label: 'Asking price' },
};

type SavedDraft = {
  title: string; description: string; category: string; subcategory: string; emirate: string;
  community: string; price: string; condition: string; attributes: Attributes;
};

function readDraft(): SavedDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as SavedDraft) : null;
  } catch {
    return null;
  }
}

function readDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = url;
  });
}

const inputClass =
  'mt-1.5 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 shadow-xs focus:border-blue-500 focus:outline-hidden focus:ring-4 focus:ring-blue-100';

export default function NewListingPage() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [signedIn, setSignedIn] = useState(true);
  // Business seller with no valid trade licence on file: posting is blocked until they upload one.
  const [licenceBlocked, setLicenceBlocked] = useState(false);
  // When Suqly approves new ads first, say so before the seller publishes.
  const [needsApproval, setNeedsApproval] = useState(false);
  useEffect(() => {
    apiCall('/settings/features').then((r) => setNeedsApproval(!!r.data?.adApproval)).catch(() => setNeedsApproval(false));
  }, []);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const formTop = useRef<HTMLDivElement>(null);
  const toFormTop = () => formTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [emirate, setEmirate] = useState('dubai');
  const [community, setCommunity] = useState('');
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState('used');
  const [attributes, setAttributes] = useState<Attributes>({});
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoErrors, setPhotoErrors] = useState<string[]>([]);
  // On by default: big phone photos are resized and re-encoded in the browser (target under 1 MB).
  const [optimise, setOptimise] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  // Once saved, retries update the same ad and continue uploading instead of creating a copy.
  const [savedId, setSavedId] = useState<number | null>(null);
  const [uploadedCount, setUploadedCount] = useState(0);
  const [restored, setRestored] = useState(false);
  const [finished, setFinished] = useState(false);
  const [aiFilled, setAiFilled] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('auth_token')) setSignedIn(false);
    // Bring back an ad the seller was writing before a refresh or sign-in (photos cannot be kept).
    const d = readDraft();
    if (d && (d.title || d.description || d.category)) {
      /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from browser storage */
      setTitle(d.title ?? '');
      setDescription(d.description ?? '');
      setCategory(d.category ?? '');
      setSubcategory(d.subcategory ?? '');
      setEmirate(d.emirate || 'dubai');
      setCommunity(d.community ?? '');
      setPrice(d.price ?? '');
      setCondition(d.condition || 'used');
      setAttributes(d.attributes ?? {});
      setRestored(true);
      /* eslint-enable react-hooks/set-state-in-effect */
    } else {
      // Links such as "Post a job" open the form with the category already chosen.
      const c = new URLSearchParams(window.location.search).get('category');
      if (c && CATEGORIES.some((x) => x.slug === c)) setCategory(c); // eslint-disable-line react-hooks/set-state-in-effect -- one-time read of the link
    }
  }, []);

  const dirty = !finished && !!(title || description || category || price || photos.length);

  // Keep the text of the ad in this browser until it is posted.
  useEffect(() => {
    if (finished) return;
    const t = setTimeout(() => {
      try {
        if (title || description || category || price) {
          localStorage.setItem(DRAFT_KEY, JSON.stringify({ title, description, category, subcategory, emirate, community, price, condition, attributes }));
        }
      } catch {
        // Storage full or blocked: the form still works, it just is not kept.
      }
    }, 400);
    return () => clearTimeout(t);
  }, [title, description, category, subcategory, emirate, community, price, condition, attributes, finished]);

  // Warn before leaving with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function startOver() {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    setTitle('');
    setDescription('');
    setCategory('');
    setSubcategory('');
    setEmirate('dubai');
    setCommunity('');
    setPrice('');
    setCondition('used');
    setAttributes({});
    setRestored(false);
    setStep(1);
    setError('');
  }

  // Release preview URLs when the page unmounts.
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  // Fill the form from the AI suggestion; the photos used also become the ad's photos.
  function applyDraft(d: AiDraft, files: File[]) {
    setTitle(d.title);
    if (d.description) setDescription(d.description);
    if (CATEGORIES.some((c) => c.slug === d.category)) setCategory(d.category);
    if (d.condition) setCondition(d.condition);
    setAttributes(d.attributes ?? {});
    setAiFilled(true);
    if (!photos.length) void addFiles(files);
  }

  async function addFiles(list: FileList | File[]) {
    setPhotoErrors(['Preparing photos…']);
    const problems: string[] = [];
    const accepted: Photo[] = [];
    let room = PHOTO_LIMITS.maxCount - photos.length;
    for (const file of Array.from(list)) {
      if (room <= 0) {
        problems.push(`Only ${PHOTO_LIMITS.maxCount} photos per listing; extra photos were skipped.`);
        break;
      }
      const basic = photoProblem(file);
      if (basic) {
        problems.push(basic);
        continue;
      }
      const url = URL.createObjectURL(file);
      const { width, height } = await readDimensions(url);
      const dims = dimensionProblem(file.name, width, height);
      if (dims) {
        URL.revokeObjectURL(url);
        problems.push(dims);
        continue;
      }
      const prep = optimise || file.size > PHOTO_LIMITS.maxBytes || !/image\/(jpeg|png|webp)/.test(file.type)
        ? await prepareImage(file, width, height)
        : { file, changed: false, before: file.size };
      if (prep.file.size > PHOTO_LIMITS.maxBytes) {
        URL.revokeObjectURL(url);
        problems.push(`${file.name}: this photo is over 25 MB. Try another one.`);
        continue;
      }
      accepted.push({ file: prep.file, url, before: prep.changed ? prep.before : undefined });
      room--;
    }
    // Two quick drops can race; never go over the limit.
    setPhotos((prev) => [...prev, ...accepted].slice(0, PHOTO_LIMITS.maxCount));
    setPhotoErrors(problems);
    // Quality warnings arrive a moment later; they never block the upload.
    for (const a of accepted) {
      void checkPhotoQuality(a.url).then((issues) => {
        if (issues.length) setPhotos((prev) => prev.map((p) => (p.url === a.url ? { ...p, issues } : p)));
      });
    }
  }

  function removePhoto(index: number) {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[index].url);
      return prev.filter((_, i) => i !== index);
    });
  }

  function makeCover(index: number) {
    setPhotos((prev) => [prev[index], ...prev.filter((_, i) => i !== index)]);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  }

  const draft = { title, category, price, description, emirate };
  const problem = stepProblem(step, draft);

  function next() {
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s));
    toFormTop();
  }

  function back() {
    setError('');
    setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s));
    toFormTop();
  }

  // One photo per request: smaller uploads survive weak mobile connections, and a retry
  // continues from the first photo that did not make it.
  async function uploadPhotos(listingId: number) {
    const token = localStorage.getItem('auth_token');
    let done = uploadedCount;
    for (let i = done; i < photos.length; i++) {
      setStatus(`Uploading photo ${i + 1} of ${photos.length}…`);
      const form = new FormData();
      form.append('files', photos[i].file);
      const res = await fetch(`${API_URL}/listings/upload/images`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const m = body?.error ?? body?.message;
        throw new ApiError(typeof m === 'string' && res.status < 500 ? `Photo ${i + 1}: ${m}` : `Photo ${i + 1} could not be uploaded.`, res.status);
      }
      const img = body.data.images[0] as { fullUrl: string; thumbnailUrl: string };
      await apiCall(`/listings/${listingId}/images`, {
        method: 'POST',
        body: JSON.stringify({ imageUrl: img.fullUrl, thumbnailUrl: img.thumbnailUrl }),
      });
      done = i + 1;
      setUploadedCount(done);
    }
  }

  async function submit(publish: boolean) {
    if (licenceBlocked) {
      setError('Business sellers must upload their trade licence before posting. Use the Upload trade licence button at the top.');
      toFormTop();
      return;
    }
    for (const s of [1, 2, 3] as const) {
      const p = stepProblem(s, draft);
      if (p) {
        setStep(s);
        setError(p);
        return;
      }
    }
    setError('');
    setBusy(true);
    let listingId = savedId;
    const body = {
      title: title.trim(),
      description,
      category,
      subcategory: subcategory || null,
      emirate,
      community: community || undefined,
      price: Number(price),
      ...(HAS_CONDITION.includes(category) ? { condition } : {}),
      attributes: compactAttributes(attributes),
    };
    try {
      setStatus('Saving your ad…');
      if (listingId) {
        await apiCall(`/listings/${listingId}`, { method: 'PUT', body: JSON.stringify(body) });
      } else {
        const created = await apiCall('/listings', { method: 'POST', body: JSON.stringify(body) });
        listingId = created.data.id as number;
        setSavedId(listingId);
      }
      if (photos.length > uploadedCount) await uploadPhotos(listingId);
      if (publish) {
        setStatus('Publishing…');
        await apiCall(`/listings/${listingId}/publish`, { method: 'POST' });
      }
      setFinished(true);
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      router.push(publish ? `/listings/${listingId}?posted=1` : '/seller/dashboard');
    } catch (e) {
      setBusy(false);
      setStatus('');
      if (e instanceof ApiError && e.status === 401) {
        setError('Your sign-in has expired. Sign in again; your ad text is kept.');
        router.push('/auth?next=/sell/new');
        return;
      }
      // fetch() throws a TypeError when the connection drops; say so in plain words.
      let msg = e instanceof TypeError ? 'The connection dropped.' : e instanceof Error && !e.message.startsWith('API Error') ? e.message : 'Something went wrong on our side.';
      if (!/[.!?]$/.test(msg)) msg += '.';
      setError(listingId ? `Your ad is saved as a draft. ${msg} Tap the button again to continue where it stopped.` : `${msg} Please try again.`);
    }
  }

  // Dubai has a fixed list; elsewhere sellers type any area, with the guide areas suggested.
  const communities = emirate === 'dubai' ? communitiesFor('dubai') : [];
  const suggestedAreas = emirate === 'dubai' ? [] : communitiesFor(emirate);
  const subcategories = category ? subcategoriesFor(category) : [];
  const copy = sellCopy(category);

  const preview = useMemo(
    () => ({
      id: 0,
      title: title.trim() || sellCopy(category).previewTitle,
      price: price.trim() === '' ? null : Number(price),
      currency: 'AED',
      category,
      emirate,
      community: community || undefined,
      condition: HAS_CONDITION.includes(category) ? condition : undefined,
      attributes: compactAttributes(attributes),
      createdAt: new Date().toISOString(),
      images: photos.map((p) => ({ thumbnailUrl: p.url })),
    }),
    [title, price, category, emirate, community, condition, attributes, photos],
  );

  if (!signedIn) {
    return (
      <main className="min-h-screen bg-gray-50">
        <Header />
        <section className="max-w-xl mx-auto px-4 py-16">
          <div className="rounded-3xl bg-white p-10 text-center shadow-xs ring-1 ring-gray-100">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-purple-600 text-white shadow-lg">
              <ImagePlus className="h-8 w-8" aria-hidden="true" />
            </span>
            <h1 className="mt-6 text-2xl font-bold text-gray-900">Sign in to post your ad</h1>
            <p className="mt-2 text-gray-600">It takes a minute with your UAE mobile number. Posting is free.</p>
            <Link
              href="/auth?next=/sell/new"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-md hover:shadow-lg"
            >
              Sign in to continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <Header />

      <section className="relative isolate overflow-hidden bg-linear-to-br from-blue-700 via-indigo-700 to-purple-700 text-white">
        <HeroBackdrop />
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <div className="relative max-w-5xl mx-auto px-4 pt-6 pb-20 md:pt-10 md:pb-24">
          <h1 className="text-2xl md:text-4xl font-bold">Post your ad</h1>
          <p className="mt-1 text-sm text-blue-100 md:mt-2 md:text-base">Free to post. Buyers across the UAE can message you as soon as it goes live.</p>

          <ol className="mt-5 grid grid-cols-3 gap-2 md:mt-8" aria-label="Steps">
            {STEPS.map((s) => {
              const done = step > s.n;
              const current = step === s.n;
              return (
                <li key={s.n} className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3" aria-current={current ? 'step' : undefined}>
                  <span
                    className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                      done ? 'bg-emerald-400 text-emerald-950' : current ? 'bg-white text-indigo-700 shadow-lg' : 'bg-white/20 text-white'
                    }`}
                  >
                    {done ? <Check className="h-5 w-5" aria-hidden="true" /> : s.n}
                  </span>
                  <span className={`text-[11px] leading-tight sm:text-sm font-medium ${current ? 'text-white' : 'text-blue-100'}`}>{s.short}</span>
                </li>
              );
            })}
          </ol>
          <div className="mt-4 h-1.5 rounded-full bg-white/20">
            <div className="h-1.5 rounded-full bg-white transition-all duration-500" style={{ width: `${(step / 3) * 100}%` }} />
          </div>
        </div>
      </section>

      <section className="relative z-10 max-w-5xl mx-auto px-4 -mt-14 pb-16 md:-mt-16">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div ref={formTop} className="scroll-mt-20 rounded-3xl bg-white p-5 md:p-8 shadow-xl ring-1 ring-gray-100">
            {restored && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                <span>We kept the ad you were writing{photos.length ? '' : '. Add the photos again'}.</span>
                <button type="button" onClick={startOver} className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:underline">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Start over
                </button>
              </div>
            )}
            <SellerTypeBar onBlocked={setLicenceBlocked} />
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Step {step} of 3</p>
            <h2 className="mt-1 text-2xl font-bold text-gray-900">{STEPS[step - 1].label}</h2>

            {step === 1 && (
              <div className="mt-6 space-y-6">
                {!title && !description && <AiPhotoDraft onDraft={applyDraft} />}
                {aiFilled && (
                  <p role="status" className="rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
                    We filled this in from your photos. Check every detail, add what the photos cannot show (age, faults, reason for selling) and set your own price.
                  </p>
                )}
                <fieldset>
                  <legend className="text-sm font-semibold text-gray-700">Category</legend>
                  <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
                    {CATEGORIES.map((c) => {
                      const style = CATEGORY_STYLE[c.slug] ?? CATEGORY_FALLBACK;
                      const Icon = style.icon;
                      const selected = category === c.slug;
                      return (
                        <button
                          key={c.slug}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            if (c.slug !== category) setAttributes({});
                            setCategory(c.slug);
                            setSubcategory('');
                            setError('');
                          }}
                          className={`flex flex-col items-center rounded-2xl border-2 p-2.5 sm:p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md ${
                            selected ? 'border-indigo-600 bg-indigo-50 shadow-md' : 'border-gray-100 bg-white'
                          }`}
                        >
                          <span className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-linear-to-br ${style.tile} text-white shadow-sm`}>
                            <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                          </span>
                          <span className="mt-1.5 text-xs font-semibold text-gray-900 sm:mt-2 sm:text-base">{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {(category === 'goods' || category === 'motors') && (
                  <GoodsTypePicker
                    category={category}
                    subcategory={subcategory}
                    itemType={typeof attributes.itemType === 'string' ? attributes.itemType : ''}
                    onChange={(n) => {
                      setSubcategory(n.subcategory);
                      setAttributes((a) => ({ ...a, itemType: n.itemType || undefined }));
                    }}
                  />
                )}

                {category !== 'goods' && category !== 'motors' && subcategories.length > 0 && (
                  <fieldset>
                    <legend className="text-sm font-semibold text-gray-700">Subcategory <span className="font-normal text-gray-400">(optional)</span></legend>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {subcategories.map((s) => {
                        const selected = subcategory === s.slug;
                        return (
                          <button
                            key={s.slug}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setSubcategory(selected ? '' : s.slug)}
                            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                              selected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-indigo-300'
                            }`}
                          >
                            {s.name}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                )}

                <label className="block">
                  <span className="text-sm font-semibold text-gray-700">Title</span>
                  <input
                    value={title}
                    maxLength={TITLE_MAX}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={copy.titlePlaceholder}
                    className={inputClass}
                  />
                  <span className="mt-1 flex justify-between text-xs text-gray-500">
                    <span>{copy.titleHint}</span>
                    <span>{title.length}/{TITLE_MAX}</span>
                  </span>
                </label>

                {HAS_CONDITION.includes(category) && <fieldset>
                  <legend className="text-sm font-semibold text-gray-700">Condition</legend>
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={condition === value}
                        onClick={() => setCondition(value)}
                        className={`rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition ${
                          condition === value ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-100 text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </fieldset>}

                <VerticalDetailsFields category={category} subcategory={subcategory} value={attributes} onChange={setAttributes} />
              </div>
            )}

            {step === 2 && (
              <div className="mt-6 space-y-6">
                <div>
                  <span className="text-sm font-semibold text-gray-700">Photos</span>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInput.current?.click()}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileInput.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={onDrop}
                    className={`mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                      dragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 bg-gray-50 hover:border-indigo-400 hover:bg-indigo-50/50'
                    }`}
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-blue-500 to-purple-500 text-white shadow-md">
                      <ImagePlus className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <p className="mt-3 font-semibold text-gray-900">Drag photos here or click to choose</p>
                    <p className="mt-1 text-sm text-gray-500">
                      Up to {PHOTO_LIMITS.maxCount} · JPEG, PNG, WebP or iPhone photos · at least {PHOTO_LIMITS.minWidth}×{PHOTO_LIMITS.minHeight}
                    </p>
                    <input
                      ref={fileInput}
                      type="file"
                      multiple
                      accept={PHOTO_LIMITS.types.join(',')}
                      className="sr-only"
                      onChange={(e) => {
                        if (e.target.files) addFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </div>

                  <label className="mt-3 flex items-start gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={optimise} onChange={(e) => setOptimise(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-600" />
                    <span>
                      <b className="font-semibold">Optimise photos automatically</b> (recommended)
                      <span className="block text-xs text-gray-500">Resizes large photos and makes them smaller, usually under 1 MB, with no visible loss. Uploads are much faster on mobile data.</span>
                    </span>
                  </label>
                  {photos.some((p) => p.before) && (
                    <p className="mt-2 text-xs text-emerald-700">
                      Optimised {photos.filter((p) => p.before).length} photo{photos.filter((p) => p.before).length === 1 ? '' : 's'}:{' '}
                      {formatBytes(photos.reduce((t, p) => t + (p.before ?? 0), 0))} → {formatBytes(photos.filter((p) => p.before).reduce((t, p) => t + p.file.size, 0))}
                    </p>
                  )}
                  {photoErrors.length > 0 && (
                    <ul className="mt-3 space-y-1 rounded-xl bg-amber-50 p-3 text-sm text-amber-800" role="alert">
                      {photoErrors.map((p) => <li key={p}>{p}</li>)}
                    </ul>
                  )}

                  {photos.length > 0 && (
                    <ul className="mt-4 grid grid-cols-3 sm:grid-cols-5 gap-3">
                      {photos.map((p, i) => (
                        <li key={p.url} className="group relative aspect-square overflow-hidden rounded-xl bg-gray-100 ring-1 ring-gray-200">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                          {p.issues?.length ? (
                            <span className="absolute inset-x-1.5 bottom-7 rounded-md bg-amber-500/95 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
                              {p.issues.map((x) => PHOTO_ISSUE_TEXT[x]).join(' · ')}
                            </span>
                          ) : null}
                          <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white" title={p.before ? `Was ${formatBytes(p.before)}` : undefined}>
                            {formatBytes(p.file.size)}
                          </span>
                          {i < uploadedCount ? (
                            <span className="absolute left-1.5 top-1.5 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold text-white">{i === 0 ? 'Cover · uploaded' : 'Uploaded'}</span>
                          ) : i === 0 ? (
                            <span className="absolute left-1.5 top-1.5 rounded-md bg-indigo-600 px-1.5 py-0.5 text-[11px] font-bold text-white">Cover</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => makeCover(i)}
                              disabled={uploadedCount > 0}
                              aria-label={`Make photo ${i + 1} the cover`}
                              className="absolute left-1.5 top-1.5 rounded-md bg-black/60 p-1 text-white opacity-100 sm:opacity-0 group-hover:opacity-100 transition"
                            >
                              <Star className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                          {i >= uploadedCount && <button
                            type="button"
                            onClick={() => removePhoto(i)}
                            aria-label={`Remove photo ${i + 1}`}
                            className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white hover:bg-red-600"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-2 text-xs text-gray-500">
                    {photos.length}/{PHOTO_LIMITS.maxCount} added. Ads with photos get far more replies; the first photo is the cover.
                  </p>
                </div>

                <label className="block">
                  <span className="text-sm font-semibold text-gray-700">{PRICE_LABEL[category]?.label ?? 'Price'}</span>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 mt-[3px] -translate-y-1/2 text-sm font-semibold text-gray-500">AED</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={price}
                      onKeyDown={(e) => ['e', 'E', '+', '-'].includes(e.key) && e.preventDefault()}
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="0"
                      className={`${inputClass} pl-14 text-lg font-semibold`}
                    />
                  </div>
                  <span className="mt-1 block text-xs text-gray-500">
                    {price.trim() !== '' && Number.isFinite(Number(price))
                      ? `${category === 'jobs' ? 'Job seekers' : 'Buyers'} see: AED ${Number(price).toLocaleString('en-US')}${priceSuffix(category, attributes)}`
                      : PRICE_LABEL[category]?.hint ?? 'Enter 0 if you are giving it away.'}
                  </span>
                </label>

                {category === 'jobs' && (
                  <AiJobWriter
                    title={title}
                    emirate={emirate}
                    jobType={typeof attributes.jobType === 'string' ? attributes.jobType : undefined}
                    onUse={(r) => { if (!title.trim()) setTitle(r.title); setDescription(r.description.slice(0, DESCRIPTION_MAX)); }}
                  />
                )}
                <label className="block">
                  <span className="text-sm font-semibold text-gray-700">Description</span>
                  <textarea
                    rows={6}
                    maxLength={DESCRIPTION_MAX}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={copy.descPlaceholder}
                    className={inputClass}
                  />
                  <span className="mt-1 block text-right text-xs text-gray-500">{description.length}/{DESCRIPTION_MAX}</span>
                </label>
              </div>
            )}

            {step === 3 && (
              <div className="mt-6 space-y-6">
                <fieldset>
                  <legend className="text-sm font-semibold text-gray-700">Emirate</legend>
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {EMIRATES.map((em) => (
                      <button
                        key={em.slug}
                        type="button"
                        aria-pressed={emirate === em.slug}
                        onClick={() => {
                          setEmirate(em.slug);
                          setCommunity('');
                        }}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition ${
                          emirate === em.slug ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-100 text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                        {em.name}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <label className="block">
                  <span className="text-sm font-semibold text-gray-700">Area <span className="font-normal text-gray-400">(optional)</span></span>
                  {communities.length > 0 ? (
                    <select value={community} onChange={(e) => setCommunity(e.target.value)} className={inputClass}>
                      <option value="">Select an area</option>
                      {communities.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  ) : (
                    <><input list="area-suggestions" value={community} onChange={(e) => setCommunity(e.target.value)} placeholder="e.g. Al Nahda" className={inputClass} />
                    {suggestedAreas.length > 0 && <datalist id="area-suggestions">{suggestedAreas.map((c) => <option key={c} value={c} />)}</datalist>}</>
                  )}
                </label>

                <div className="rounded-2xl bg-gray-50 p-5 ring-1 ring-gray-100">
                  <h3 className="font-semibold text-gray-900">Check your ad</h3>
                  <dl className="mt-3 divide-y divide-gray-200 text-sm">
                    {([
                      [1, 'Title', title.trim()],
                      [1, 'Category', `${CATEGORIES.find((c) => c.slug === category)?.name ?? ''}${subcategory ? ` · ${subcategories.find((x) => x.slug === subcategory)?.name ?? ''}` : ''}`],
                      ...(HAS_CONDITION.includes(category) ? [[1, 'Condition', CONDITION_LABELS[condition]] as [number, string, string]] : []),
                      ...(attributeSummary(category, compactAttributes(attributes)) ? [[1, 'Details', attributeSummary(category, compactAttributes(attributes))!] as [number, string, string]] : []),
                      [2, PRICE_LABEL[category]?.label ?? 'Price', price.trim() === '' ? '—' : `AED ${Number(price).toLocaleString('en-US')}${priceSuffix(category, attributes)}`],
                      [2, 'Photos', photos.length ? `${photos.length} photo${photos.length === 1 ? '' : 's'}` : 'None, ads with photos get far more replies'],
                      [2, 'Description', description.trim() ? `${description.trim().slice(0, 90)}${description.trim().length > 90 ? '…' : ''}` : 'None'],
                    ] as [number, string, string][]).map(([st, k, v]) => (
                      <div key={k} className="flex items-start gap-3 py-2">
                        <dt className="w-24 shrink-0 text-gray-500">{k}</dt>
                        <dd className={`min-w-0 flex-1 break-words font-medium ${v.startsWith('None') ? 'text-amber-700' : 'text-gray-900'}`}>{v}</dd>
                        <button type="button" onClick={() => { setStep(st as 1 | 2); setError(''); toFormTop(); }} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline" aria-label={`Edit ${k}`}>
                          <Pencil className="h-3 w-3" aria-hidden="true" /> Edit
                        </button>
                      </div>
                    ))}
                  </dl>
                  {photos.length > 0 && (
                    <div className="mt-3 flex gap-2 overflow-x-auto">
                      {photos.map((p, i) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={p.url} src={p.url} alt={`Photo ${i + 1}`} className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-gray-200" />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}


            {savedId && !busy && !error && (
              <p className="mt-6 text-sm text-emerald-700">Your ad is saved as a draft. Publish it when you are ready.</p>
            )}
            {status && (
              <p className="mt-6 flex items-center gap-2 text-sm text-gray-600" role="status">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {status}
              </p>
            )}

            {/* Always in view on phones so the next step is never hidden below the fold. */}
            <div className="sticky bottom-0 z-20 -mx-5 mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-white/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:static md:mx-0 md:bg-transparent md:px-0 md:pt-6 md:pb-0 md:backdrop-blur-none">
              {error && <p className="w-full rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700" role="alert">{error}</p>}
              {step > 1 ? (
                <button type="button" onClick={back} disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50">
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
                </button>
              ) : (
                <span />
              )}
              {step < 3 ? (
                <button type="button" onClick={next} className="inline-flex items-center gap-1.5 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-md hover:shadow-lg">
                  <span className="text-left leading-tight">Continue<span className="block text-[11px] font-normal text-white/80">Next: {STEPS[step === 1 ? 1 : 2].label}</span></span> <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  {needsApproval && <p className="w-full text-xs text-gray-500 sm:w-auto sm:max-w-56">New ads are checked by Suqly before they go live, usually within a few hours.</p>}
                  <button type="button" disabled={busy} onClick={() => submit(false)} className="rounded-xl border-2 border-indigo-600 px-5 py-2.5 font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50">
                    Save as draft
                  </button>
                  <button type="button" disabled={busy} onClick={() => submit(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-linear-to-r from-emerald-500 to-teal-600 px-6 py-3 font-semibold text-white shadow-md hover:shadow-lg disabled:opacity-50">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />} {busy ? 'Working…' : 'Publish ad'}
                  </button>
                </div>
              )}
            </div>
          </div>

          <aside className="lg:sticky lg:top-6 h-fit space-y-4">
            <p className="text-sm font-semibold text-gray-700 lg:text-white lg:drop-shadow-sm">Live preview</p>
            <div className="pointer-events-none select-none" aria-hidden="true">
              <ListingCard listing={preview} />
            </div>
            <AdStrength draft={{ title, description, price, category, community, photos: photos.length, photoIssues: photos.filter((p) => p.issues?.length).length, attributes }} />
            <div className="rounded-2xl bg-white p-5 text-sm text-gray-600 shadow-xs ring-1 ring-gray-100">
              <p className="font-semibold text-gray-900">{copy.tipsTitle}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {copy.tips.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          </aside>
        </div>
      </section>
      <Footer />
    </main>
  );
}
