import { Ruby } from './Ruby';

/** 文の［　］（自分で書き足すところ）を目立たせて表示する */
export function PlaceholderText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(［[^］]*］)/);
  return (
    <span className={className}>
      {parts.map((p, i) => (p.startsWith('［') ? <mark key={i} className="ph">{p}</mark> : <Ruby key={i} text={p} />))}
    </span>
  );
}
