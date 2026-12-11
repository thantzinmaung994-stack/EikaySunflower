import { PhrasePicker } from '../components/PhrasePicker';
import { Ruby } from '../components/Ruby';
import { PHRASES } from '../data/phrases';
import { t } from '../i18n';
import type { Lang } from '../types';

interface Props {
  lang: Lang;
  premium: boolean;
  onLocked: () => void;
  onBack: () => void;
}

/** 例文集：記録の種類ごとの例文を探して、コピー・読み上げ・お気に入り */
export function Phrases({ lang, premium, onLocked, onBack }: Props) {
  return (
    <>
      <div className="card">
        <h2>📚 <Ruby text={t(lang, 'phrasesTitle')} /> <span className="muted">（{PHRASES.length}）</span></h2>
        <p className="muted"><Ruby text={t(lang, 'phrasesIntro')} /></p>
        <PhrasePicker lang={lang} premium={premium} onLocked={onLocked} />
      </div>
      <button className="btn ghost" style={{ marginTop: 8 }} onClick={onBack}>{t(lang, 'back')}</button>
    </>
  );
}
