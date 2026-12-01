// Draws the hint keyboard: every key in its finger's colour, with the keys to
// press now lit up, and a sentence saying which fingers to use.
import { config } from './config';
import { chord, charOn, finger, physicalRows, type KeyPress, type Layout, type Learned, type Platform, type Shape } from './layouts';

export interface KeyboardView {
  layout: Layout;
  learned: Learned;
  shape: Shape;
  platform: Platform;
}

const isLetter = (ch: string) => ch.toLowerCase() !== ch.toUpperCase();

/** What's printed on a key: one capital for letters, otherwise the Shift character above the plain one. */
function keyLabel(view: KeyboardView, code: string): { top?: string; main?: string; alt?: string } {
  const plain = charOn(view.layout, view.learned, code, 'plain');
  const shift = charOn(view.layout, view.learned, code, 'shift');
  const alt = charOn(view.layout, view.learned, code, 'alt');
  if (code === 'Space') return {};
  if (plain && isLetter(plain) && (!shift || shift === plain.toUpperCase())) return { main: plain.toUpperCase(), alt };
  return { top: shift, main: plain, alt };
}

export function renderKeyboard(el: HTMLElement, view: KeyboardView, press: KeyPress | null) {
  const keys = press ? chord(press, view.platform) : null;
  el.replaceChildren(
    ...physicalRows(view.shape, view.platform, view.layout).map((row) => {
      const r = document.createElement('div');
      r.className = 'kb-row';
      for (const key of row) {
        const b = document.createElement('div');
        b.className = 'key';
        b.style.flexGrow = String(key.width);
        const f = finger(key.code);
        if (f) b.style.background = config.fingers[f];
        if (key.lower) b.classList.add('lower');
        if (key.code === 'KeyF' || key.code === 'KeyJ' || (view.layout.id === 'dvorak' && (key.code === 'KeyU' || key.code === 'KeyH'))) {
          b.classList.add('bump'); // the little bumps your pointer fingers find without looking
        }
        if (keys && (key.code === keys.code || key.code === keys.modifier)) b.classList.add('press');
        if (key.label) {
          b.classList.add('word');
          b.textContent = key.label;
        } else {
          const { top, main, alt } = keyLabel(view, key.code);
          for (const [cls, text] of [['top', top], ['main', main], ['alt', alt]] as const) {
            if (!text) continue;
            const s = document.createElement('span');
            s.className = cls;
            s.textContent = text;
            b.append(s);
          }
        }
        r.append(b);
      }
      return r;
    }),
  );
}

const modifierName = (code: string, view: KeyboardView) => {
  if (code.startsWith('Shift')) return 'Shift';
  if (view.platform === 'mac') return 'Option';
  return view.layout.altGr ? 'AltGr' : 'Alt';
};

/** "Hold Shift with your left little finger, then press A with your left little finger." */
export function describe(view: KeyboardView, press: KeyPress, ch: string): string {
  const { modifier, code } = chord(press, view.platform);
  const name = (c: string) => config.fingerNames[finger(c) ?? 'thumb'];
  const what = ch === ' ' ? 'the space bar' : isLetter(ch) ? ch.toUpperCase() : `the ${ch} key`;
  const then = `press ${what} with your ${name(code)}`;
  if (!modifier) return `${then[0].toUpperCase()}${then.slice(1)}.`;
  return `Hold ${modifierName(modifier, view)} with your ${name(modifier)}, then ${then}.`;
}

/** The colour key for fingers, from the left little finger round to the right. */
export function renderLegend(el: HTMLElement) {
  el.replaceChildren(
    ...(Object.keys(config.fingers) as (keyof typeof config.fingers)[]).map((f) => {
      const s = document.createElement('span');
      s.style.background = config.fingers[f];
      s.textContent = config.fingerNames[f].replace(' finger', '');
      return s;
    }),
  );
}
