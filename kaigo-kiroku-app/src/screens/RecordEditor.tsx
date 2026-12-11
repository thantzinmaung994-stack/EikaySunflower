import { useMemo, useState } from 'react';
import { FieldInput } from '../components/FieldInput';
import { Ruby } from '../components/Ruby';
import { Speak } from '../components/Speak';
import { ResultPanel } from '../components/ResultPanel';
import { AttemptCompare } from '../components/AttemptCompare';
import type { Attempt } from '../lib/attempts';
import { PhrasePicker } from '../components/PhrasePicker';
import { PlaceholderText } from '../components/PlaceholderText';
import type { Phrase } from '../data/phrases';
import { composeFrom5W1H } from '../lib/compose';
import { polish } from '../lib/polish';
import { useSettings } from '../lib/settings';
import { CATEGORIES, categoryById, catName } from '../data/categories';
import { t } from '../i18n';
import { evaluate, type CheckResult } from '../lib/checker';
import { my } from '../lib/myanmar';
import { newId } from '../lib/storage';
import type { CategoryId, FiveW1H, Lang, RecordEntry, Scenario, Soap } from '../types';

interface Props {
  lang: Lang;
  scenario?: Scenario;
  /** 自由記録で最初に選んでおく種類 */
  initialCategory?: CategoryId;
  onSave: (entry: RecordEntry) => void;
  onExit: () => void;
  premium: boolean;
  onLocked: () => void;
}

const EMPTY_W: FiveW1H = { when: '', where: '', who: '', what: '', why: '', how: '' };
const EMPTY_SOAP: Soap = { s: '', o: '', a: '', p: '' };

