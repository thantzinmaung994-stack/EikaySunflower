import type { FiveW1H } from '../types';

/**
 * 「5W1H で整理」に書いたことだけで、O（客観的情報）の文を組み立てる。
 * 書いていないところは［　］の空欄にする（事実を作らない）。
 * 並び：いつ、誰は（なぜ）どのように どこ 何をした。
 *   例：12:40 昼食後、Aさんは車いすを自走して居室へ戻った。
 */
export function composeFrom5W1H(w: FiveW1H): { text: string; missing: (keyof FiveW1H)[] } {
  const v = (k: keyof FiveW1H) => w[k].trim().replace(/[。．]$/, '');
  const missing = (['when', 'who', 'what'] as const).filter((k) => !v(k));

  const when = v('when') || '［いつ］';
  const who = v('who');
  const whoPart = who ? (/[はが]$/.test(who) ? who : `${who}は`) : '';
  const why = v('why');
  const whyPart = why ? `${why}${/(ため|ので|から)、?$/.test(why) ? '' : 'ため'}、`.replace(/、、$/, '、') : '';
  const how = v('how');
  // 「車いすを自走」「一部介助」のように名詞で終わるときは「して」、「〜て・〜で」ならそのまま
  const howPart = how ? (/[てで、]$/.test(how) ? how : /[一-龥ァ-ヶー]$/.test(how) ? `${how}して` : `${how}、`) : '';
  const where = v('where');
  // 場所に助詞がなければ「で」（居室で）。「へ・に・から・まで・にて」はそのまま
  const wherePart = where ? (/(へ|に|で|から|まで|にて|を)$/.test(where) ? where : `${where}で`) : '';
  const what = v('what') || '［何をした］';

  const text = `${when}、${whoPart}${whyPart}${howPart}${wherePart}${what}。`;
  return { text, missing };
}
