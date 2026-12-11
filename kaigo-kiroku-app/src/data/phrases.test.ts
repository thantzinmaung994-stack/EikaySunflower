import { describe, expect, it } from 'vitest';
import { CATEGORIES } from './categories';
import { isFreePhrase, PHRASES } from './phrases';
import { checkSoap } from '../lib/checker';
import { polish } from '../lib/polish';

describe('例文', () => {
  it('150文、12種類すべてにあり、IDは重ならない', () => {
    expect(PHRASES.length).toBe(150);
    for (const c of CATEGORIES) expect(PHRASES.some((p) => p.category === c.id), c.id).toBe(true);
    expect(new Set(PHRASES.map((p) => p.id)).size).toBe(PHRASES.length);
  });

  it('無料は各種類3文（合計36文）', () => {
    expect(PHRASES.filter(isFreePhrase).length).toBe(CATEGORIES.length * 3);
  });

  it('例文の中に、推測・職員の感情・あいまいな言葉・尊厳を傷つける言葉・敬語がない', () => {
    for (const p of PHRASES) {
      const t = p.text.replace(/［[^］]*］/g, 'X');
      const f = checkSoap({ s: '', o: p.part === 'O' ? t : '', a: p.part === 'A' ? t : '', p: '' })
        .filter((x) => ['speculation', 'feeling', 'label', 'vague'].includes(x.code ?? ''));
      expect(f.map((x) => x.match), p.id).toEqual([]);
      expect(polish(t).changes.filter((c) => c.kind === 'keigo' || c.kind === 'particle'), p.id).toEqual([]);
    }
  });

  it('［　］が残ったまま採点すると、書きかえるよう指摘する', () => {
    const f = checkSoap({ s: '「痛い」', o: '［時刻］ 居室にて体温37.8℃。', a: '発熱の可能性がある。', p: '看護師に報告する。' });
    expect(f.some((x) => x.code === 'placeholder' && x.part === 'O')).toBe(true);
    const ok = checkSoap({ s: '「痛い」', o: '7:30 居室にて体温37.8℃。', a: '発熱の可能性がある。', p: '看護師に報告する。' });
    expect(ok.some((x) => x.code === 'placeholder')).toBe(false);
  });
});