// 場面モード: 場面→項目→5W1H→SOAP→結果 / 自由モード: 項目→5W1H→SOAP→結果
export function RecordEditor({ lang, scenario, initialCategory, onSave, onExit, premium, onLocked }: Props) {
  const settings = useSettings();
  const [categoryId, setCategoryId] = useState<CategoryId>(scenario?.category ?? initialCategory ?? 'vital');
  const category = categoryById(categoryId);
  const [resident, setResident] = useState(scenario?.resident ?? '');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [w, setW] = useState<FiveW1H>(EMPTY_W);
  const [soap, setSoap] = useState<Soap>(EMPTY_SOAP);
  const [result, setResult] = useState<CheckResult | null>(null);
  /** 書き直す前の回（採点のたびに、前の回をここに残す） */
  const [history, setHistory] = useState<Attempt[]>([]);
  /** 最後に採点したときの SOAP（比べるときの「今回」） */
  const [checkedSoap, setCheckedSoap] = useState<Soap>(EMPTY_SOAP);
  const [savedId, setSavedId] = useState<string | null>(null);
  /** 今の採点結果を保存したか（書き直して採点し直すと、また保存できる） */
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  /** SOAP の画面で開いている道具：例文（場面練習ではヒント）／5W1H から作った文 */
  const [tool, setTool] = useState<'phrases' | 'compose' | null>(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [toolMsg, setToolMsg] = useState('');

  const steps = useMemo(() => (scenario ? ['scene', 'fields', 'w', 'soap', 'result'] : ['fields', 'w', 'soap', 'result']), [scenario]);
  const [stepIdx, setStepIdx] = useState(0);
  const step = steps[stepIdx];

  const go = (d: number) => {
    setStepIdx((i) => Math.min(steps.length - 1, Math.max(0, i + d)));
    window.scrollTo(0, 0);
  };

  const buildEntry = (): RecordEntry => ({
    id: savedId ?? newId(),
    createdAt: new Date().toISOString(),
    mode: scenario ? 'scenario' : 'free',
    scenarioId: scenario?.id,
    category: categoryId,
    resident,
    fields,
    w,
    soap,
    ...(scenario && hintUsed ? { hintUsed: true } : {}),
  });

  const runCheck = () => {
    if (!soap.o.trim()) {
      setError(t(lang, 'emptySoap'));
      return;
    }
    setError('');
    setToolMsg('');
    const entry = buildEntry();
    const r = evaluate(entry, scenario, category);
    if (result) setHistory((h) => [...h, { soap: checkedSoap, result }]);
    setCheckedSoap(soap);
    setResult(r);
    setSaved(false);
    go(1);
  };

  const save = () => {
    const entry = buildEntry();
    entry.score = result?.score;
    setSavedId(entry.id);
    setSaved(true);
    onSave(entry);
  };

  /** 欄の最後に文を足す（前の文が句点で終わっていなければ句点を補う） */
  const append = (k: keyof Soap, text: string) =>
    setSoap((prev) => {
      const cur = prev[k].trim();
      const sep = !cur || /[。」』\n]$/.test(cur) ? '' : '。';
      return { ...prev, [k]: cur + sep + text };
    });

  const insertPhrase = (p: Phrase) => {
    append(p.part.toLowerCase() as keyof Soap, p.text);
    if (scenario) setHintUsed(true);
    setToolMsg(`${p.part}${t(lang, 'phraseInserted')}`);
  };

  const composed = useMemo(() => {
    const c = composeFrom5W1H(w);
    return { ...c, text: polish(c.text, { plain: settings.polishPlain }).draft };
  }, [w, settings.polishPlain]);
  const wEmpty = !Object.values(w).some((x) => x.trim());

  // コンポーネントではなく関数にしておく（毎回別コンポーネントになるとフォーカスが外れる）
  const renderSoap = (k: keyof Soap, letter: 'S' | 'O' | 'A' | 'P') => (
    <div className="field" key={k}>
      <label className="soap-label">
        <span className={`soap-letter ${letter}`}>{letter}</span>
        {t(lang, k).replace(/^[SOAP]\s/, '')}
      </label>
      <textarea
        className={letter === 'O' ? 'big' : ''}
        value={soap[k]}
        placeholder={t(lang, `${k}Ph` as 'sPh')}
        onChange={(e) => setSoap({ ...soap, [k]: e.target.value })}
      />
      {/［[^］]*］/.test(soap[k]) && <div className="hint warn">{t(lang, 'placeholderLeft')}</div>}
    </div>
  );

  return (
    <>
      <div className="stepper">
        {steps.map((s, i) => (
          <div key={s} className={i <= stepIdx ? 'done' : ''} />
        ))}
      </div>

      <div className="card" style={{ borderLeft: `5px solid ${category.color}` }}>
        <div className="muted">
          {scenario ? t(lang, 'mode_scenario') : t(lang, 'mode_free')} ・ {category.icon} {catName(category, lang)}
          {scenario && <> ・ <span className={`badge lv${scenario.level}`}>Lv.{scenario.level}</span></>}
        </div>
        {scenario && <h2 style={{ marginTop: 4 }}><Ruby text={scenario.title} /></h2>}
      </div>

      {step === 'scene' && scenario && (
        <div className="card">
          <h2 className="row-between">{t(lang, 'scene')} <Speak text={scenario.story} /></h2>
          <div className="muted" style={{ marginBottom: 6 }}>{t(lang, 'resident')}: {scenario.resident}</div>
          <div className="story"><Ruby text={scenario.story} /></div>
          {lang === 'my' && my(`scenario.${scenario.id}.story`) && <div className="story-my">{my(`scenario.${scenario.id}.story`)}</div>}
          <h3>{t(lang, 'tips')}</h3>
          <ul className="tips">
            {category.tips.map((x) => <li key={x}><Ruby text={x} /></li>)}
          </ul>
        </div>
      )}

      {step === 'fields' && (
        <div className="card">
          <h2>{t(lang, 'fields')}</h2>
          {!scenario && (
            <>
              <div className="cat-grid" style={{ marginBottom: 12 }}>
                {CATEGORIES.map((c) => (
                  <button key={c.id} className={`cat-tile${c.id === categoryId ? ' active' : ''}`} onClick={() => { setCategoryId(c.id); setFields({}); }}>
                    <span className="ico">{c.icon}</span>
                    {catName(c, lang)}
                  </button>
                ))}
              </div>
              <div className="field">
                <label>{t(lang, 'resident')}</label>
                <input type="text" value={resident} placeholder={t(lang, 'residentPh')} onChange={(e) => setResident(e.target.value)} />
              </div>
            </>
          )}
          <div className="fields-grid">
            {category.fields.map((def) => (
              <FieldInput key={def.id} def={def} lang={lang} value={fields[def.id] ?? ''} onChange={(v) => setFields({ ...fields, [def.id]: v })} />
            ))}
          </div>
          <h3>{t(lang, 'tips')}</h3>
          <ul className="tips">
            {category.tips.map((x) => <li key={x}><Ruby text={x} /></li>)}
          </ul>
        </div>
      )}

      {step === 'w' && (
        <div className="card">
          <h2>{t(lang, 'write5w1h')}</h2>
          {scenario && (
            <details style={{ marginBottom: 8 }}>
              <summary>{t(lang, 'readScene')}</summary>
              <div className="story"><Ruby text={scenario.story} /></div>
            </details>
          )}
          {(['when', 'where', 'who', 'what', 'why', 'how'] as const).map((k) => (
            <div className="field" key={k}>
              <label>{t(lang, k)}</label>
              <input type="text" value={w[k]} onChange={(e) => setW({ ...w, [k]: e.target.value })} />
            </div>
          ))}
        </div>
      )}

      {step === 'soap' && (
        <div className="card">
          <h2>{t(lang, 'writeSoap')}</h2>
          {scenario && (
            <details style={{ marginBottom: 8 }}>
              <summary>{t(lang, 'readScene')}</summary>
              <div className="story"><Ruby text={scenario.story} /></div>
            </details>
          )}
          <div className="tool-bar">
            <button type="button" className={`tool-btn${tool === 'compose' ? ' on' : ''}`} onClick={() => setTool(tool === 'compose' ? null : 'compose')}>
              🧩 {t(lang, 'composeBtn')}
            </button>
            <button type="button" className={`tool-btn${tool === 'phrases' ? ' on' : ''}`} onClick={() => setTool(tool === 'phrases' ? null : 'phrases')}>
              {scenario ? `💡 ${t(lang, 'hintBtn')}` : `📚 ${t(lang, 'phrasesBtn')}`}
            </button>
          </div>
          {tool === 'compose' && (
            <div className="tool-panel">
              <b>🧩 {t(lang, 'composeTitle')}</b>
              {wEmpty ? (
                <p className="muted">{t(lang, 'composeEmpty')}</p>
              ) : (
                <>
                  <p className="compose-text"><PlaceholderText text={composed.text} /></p>
                  <div className="muted">{t(lang, 'composeNote')}</div>
                  <div className="row" style={{ marginTop: 8, gap: 8 }}>
                    <button type="button" className="btn small" onClick={() => { append('o', composed.text); setToolMsg(`O${t(lang, 'phraseInserted')}`); }}>＋ O{t(lang, 'phraseInsert')}</button>
                    <button type="button" className="btn ghost small" onClick={() => go(-1)}>{t(lang, 'composeEdit')}</button>
                  </div>
                </>
              )}
            </div>
          )}
          {tool === 'phrases' && (
            <div className="tool-panel">
              <PhrasePicker lang={lang} premium={premium} category={categoryId} onInsert={insertPhrase} onLocked={onLocked} onClose={() => setTool(null)} hint={!!scenario} />
            </div>
          )}
          {toolMsg && <div className="finding good" role="status">✓ {toolMsg}</div>}
          {renderSoap('s', 'S')}
          {renderSoap('o', 'O')}
          {renderSoap('a', 'A')}
          {renderSoap('p', 'P')}
          {error && <div className="finding error" role="alert">{error}</div>}
        </div>
      )}

      {step === 'result' && result && (
        <>
          {scenario && hintUsed && <div className="finding info">💡 {t(lang, 'hintUsed')}</div>}
          <AttemptCompare lang={lang} history={history} soap={checkedSoap} result={result} scored={!!scenario} />
          <ResultPanel result={result} scenario={scenario} lang={lang} />
        </>
      )}

      <div className="row" style={{ marginTop: 8 }}>
        {stepIdx > 0 && step !== 'result' && (
          <button className="btn ghost" onClick={() => go(-1)}>{t(lang, 'back')}</button>
        )}
        {step === 'result' ? (
          <>
            <button className="btn ghost" onClick={() => go(-1)}>✏️ {t(lang, 'rewrite')}</button>
            <button className="btn" onClick={save} disabled={saved}>{saved ? '✓ ' : ''}{savedId && !saved ? t(lang, 'saveUpdate') : t(lang, 'save')}</button>
            <button className="btn secondary" onClick={onExit}>{t(lang, 'toHistory')}</button>
          </>
        ) : step === 'soap' ? (
          <button className="btn" onClick={runCheck}>{t(lang, 'check')}</button>
        ) : (
          <button className="btn" onClick={() => go(1)}>{t(lang, 'next')}</button>
        )}
      </div>
      {stepIdx === 0 && (
        <button className="btn ghost" style={{ marginTop: 8 }} onClick={onExit}>{t(lang, 'back')}</button>
      )}
    </>
  );
}
