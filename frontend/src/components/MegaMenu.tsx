'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { MegaMenu as Menu } from '@/lib/mega-menu';

// One top-level item with a Dubizzle-style panel: sections on the left (hover or focus to switch),
// their links in columns on the right, and "View all". Opens on hover, click or keyboard focus.
export default function MegaMenu({ menu }: { menu: Menu }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  const id = `mega-${menu.label.toLowerCase()}`;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  // A short delay before closing, so moving the pointer from the label into the panel doesn't close it.
  const show = () => {
    if (timer.current) clearTimeout(timer.current);
    setOpen(true);
  };
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 150);
  };

  const section = menu.sections[active] ?? menu.sections[0];
  const groups = [...new Set(menu.sections.map((s) => s.group ?? ''))];

  return (
    <div ref={box} className="static" onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => (open ? setOpen(false) : show())}
        className={`inline-flex items-center gap-1 border-b-2 py-1 font-medium transition ${open ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-700 hover:text-blue-600'}`}
      >
        {menu.label}
        <ChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div id={id} className="absolute inset-x-0 top-full z-50 pt-2" onMouseEnter={show}>
          <div className="mx-auto flex max-w-7xl overflow-hidden rounded-b-2xl border border-gray-200 bg-white shadow-xl">
            <nav aria-label={`${menu.label} sections`} className="max-h-[75vh] w-64 shrink-0 overflow-y-auto border-r border-gray-100 bg-gray-50 py-4">
              {groups.map((g) => (
                <div key={g || 'all'} className="mb-2">
                  {g && <p className="px-5 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-gray-500">{g}</p>}
                  <ul>
                    {menu.sections.map((s, i) =>
                      (s.group ?? '') !== g ? null : (
                        <li key={s.title}>
                          <button
                            type="button"
                            onMouseEnter={() => setActive(i)}
                            onFocus={() => setActive(i)}
                            onClick={() => setActive(i)}
                            aria-current={i === active ? 'true' : undefined}
                            className={`w-full px-5 py-2 text-left text-sm font-semibold transition ${i === active ? 'bg-white text-blue-700 shadow-[inset_3px_0_0] shadow-blue-600' : 'text-gray-700 hover:bg-white hover:text-gray-900'}`}
                          >
                            {s.title}
                          </button>
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              ))}
              <Link href={menu.href} onClick={() => setOpen(false)} className="mx-5 mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:underline">
                All {menu.label.toLowerCase()} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </nav>
            <div className="min-h-72 flex-1 p-6">
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-bold text-gray-900">{section.title}</h2>
                {section.viewAll && (
                  <Link href={section.viewAll} onClick={() => setOpen(false)} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-rose-600 hover:underline">
                    View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
              <ul className="columns-2 gap-x-8 lg:columns-3 xl:columns-4">
                {section.links.map((l) => (
                  <li key={l.href} className="break-inside-avoid">
                    <Link href={l.href} onClick={() => setOpen(false)} className="block rounded-md px-2 py-1.5 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-700">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
