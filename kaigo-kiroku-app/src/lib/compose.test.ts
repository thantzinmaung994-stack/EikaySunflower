import { describe, expect, it } from 'vitest';
import { composeFrom5W1H } from './compose';

const W = { when: '', where: '', who: '', what: '', why: '', how: '' };

describe('5W1H から文を組み立てる', () => {
  it('お手本：昼食後に車いすを自走して居室へ戻った', () => {
    expect(composeFrom5W1H({ ...W, when: '12:40 昼食後', who: 'Aさん', where: '居室へ', how: '車いすを自走', what: '戻った' }).text)
      .toBe('12:40 昼食後、Aさんは車いすを自走して居室へ戻った。');
  });

  it('場所に助詞がなければ「で」、理由は「ため、」でつなぐ', () => {
    expect(composeFrom5W1H({ ...W, when: '7:30', who: 'Bさん', where: '居室', what: '体温37.8℃だった', why: '顔が赤かった' }).text)
      .toBe('7:30、Bさんは顔が赤かったため、居室で体温37.8℃だった。');
  });

  it('書いていないところは空欄にして、足りない項目を返す', () => {
    const r = composeFrom5W1H({ ...W, who: 'Cさん' });
    expect(r.text).toBe('［いつ］、Cさんは［何をした］。');
    expect(r.missing).toEqual(['when', 'what']);
  });

  it('文末の句点は二重にしない', () => {
    expect(composeFrom5W1H({ ...W, when: '10:00', what: '体操に参加した。' }).text).toBe('10:00、体操に参加した。');
  });
});
