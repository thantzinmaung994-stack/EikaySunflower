import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, catName } from '../data/categories';
import { isFreePhrase, PHRASES, type Phrase, type PhrasePart } from '../data/phrases';
import { t } from '../i18n';
import { my } from '../lib/myanmar';
import { loadJson, saveJson } from '../lib/storage';
import type { CategoryId, Lang } from '../types';
import { PlaceholderText } from './PlaceholderText';
import { Speak } from './Speak';

const FAV_KEY = 'kaigo-kiroku:phrase-favorites';
const PARTS: PhrasePart[] = ['S', 'O', 'A', 'P'];

interface Props {
  lang: Lang;
  premium: boolean;
  /** はじめに開いておく記録の種類 */
  category?: CategoryId;
  /** 記入画面から開いたとき：例文を欄に入れる。ないときは例文集（コピーだけ） */
  onInsert?: (p: Phrase) => void;
  onLocked: () => void;
  onClose?: () => void;
  /** 場面練習のヒントとして開いているとき */
  hint?: boolean;
}

/** 読み上げでは［　］を読まない */
const speakable = (s: string) => s.replace(/［[^］]*］/g, '、');

/** 例文を探して選ぶ（例文集の画面と、記入画面のヒントの両方で使う） */
export function PhrasePicker({ lang, premium, category, onInsert, onLocked, onClose, hint }: Props) {
  const [cat, setCat] = useState<CategoryId | 'fav'>(category ?? 'vital');
  const [part, setPart] = useState<PhrasePart | 'all'>('all');
  const [q, setQ] = useState('');
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState('');

  useEffect(() => {
    void loadJson<string[]>(FAV_KEY, []).then((x) => setFavs(new Set(x)));
  }, []);

  const toggleFav = (id: string) =>
    setFavs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      void saveJson(FAV_KEY, [...next]);
      return next;
    });

  const list = useMemo(() => {
    const words = q.trim().split(/\s+/).filter(Boolean);
    return PHRASES.filter(
      (p) =>
        (words.length ? true : cat === 'fav' ? favs.has(p.id) : p.category === cat) &&
        (part === 'all' || p.part === part) &&
        words.every((w) => p.text.includes(w) || (my(`phrase.${p.id}`) ?? '').includes(w)),
    );
  }, [cat, part, q, favs]);

  const copy = (p: Phrase) =>
    navigator.clipboard?.writeText(p.text).then(
      () => setMsg(t(lang, 'copied')),
      () => setMsg(t(lang, 'copyManual')),
    ) ?? setMsg(t(lang, 'copyManual'));

  return (
    <div className={`phrase-picker${onInsert ? ' inline' : ''}`}>
      {onClose && (
        <div className="row-between" style={{ marginBottom: 6 }}>
          <b>{hint ? `💡 ${t(lang, 'hintTitle')}` : `📚 ${t(lang, 'phrasesTitle')}`}</b>
          <button type="button" className="btn ghost small" onClick={onClose}>{t(lang, 'close')}</button>
        </div>
      )}
      {hint && <div className="finding info" style={{ fontSize: 13 }}>{t(lang, 'hintNote')}</div>}

      <input className="phrase-search" type="search" value={q} placeholder={t(lang, 'phrasesSearch')} onChange={(e) => setQ(e.target.value)} />

      {!q && (
        <div className="chip-row" role="tablist">
          <button type="button" className={`chip${cat === 'fav' ? ' on' : ''}`} onClick={() => setCat('fav')}>★ {t(lang, 'favorites')}</button>
          {CATEGORIES.map((c) => (
            <button type="button" key={c.id} className={`chip${cat === c.id ? ' on' : ''}`} onClick={() => setCat(c.id)}>
              {c.icon} {catName(c, lang)}
            </button>
          ))}
        </div>
      )}

      <div className="seg part-seg">
        <button type="button" className={part === 'all' ? 'on' : ''} onClick={() => setPart('all')}>{t(lang, 'phrasesAll')}</button>
        {PARTS.map((x) => (
          <button type="button" key={x} className={part === x ? 'on' : ''} onClick={() => setPart(x)}>{x}</button>
        ))}
      </div>

      {!premium && <div className="muted" style={{ margin: '6px 0' }}>{t(lang, 'phrasesFreeNote')}</div>}
      {msg && <div className="muted" style={{ margin: '6px 0' }}>{msg}</div>}

      {list.length === 0 && <p className="muted">{cat === 'fav' && !q ? t(lang, 'favoritesEmptyPhrase') : t(lang, 'noMatch')}</p>}

      <ul className="phrase-list">
        {list.map((p) => {
          const locked = !premium && !isFreePhrase(p);
          const mm = my(`phrase.${p.id}`);
          return (
            <li key={p.id} className={`phrase${locked ? ' locked' : ''}`}>
              <span className={`soap-letter ${p.part}`}>{p.part}</span>
              <div className="phrase-body">
                {locked ? (
                  <button type="button" className="phrase-lock" onClick={onLocked}>🔒 {t(lang, 'locked')}</button>
                ) : (
                  <>
                    <PlaceholderText text={p.text} className="phrase-text" />
                    {mm && <div className="phrase-my" lang="my">{mm}</div>}
                    <div className="phrase-actions">
                      {onInsert ? (
                        <button type="button" className="btn small" onClick={() => onInsert(p)}>＋ {p.part}{t(lang, 'phraseInsert')}</button>
                      ) : (
                        <button type="button" className="btn secondary small" onClick={() => copy(p)}>{t(lang, 'copy')}</button>
                      )}
                      <Speak text={speakable(p.text)} />
                      <button type="button" className={`fav-btn${favs.has(p.id) ? ' on' : ''}`} aria-pressed={favs.has(p.id)} aria-label={t(lang, 'favorites')} onClick={() => toggleFav(p.id)}>
                        {favs.has(p.id) ? '★' : '☆'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
