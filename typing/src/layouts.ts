// Keyboards: which characters each layout puts on each key, how the keys are
// laid out physically, which finger presses each key, and how we guess the
// player's keyboard.
//
// Keys are named by their position (KeyboardEvent.code), not by what's printed
// on them: 'KeyQ' is the top-left letter key, which types q on QWERTY, a on
// AZERTY and ' on Dvorak. That's what lets us learn the real layout as the
// player types: every key press tells us "this position types this character".

export type Platform = 'mac' | 'windows' | 'linux';
export type Shape = 'ansi' | 'iso';
/** Plain press, with Shift, or with Option (Mac) / AltGr (Windows and Linux). */
export type Layer = 'plain' | 'shift' | 'alt';
export type Finger = 'L5' | 'L4' | 'L3' | 'L2' | 'R2' | 'R3' | 'R4' | 'R5' | 'thumb';

export interface Layout {
  id: string;
  name: string;
  /** Four rows of characters, one per key in CHAR_CODES. A space means nothing there. */
  plain: string[];
  shift: string[];
  /** Characters typed with Option / AltGr, and the key that types each one. */
  alt?: Record<string, string>;
  /** Dead keys: pressing them types nothing until the next key, so we never ask for them. */
  dead?: string;
  /** Windows and Linux label the right Alt key AltGr for this layout. */
  altGr?: boolean;
}

/** The character keys, row by row, in the order each layout lists its characters. */
export const CHAR_CODES: string[][] = [
  ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'],
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', 'Backslash'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'],
  ['IntlBackslash', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
];

