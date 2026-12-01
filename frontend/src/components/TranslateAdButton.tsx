'use client';

import { useState, useSyncExternalStore } from 'react';
import { Languages, Loader2 } from 'lucide-react';
import { textLang, type AdLang } from '@/lib/text-lang';

// "Translate this ad" with the translator built into Chrome and Edge on desktop: free, runs on
// the visitor's computer, nothing is sent to Suqly or an API. Hidden in other browsers.

interface Translator {
  translate(text: string): Promise<string>;
  destroy?(): void;
}
interface TranslatorApi {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(o: { sourceLanguage: string; targetLanguage: string }): Promise<Translator>;
}

function translatorApi(): TranslatorApi | null {
  if (typeof self === 'undefined') return null;
  return (self as unknown as { Translator?: TranslatorApi }).Translator ?? null;
}

const noSubscribe = () => () => {};

const TEXT = {
  en: { button: 'Translate to English', busy: 'Translating…', original: 'Show original', note: 'Translated by your browser', failed: 'Translation is not available in this browser.' },
  ar: { button: 'ترجمة إلى العربية', busy: 'جارٍ الترجمة…', original: 'عرض النص الأصلي', note: 'ترجمة من متصفحك', failed: 'الترجمة غير متاحة في هذا المتصفح.' },
};

interface Props {
  title: string;
  description: string;
  /** The page language; the ad is offered in this language when it is written in the other one. */
  target: AdLang;
}

export default function TranslateAdButton({ title, description, target }: Props) {
  const supported = useSyncExternalStore(noSubscribe, () => translatorApi() !== null, () => false);
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle');
  const [result, setResult] = useState<{ title: string; description: string } | null>(null);
  const [showing, setShowing] = useState(false);
  const source = textLang(`${title} ${description}`);
  const t = TEXT[target];

  if (!supported || !source || source === target) return null;

  async function translate() {
    if (result) return setShowing((s) => !s);
    const api = translatorApi();
    if (!api || !source) return;
    setState('busy');
    try {
      const pair = { sourceLanguage: source, targetLanguage: target };
      if ((await api.availability(pair)) === 'unavailable') throw new Error('unavailable');
      const translator = await api.create(pair);
      const [tt, td] = await Promise.all([translator.translate(title), description ? translator.translate(description) : Promise.resolve('')]);
      translator.destroy?.();
      setResult({ title: tt, description: td });
      setShowing(true);
      setState('done');
    } catch {
      setState('failed');
    }
  }

  return (
    <div className="mt-4" dir={target === 'ar' ? 'rtl' : 'ltr'} lang={target}>
      <button
        type="button"
        onClick={translate}
        disabled={state === 'busy'}
        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700 ring-1 ring-indigo-100 hover:bg-indigo-100 disabled:opacity-60"
      >
        {state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Languages className="h-4 w-4" aria-hidden="true" />}
        {state === 'busy' ? t.busy : showing ? t.original : t.button}
      </button>
      {state === 'failed' && <p className="mt-2 text-sm text-gray-500">{t.failed}</p>}
      {showing && result && (
        <div className="mt-3 rounded-xl bg-indigo-50/60 p-4 ring-1 ring-indigo-100" aria-live="polite">
          <p className="font-semibold text-gray-900">{result.title}</p>
          {result.description && <p className="mt-2 whitespace-pre-line text-gray-700">{result.description}</p>}
          <p className="mt-2 text-xs text-gray-500">{t.note}</p>
        </div>
      )}
    </div>
  );
}
