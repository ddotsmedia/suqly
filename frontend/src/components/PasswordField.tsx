'use client';

import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { passwordPolicyProblem, passwordScore, type PasswordContext } from '@/lib/account';
import { localiseValidation, SHOW_HIDE, STRENGTH_WORDS, type AuthLang } from '@/i18n/auth-text';

const BARS = ['bg-red-500', 'bg-orange-500', 'bg-amber-400', 'bg-emerald-500', 'bg-emerald-600'];

// Password input with a show/hide button and, for new passwords, a live strength bar that
// uses the same rules as the API.
export default function PasswordField({
  label,
  value,
  onChange,
  autoComplete = 'current-password',
  name,
  strength,
  context,
  error,
  hint,
  lang = 'en',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: 'current-password' | 'new-password';
  name?: string;
  strength?: boolean;
  context?: PasswordContext;
  error?: string;
  hint?: string;
  lang?: AuthLang;
}) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const score = passwordScore(value, context);
  const problem = strength && value ? localiseValidation(passwordPolicyProblem(value, context), lang) : null;
  const note = error || problem || hint;
  return (
    <div className="w-full">
      <label htmlFor={id} className="mb-2.5 block text-sm font-semibold text-gray-700">
        {label}
        <span className="ms-1 text-red-600">*</span>
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={shown ? 'text' : 'password'}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`w-full rounded-md border-2 px-4 py-2.5 pe-12 text-base transition-all focus:outline-hidden ${
            error ? 'border-red-500 focus:ring-2 focus:ring-red-200' : 'border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
          }`}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? SHOW_HIDE[lang][1] : SHOW_HIDE[lang][0]}
          aria-pressed={shown}
          className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-gray-500 hover:text-gray-800"
        >
          {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
      {strength && value && (
        <div className="mt-2 flex items-center gap-2" aria-hidden="true">
          <div className="flex flex-1 gap-1">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= score ? BARS[score] : 'bg-gray-200'}`} />
            ))}
          </div>
          <span className="w-16 text-end text-xs font-medium text-gray-600">{STRENGTH_WORDS[lang][score]}</span>
        </div>
      )}
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-xs ${error || problem ? 'font-medium text-red-600' : 'text-gray-500'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