export const LAYOUTS: Layout[] = [
  {
    id: 'us',
    name: 'US (QWERTY)',
    plain: ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", '\\zxcvbnm,./'],
    shift: ['~!@#$%^&*()_+', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', '|ZXCVBNM<>?'],
  },
  {
    id: 'uk',
    name: 'UK (QWERTY)',
    plain: ['`1234567890-=', 'qwertyuiop[]#', "asdfghjkl;'", '\\zxcvbnm,./'],
    shift: ['¬!"£$%^&*()_+', 'QWERTYUIOP{}~', 'ASDFGHJKL:@', '|ZXCVBNM<>?'],
    alt: { '€': 'Digit4' },
    altGr: true,
  },
  {
    id: 'uk-mac',
    name: 'UK Mac (QWERTY)',
    plain: ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", '§zxcvbnm,./'],
    shift: ['~!@£$%^&*()_+', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', '±ZXCVBNM<>?'],
    alt: { '#': 'Digit3', '€': 'Digit2' },
  },
  {
    id: 'dvorak',
    name: 'Dvorak',
    plain: ['`1234567890[]', "',.pyfgcrl/=\\", 'aoeuidhtns-', '\\;qjkxbmwvz'],
    shift: ['~!@#$%^&*(){}', '"<>PYFGCRL?+|', 'AOEUIDHTNS_', '|:QJKXBMWVZ'],
  },
  {
    id: 'colemak',
    name: 'Colemak',
    plain: ['`1234567890-=', 'qwfpgjluy;[]\\', "arstdhneio'", '\\zxcvbkm,./'],
    shift: ['~!@#$%^&*()_+', 'QWFPGJLUY:{}|', 'ARSTDHNEIO"', '|ZXCVBKM<>?'],
  },
  {
    id: 'de',
    name: 'German (QWERTZ)',
    plain: ['^1234567890ß´', 'qwertzuiopü+#', 'asdfghjklöä', '<yxcvbnm,.-'],
    shift: ['°!"§$%&/()=?`', "QWERTZUIOPÜ*'", 'ASDFGHJKLÖÄ', '>YXCVBNM;:_'],
    alt: { '@': 'KeyQ', '€': 'KeyE', '{': 'Digit7', '[': 'Digit8', ']': 'Digit9', '}': 'Digit0', '\\': 'Minus', '~': 'BracketRight', '|': 'IntlBackslash' },
    dead: '^´`~',
    altGr: true,
  },
  {
    id: 'fr',
    name: 'French (AZERTY)',
    plain: ['²&é"\'(-è_çà)=', 'azertyuiop^$*', 'qsdfghjklmù', '<wxcvbn,;:!'],
    shift: [' 1234567890°+', 'AZERTYUIOP¨£µ', 'QSDFGHJKLM%', '>WXCVBN?./§'],
    alt: { '~': 'Digit2', '#': 'Digit3', '{': 'Digit4', '[': 'Digit5', '|': 'Digit6', '`': 'Digit7', '\\': 'Digit8', '^': 'Digit9', '@': 'Digit0', ']': 'Minus', '}': 'Equal', '€': 'KeyE' },
    dead: '^¨~`',
    altGr: true,
  },
];

export const layoutById = (id: string) => LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0];

// --- What each key types ---------------------------------------------------

/** Characters we've seen the player's own keyboard type: code → layer → character. */
export type Learned = Record<string, Partial<Record<Layer, string>>>;
export interface KeyPress {
  code: string;
  layer: Layer;
}

const position = new Map(CHAR_CODES.flatMap((row, r) => row.map((code, c) => [code, [r, c]] as const)));

/** What a layout's own chart says a key types. */
export function baseChar(layout: Layout, code: string, layer: Layer): string | undefined {
  if (code === 'Space') return layer === 'plain' ? ' ' : undefined;
  if (layer === 'alt') return Object.entries(layout.alt ?? {}).find(([, c]) => c === code)?.[0];
  const pos = position.get(code);
  if (!pos) return undefined;
  const ch = layout[layer][pos[0]][pos[1]];
  return ch === ' ' ? undefined : ch;
}

/** What a key types: what we've seen it type, or else what the layout's chart says. */
export function charOn(layout: Layout, learned: Learned, code: string, layer: Layer): string | undefined {
  return learned[code]?.[layer] ?? baseChar(layout, code, layer);
}

const LAYERS: Layer[] = ['plain', 'shift', 'alt'];
const ALL_CODES = [...CHAR_CODES.flat(), 'Space'];

/** How to type a character: which key, and whether to hold Shift or Option/AltGr. */
export function keyFor(ch: string, layout: Layout, learned: Learned = {}): KeyPress | null {
  // Trust what we've actually seen first, then the chart (skipping keys we've seen type something else).
  for (const layer of LAYERS) {
    for (const code of ALL_CODES) if (learned[code]?.[layer] === ch) return { code, layer };
  }
  if (layout.dead?.includes(ch)) return null;
  for (const layer of LAYERS) {
    for (const code of ALL_CODES) if (charOn(layout, learned, code, layer) === ch) return { code, layer };
  }
  return null;
}

// --- Guessing the player's keyboard ----------------------------------------

/** From navigator.userAgentData.platform or navigator.platform. iPads and iPhones count as Mac. */
export function detectPlatform(platform: string): Platform {
  if (/mac|iphone|ipad|ipod/i.test(platform)) return 'mac';
  if (/win/i.test(platform)) return 'windows';
  return 'linux';
}

// Countries whose keyboards are usually ISO (an extra key by the left Shift and a tall Enter).
const ANSI_REGIONS = ['US', 'CA', 'AU', 'NZ', 'PH', 'IN', 'JP', 'KR', 'TW', 'CN', 'HK', 'SG', 'BR', 'MX'];

/** A first guess from the browser's language, like 'en-GB'. Corrected if the ISO-only key is ever pressed. */
export function guessShape(language: string): Shape {
  const [lang, region] = language.split('-');
  if (region) return ANSI_REGIONS.includes(region.toUpperCase()) ? 'ansi' : 'iso';
  return lang === 'en' ? 'ansi' : 'iso';
}

/** A first guess from the browser's language, before the keyboard has told us anything. */
export function guessLayout(language: string, platform: Platform): string {
  const [lang, region = ''] = language.toLowerCase().split('-');
  if (lang === 'de') return 'de';
  if (lang === 'fr' && region !== 'ca') return 'fr';
  if (lang === 'en' && ['gb', 'ie'].includes(region)) return platform === 'mac' ? 'uk-mac' : 'uk';
  return 'us';
}

/**
 * The layout that best matches what we've seen the keyboard type. Each key that
 * matches the chart scores a point and each that doesn't loses one. Ties go to the
 * first guess. Letters count the same as punctuation, so Dvorak, Colemak,
 * AZERTY and QWERTZ show up from the first few letters typed.
 */
export function bestLayout(learned: Learned, guess: string): string {
  let best = guess;
  let bestScore = -Infinity;
  for (const layout of [layoutById(guess), ...LAYOUTS.filter((l) => l.id !== guess)]) {
    let score = 0;
    for (const [code, layers] of Object.entries(learned)) {
      for (const layer of LAYERS) {
        const seen = layers[layer];
        const chart = baseChar(layout, code, layer);
        if (seen === undefined || chart === undefined) continue;
        score += seen === chart ? 1 : -1;
      }
    }
    if (score > bestScore) [best, bestScore] = [layout.id, score];
  }
  return best;
}

/**
 * Learn from one key press: which character came from which key. Returns false
 * for presses that don't tell us anything (arrows, dead keys, Ctrl shortcuts,
 * Caps Lock letters).
 */
export function learn(
  learned: Learned,
  e: { code: string; key: string; shiftKey: boolean; altKey: boolean; ctrlKey: boolean; metaKey: boolean; capsLock: boolean; altGraph: boolean },
): boolean {
  if (e.key.length !== 1 || !e.code || e.metaKey) return false;
  if (e.capsLock && e.key.toLowerCase() !== e.key.toUpperCase()) return false; // Caps Lock flips letters
  const alt = e.altGraph || e.altKey;
  if (e.ctrlKey && !alt) return false;
  if (alt && e.shiftKey) return false; // a layer we don't show
  const layer: Layer = alt ? 'alt' : e.shiftKey ? 'shift' : 'plain';
  learned[e.code] = { ...learned[e.code], [layer]: e.key };
  return true;
}

// --- The physical keyboard -------------------------------------------------

export interface PhysicalKey {
  code: string;
  width: number; // in key widths; every row adds up to 15
  /** Label for keys that don't type a character, like Shift. */
  label?: string;
  /** The bottom half of a tall ISO Enter key. */
  lower?: boolean;
}

const k = (code: string, width = 1, label?: string): PhysicalKey => ({ code, width, label });
const chars = (row: number, from = 0, to?: number) => CHAR_CODES[row].slice(from, to).map((code) => k(code));

const NAMES: Record<Platform, Record<string, string>> = {
  mac: { Backspace: 'delete', Tab: 'tab', CapsLock: 'caps lock', Enter: 'return', Shift: 'shift' },
  windows: { Backspace: '⟵ Backspace', Tab: 'Tab ↹', CapsLock: 'Caps Lock', Enter: 'Enter ↵', Shift: '⇧ Shift' },
  linux: { Backspace: '⟵ Backspace', Tab: 'Tab ↹', CapsLock: 'Caps Lock', Enter: 'Enter ↵', Shift: '⇧ Shift' },
};

/** Every key on the keyboard, row by row, for this shape, platform and layout. */
export function physicalRows(shape: Shape, platform: Platform, layout: Layout): PhysicalKey[][] {
  const n = NAMES[platform];
  const top = chars(0);
  const lowerLeft = [k('IntlBackslash')];
  // On Mac ISO keyboards the key left of 1 (§) reports itself as IntlBackslash and the key
  // by the left Shift (`) as Backquote, so swap them to put each where it really is.
  if (platform === 'mac' && shape === 'iso') [top[0], lowerLeft[0]] = [k('IntlBackslash'), k('Backquote')];

  const rows: PhysicalKey[][] =
    shape === 'ansi'
      ? [
          [...top, k('Backspace', 2, n.Backspace)],
          [k('Tab', 1.5, n.Tab), ...chars(1, 0, 12), k('Backslash', 1.5)],
          [k('CapsLock', 1.75, n.CapsLock), ...chars(2), k('Enter', 2.25, n.Enter)],
          [k('ShiftLeft', 2.25, n.Shift), ...chars(3, 1), k('ShiftRight', 2.75, n.Shift)],
        ]
      : [
          [...top, k('Backspace', 2, n.Backspace)],
          [k('Tab', 1.5, n.Tab), ...chars(1, 0, 12), k('Enter', 1.5, n.Enter)],
          [k('CapsLock', 1.75, n.CapsLock), ...chars(2), k('Backslash'), { ...k('Enter', 1.25), lower: true }],
          [k('ShiftLeft', 1.25, n.Shift), ...lowerLeft, ...chars(3, 1), k('ShiftRight', 2.75, n.Shift)],
        ];

  if (platform === 'mac') {
    rows.push([
      k('Fn', 1, 'fn'), k('ControlLeft', 1, 'control'), k('AltLeft', 1.25, 'option'), k('MetaLeft', 1.5, 'command'),
      k('Space', 4.5), k('MetaRight', 1.5, 'command'), k('AltRight', 1.25, 'option'),
      k('ArrowLeft', 1, '◀'), k('ArrowUpDown', 1, '▲▼'), k('ArrowRight', 1, '▶'),
    ]);
  } else {
    const logo = platform === 'windows' ? '⊞' : '❖';
    rows.push([
      k('ControlLeft', 1.25, 'Ctrl'), k('MetaLeft', 1.25, logo), k('AltLeft', 1.25, 'Alt'), k('Space', 6.25),
      k('AltRight', 1.25, layout.altGr ? 'AltGr' : 'Alt'), k('MetaRight', 1.25, logo), k('ContextMenu', 1.25, '☰'), k('ControlRight', 1.25, 'Ctrl'),
    ]);
  }
  return rows;
}

// --- Fingers ---------------------------------------------------------------

const FINGER_KEYS: Record<Finger, string[]> = {
  L5: ['Backquote', 'Digit1', 'Tab', 'KeyQ', 'CapsLock', 'KeyA', 'ShiftLeft', 'IntlBackslash', 'KeyZ', 'ControlLeft', 'Fn'],
  L4: ['Digit2', 'KeyW', 'KeyS', 'KeyX'],
  L3: ['Digit3', 'KeyE', 'KeyD', 'KeyC'],
  L2: ['Digit4', 'Digit5', 'Digit6', 'KeyR', 'KeyT', 'KeyF', 'KeyG', 'KeyV', 'KeyB'],
  R2: ['Digit7', 'KeyY', 'KeyU', 'KeyH', 'KeyJ', 'KeyN', 'KeyM'],
  R3: ['Digit8', 'KeyI', 'KeyK', 'Comma'],
  R4: ['Digit9', 'KeyO', 'KeyL', 'Period'],
  R5: ['Digit0', 'Minus', 'Equal', 'Backspace', 'KeyP', 'BracketLeft', 'BracketRight', 'Backslash', 'Semicolon', 'Quote', 'Enter', 'Slash', 'ShiftRight', 'ControlRight'],
  thumb: ['Space', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'],
};
const fingerOf = new Map(Object.entries(FINGER_KEYS).flatMap(([f, codes]) => codes.map((c) => [c, f as Finger])));

export const finger = (code: string): Finger | undefined => fingerOf.get(code);
export const isLeft = (code: string) => finger(code)?.startsWith('L') ?? false;

/** The full set of keys to press: the modifier first (on the other hand, as touch typists do), then the key. */
export function chord(press: KeyPress, platform: Platform): { modifier?: string; code: string } {
  if (press.layer === 'plain') return { code: press.code };
  const left = isLeft(press.code);
  if (press.layer === 'shift') return { modifier: left ? 'ShiftRight' : 'ShiftLeft', code: press.code };
  // AltGr is always the right Alt. On a Mac, either Option works: use the other hand's.
  return { modifier: platform !== 'mac' || left ? 'AltRight' : 'AltLeft', code: press.code };
}
