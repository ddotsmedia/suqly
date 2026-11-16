import Link from 'next/link';
import { Lightbulb } from 'lucide-react';
import { Block, parseInline } from '@/lib/blog';

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((p, i) =>
        p.href ? <Link key={i} href={p.href} className="font-semibold text-blue-700 underline decoration-blue-200 underline-offset-2 hover:decoration-blue-700">{p.text}</Link> : <span key={i}>{p.text}</span>,
      )}
    </>
  );
}

export default function ArticleBody({ body }: { body: Block[] }) {
  return (
    <div className="space-y-5 text-lg leading-relaxed text-gray-700">
      {body.map((b, i) => {
        switch (b.type) {
          case 'h2':
            return <h2 key={i} className="pt-4 text-2xl font-bold text-gray-900">{b.text}</h2>;
          case 'p':
            return <p key={i}><Inline text={b.text} /></p>;
          case 'ul':
          case 'ol': {
            const List = b.type;
            return (
              <List key={i} className={`space-y-2 pl-6 ${b.type === 'ul' ? 'list-disc' : 'list-decimal'} marker:text-gray-400`}>
                {b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}
              </List>
            );
          }
          case 'tip':
            return (
              <aside key={i} className="flex gap-3 rounded-2xl bg-amber-50 p-5 text-base text-amber-950 ring-1 ring-amber-200">
                <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                <p><Inline text={b.text} /></p>
              </aside>
            );
        }
      })}
    </div>
  );
}
