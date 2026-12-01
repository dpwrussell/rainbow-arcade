import { describe, expect, it } from 'vitest';
import { expected, isDone, newRound, pick, press, stars } from '../src/game';

describe('a round', () => {
  it('only moves on for the right key, and counts mistakes', () => {
    const r = newRound('Hi!');
    expect(press(r, 'h')).toBe('wrong');
    expect(r.typed).toBe(0);
    expect(press(r, 'H')).toBe('right');
    expect(expected(r)).toBe('i');
    expect(press(r, 'x')).toBe('wrong');
    expect(press(r, 'y')).toBe('wrong');
    expect(r.wrongInARow).toBe(2);
    expect(press(r, 'i')).toBe('right');
    expect(r.wrongInARow).toBe(0);
    expect(press(r, '!')).toBe('done');
    expect(isDone(r)).toBe(true);
    expect(press(r, '!')).toBe('ignored');
    expect(r.mistakes).toBe(3);
  });

  it("accepts curly quotes from phones as plain ones", () => {
    const r = newRound(`It's "ok"`);
    for (const ch of 'It’s “ok”') press(r, ch);
    expect(isDone(r)).toBe(true);
    expect(r.mistakes).toBe(0);
  });

  it('gives stars for few mistakes', () => {
    const r = newRound('a long sentence');
    expect(stars(r)).toBe(3);
    r.mistakes = 3;
    expect(stars(r)).toBe(2);
    r.mistakes = 4;
    expect(stars(r)).toBe(1);
    expect(stars({ ...newRound('cat'), mistakes: 1 })).toBe(2);
  });
});

describe('pick', () => {
  it('never picks the same thing twice in a row', () => {
    const items = ['a', 'b', 'c'];
    let last: string | undefined;
    for (let i = 0; i < 100; i++) {
      const next = pick(items, last);
      expect(next).not.toBe(last);
      last = next;
    }
    expect(pick(['only'], 'only')).toBe('only');
  });
});
