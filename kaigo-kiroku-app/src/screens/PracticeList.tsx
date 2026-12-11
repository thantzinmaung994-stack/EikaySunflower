import { useState } from 'react';
import { Ruby } from '../components/Ruby';
import { CATEGORIES, categoryById, catName } from '../data/categories';
import { SCENARIOS } from '../data/scenarios';
import { t } from '../i18n';
import { isFreeScenario } from '../lib/premium';
import type { CategoryId, Lang, RecordEntry } from '../types';

interface Props {
  lang: Lang;
  records: RecordEntry[];
  onSelect: (id: string) => void;
  onFree: () => void;
  onPolish: () => void;
  onPhrases: () => void;
  premium: boolean;
  onLocked: () => void;
}

const grade = (s: number) => (s >= 80 ? 'good' : s >= 50 ? 'mid' : 'low');

export function PracticeList({ lang, records, onSelect, onFree, onPolish, onPhrases, premium, onLocked }: Props) {
  const [filter, setFilter] = useState<CategoryId | 'all'>('all');
  const list = SCENARIOS.filter((s) => filter === 'all' || s.category === filter);
  const best = (id: string) =>
    records.filter((r) => r.scenarioId === id && r.score !== undefined).reduce<number | undefined>((m, r) => (m === undefined || r.score! > m ? r.score : m), undefined);

  return (
    <>
      <div className="card">
        <h2>{t(lang, 'tabPractice')}</h2>
        <div className="tool-grid">
          <button className="tool-tile" onClick={onFree}>
            <span className="ico">✏️</span>
            <b><Ruby text={t(lang, 'mode_free')} /></b>
            <small><Ruby text={t(lang, 'toolFreeSub')} /></small>
          </button>
          <button className="tool-tile" onClick={onPhrases}>
            <span className="ico">📚</span>
            <b><Ruby text={t(lang, 'phrasesTitle')} /></b>
            <small><Ruby text={t(lang, 'toolPhrasesSub')} /></small>
          </button>
          <button className="tool-tile" onClick={onPolish}>
            <span className="ico">📋</span>
            <b><Ruby text={t(lang, 'polishTitle')} /></b>
            <small><Ruby text={t(lang, 'toolPolishSub')} /></small>
          </button>
        </div>
        <h3 style={{ marginTop: 14 }}><Ruby text={t(lang, 'scenePractice')} /></h3>
        <div className="cat-grid">
          <button className={`cat-tile${filter === 'all' ? ' active' : ''}`} onClick={() => setFilter('all')}>
            <span className="ico">📚</span>ALL
          </button>
          {CATEGORIES.filter((c) => SCENARIOS.some((s) => s.category === c.id)).map((c) => (
            <button key={c.id} className={`cat-tile${filter === c.id ? ' active' : ''}`} onClick={() => setFilter(c.id)}>
              <span className="ico">{c.icon}</span>
              {catName(c, lang)}
            </button>
          ))}
        </div>
      </div>

      {list.map((s) => {
        const c = categoryById(s.category);
        const b = best(s.id);
        const locked = !premium && !isFreeScenario(s);
        return (
          <button key={s.id} className={`list-item${locked ? ' locked' : ''}`} onClick={() => (locked ? onLocked() : onSelect(s.id))}>
            <span className="ico">{c.icon}</span>
            <div className="body">
              <b><Ruby text={s.title} /></b>
              <div className="meta">
                <span className={`badge lv${s.level}`}>{t(lang, 'level')} {s.level}</span>
                {s.resident}
              </div>
            </div>
            {locked ? <span className="lock-badge">🔒 {t(lang, 'locked')}</span> : b !== undefined ? <div className={`score-pill ${grade(b)}`}>{b}</div> : <div className="score-pill muted">›</div>}
          </button>
        );
      })}
    </>
  );
}
