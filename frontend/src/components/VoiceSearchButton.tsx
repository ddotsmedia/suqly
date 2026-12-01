'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import { Mic } from 'lucide-react';

// Voice search with the browser's built-in speech recognition (Chrome, Edge, Safari): free, no API key.
// Hidden where the browser does not support it. Chrome sends the audio to Google to transcribe it.

interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noSubscribe = () => () => {};

interface Props {
  /** Speech language, e.g. 'en-US' or 'ar-AE'. */
  lang?: string;
  /** Called with what was said. Without it, the text goes into the form's q field and the form is sent. */
  onResult?: (text: string) => void;
  label?: string;
  listeningLabel?: string;
  className?: string;
}

export default function VoiceSearchButton({ lang = 'en-US', onResult, label = 'Search by voice', listeningLabel = 'Listening… tap to stop', className = '' }: Props) {
  const supported = useSyncExternalStore(noSubscribe, () => recognitionCtor() !== null, () => false);
  const [listening, setListening] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const active = useRef<Recognition | null>(null);

  if (!supported) return null;

  function send(text: string) {
    if (onResult) return onResult(text);
    const form = button.current?.closest('form');
    const input = form?.querySelector<HTMLInputElement>('input[name="q"]');
    if (!form || !input) return;
    input.value = text.slice(0, 100);
    form.requestSubmit();
  }

  function toggle() {
    if (active.current) {
      active.current.abort();
      return;
    }
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      const text = String(e.results?.[0]?.[0]?.transcript ?? '').trim();
      if (text) send(text);
    };
    r.onerror = () => undefined;
    r.onend = () => {
      active.current = null;
      setListening(false);
    };
    active.current = r;
    setListening(true);
    try {
      r.start();
    } catch {
      active.current = null;
      setListening(false);
    }
  }

  return (
    <button
      ref={button}
      type="button"
      onClick={toggle}
      aria-label={listening ? listeningLabel : label}
      aria-pressed={listening}
      title={listening ? listeningLabel : label}
      className={`inline-flex shrink-0 items-center justify-center rounded-full p-2 transition ${listening ? 'animate-pulse bg-red-500 text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-indigo-600'} ${className}`}
    >
      <Mic className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
