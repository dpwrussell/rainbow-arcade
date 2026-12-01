// The game rules, with nothing on screen: what to type, what's been typed and
// how many mistakes. Only the right key moves you on, so the typed line always
// matches the start of the target.

export interface Round {
  target: string;
  typed: number; // how many characters are done
  mistakes: number;
  wrongInARow: number;
}

export const newRound = (target: string): Round => ({ target, typed: 0, mistakes: 0, wrongInARow: 0 });
export const isDone = (r: Round) => r.typed >= r.target.length;
export const expected = (r: Round): string | undefined => r.target[r.typed];

/** Phones and tablets often type curly quotes; count them as the plain ones. */
export function normalise(ch: string): string {
  if (ch === '‘' || ch === '’') return "'";
  if (ch === '“' || ch === '”') return '"';
  if (ch === ' ') return ' ';
  return ch;
}

export type Result = 'right' | 'wrong' | 'done' | 'ignored';

export function press(r: Round, ch: string): Result {
  if (isDone(r)) return 'ignored';
  if (normalise(ch) !== expected(r)) {
    r.mistakes++;
    r.wrongInARow++;
    return 'wrong';
  }
  r.typed++;
  r.wrongInARow = 0;
  return isDone(r) ? 'done' : 'right';
}

/** A random item, but not the same one twice in a row. */
export function pick(items: string[], previous: string | undefined, rand = Math.random): string {
  const choices = items.length > 1 ? items.filter((i) => i !== previous) : items;
  return choices[Math.floor(rand() * choices.length)];
}

/** 3 stars for no mistakes, 2 for a few (up to one for every five letters), 1 otherwise. */
export function stars(r: Round): 1 | 2 | 3 {
  if (r.mistakes === 0) return 3;
  return r.mistakes <= Math.max(1, Math.floor(r.target.length / 5)) ? 2 : 1;
}
