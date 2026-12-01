import { describe, expect, it } from 'vitest';
import { config } from '../src/config';
import {
  bestLayout, CHAR_CODES, chord, detectPlatform, finger, guessLayout, guessShape, keyFor, layoutById, learn,
  LAYOUTS, physicalRows, type Layout, type Learned,
} from '../src/layouts';

/** Everything a layout types without modifiers, like the browser's keyboard map gives us. */
function plainMap(layout: Layout): Learned {
  const learned: Learned = {};
  CHAR_CODES.forEach((row, r) => row.forEach((code, c) => {
    if (layout.plain[r][c] !== ' ') learned[code] = { plain: layout.plain[r][c] };
  }));
  return learned;
}

/** Pretend to type some text on a keyboard with this layout, learning from each key press. */
function typeOn(layout: Layout, text: string): Learned {
  const learned: Learned = {};
  for (const ch of text) {
    const press = keyFor(ch, layout)!;
    learn(learned, {
      code: press.code, key: ch, shiftKey: press.layer === 'shift', altKey: press.layer === 'alt', ctrlKey: false,
      metaKey: false, capsLock: false, altGraph: false,
    });
  }
  return learned;
}

describe('layouts', () => {
  it('have one character (or a space for none) for every key', () => {
    for (const layout of LAYOUTS) {
      for (const layer of ['plain', 'shift'] as const) {
        expect(layout[layer].map((row) => [...row].length), `${layout.id} ${layer}`).toEqual(CHAR_CODES.map((row) => row.length));
      }
      for (const code of Object.values(layout.alt ?? {})) expect(CHAR_CODES.flat()).toContain(code);
    }
  });

  it('can type every word in every level, without dead keys or the ISO-only key', () => {
    const chars = new Set(config.levels.flatMap((l) => l.items.flatMap((item) => [...item])));
    for (const layout of LAYOUTS) {
      for (const ch of chars) {
        const press = keyFor(ch, layout);
        expect(press, `"${ch}" on ${layout.id}`).not.toBeNull();
        expect(press!.code, `"${ch}" on ${layout.id}`).not.toBe('IntlBackslash');
      }
    }
  });

  it('finds the right key and layer', () => {
    expect(keyFor('a', layoutById('us'))).toEqual({ code: 'KeyA', layer: 'plain' });
    expect(keyFor('A', layoutById('us'))).toEqual({ code: 'KeyA', layer: 'shift' });
    expect(keyFor('a', layoutById('fr'))).toEqual({ code: 'KeyQ', layer: 'plain' });
    expect(keyFor('1', layoutById('fr'))).toEqual({ code: 'Digit1', layer: 'shift' });
    expect(keyFor('@', layoutById('de'))).toEqual({ code: 'KeyQ', layer: 'alt' });
    expect(keyFor('"', layoutById('uk'))).toEqual({ code: 'Digit2', layer: 'shift' });
    expect(keyFor('#', layoutById('uk-mac'))).toEqual({ code: 'Digit3', layer: 'alt' });
    expect(keyFor(' ', layoutById('dvorak'))).toEqual({ code: 'Space', layer: 'plain' });
    expect(keyFor('^', layoutById('de'))).toBeNull(); // a dead key
  });

  it('trusts what the keyboard really typed over the chart', () => {
    // Someone with a US chart picked, but their keyboard is really AZERTY.
    const learned: Learned = { KeyQ: { plain: 'a' } };
    expect(keyFor('a', layoutById('us'), learned)).toEqual({ code: 'KeyQ', layer: 'plain' });
  });
});

describe('guessing the keyboard', () => {
  it('works out the computer', () => {
    expect(detectPlatform('macOS')).toBe('mac');
    expect(detectPlatform('MacIntel')).toBe('mac');
    expect(detectPlatform('iPad')).toBe('mac');
    expect(detectPlatform('Win32')).toBe('windows');
    expect(detectPlatform('Windows')).toBe('windows');
    expect(detectPlatform('Linux x86_64')).toBe('linux');
    expect(detectPlatform('Chrome OS')).toBe('linux');
  });

  it('guesses from the language first', () => {
    expect(guessShape('en-US')).toBe('ansi');
    expect(guessShape('en-GB')).toBe('iso');
    expect(guessShape('de-DE')).toBe('iso');
    expect(guessLayout('en-GB', 'windows')).toBe('uk');
    expect(guessLayout('en-GB', 'mac')).toBe('uk-mac');
    expect(guessLayout('fr-FR', 'windows')).toBe('fr');
    expect(guessLayout('fr-CA', 'windows')).toBe('us');
    expect(guessLayout('de', 'linux')).toBe('de');
    expect(guessLayout('ja-JP', 'mac')).toBe('us');
  });

  it("recognises every layout from the browser's keyboard map, whatever the first guess", () => {
    for (const layout of LAYOUTS) {
      for (const guess of LAYOUTS) {
        // UK Mac and US differ only on the ISO-only key, so drop it and check the guess survives.
        expect(bestLayout(plainMap(layout), guess.id), `${layout.id} guessing ${guess.id}`).toBe(layout.id);
      }
    }
  });

  it('spots Dvorak, Colemak, AZERTY and QWERTZ from a few typed words', () => {
    for (const id of ['dvorak', 'colemak', 'fr', 'de']) {
      expect(bestLayout(typeOn(layoutById(id), 'the lazy cat'), 'us')).toBe(id);
    }
  });

  it('keeps the first guess when typing tells us nothing new', () => {
    expect(bestLayout(typeOn(layoutById('uk'), 'hello'), 'uk')).toBe('uk');
    expect(bestLayout({}, 'de')).toBe('de');
  });

  it("learns nothing from Caps Lock letters, shortcuts or keys that aren't characters", () => {
    const learned: Learned = {};
    const base = { shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, capsLock: false, altGraph: false };
    expect(learn(learned, { ...base, code: 'KeyA', key: 'A', capsLock: true })).toBe(false);
    expect(learn(learned, { ...base, code: 'KeyC', key: 'c', metaKey: true })).toBe(false);
    expect(learn(learned, { ...base, code: 'KeyC', key: 'c', ctrlKey: true })).toBe(false);
    expect(learn(learned, { ...base, code: 'ArrowLeft', key: 'ArrowLeft' })).toBe(false);
    expect(learn(learned, { ...base, code: 'BracketLeft', key: 'Dead' })).toBe(false);
    expect(learned).toEqual({});
    expect(learn(learned, { ...base, code: 'Digit1', key: '1', capsLock: true })).toBe(true);
    expect(learn(learned, { ...base, code: 'KeyQ', key: '@', ctrlKey: true, altKey: true })).toBe(true); // AltGr on Windows
    expect(learned).toEqual({ Digit1: { plain: '1' }, KeyQ: { alt: '@' } });
  });
});

describe('the physical keyboard', () => {
  it('has rows that all add up to the same width', () => {
    for (const shape of ['ansi', 'iso'] as const) {
      for (const platform of ['mac', 'windows', 'linux'] as const) {
        for (const row of physicalRows(shape, platform, LAYOUTS[0])) {
          expect(row.reduce((sum, k) => sum + k.width, 0), `${shape} ${platform}`).toBeCloseTo(15);
        }
      }
    }
  });

  it('has every character key once, and the extra ISO key only on ISO', () => {
    for (const platform of ['mac', 'windows', 'linux'] as const) {
      const codes = (shape: 'ansi' | 'iso') => physicalRows(shape, platform, LAYOUTS[0]).flat().map((k) => k.code).filter((c) => CHAR_CODES.flat().includes(c));
      expect(codes('iso').sort()).toEqual(CHAR_CODES.flat().sort());
      expect(codes('ansi').sort()).toEqual(CHAR_CODES.flat().filter((c) => c !== 'IntlBackslash').sort());
    }
  });

  it('puts the § key top left on Mac ISO keyboards', () => {
    expect(physicalRows('iso', 'mac', LAYOUTS[0])[0][0].code).toBe('IntlBackslash');
    expect(physicalRows('iso', 'windows', LAYOUTS[0])[0][0].code).toBe('Backquote');
  });

  it('gives every key a finger', () => {
    for (const key of physicalRows('iso', 'windows', LAYOUTS[0]).flat()) {
      if (!['ContextMenu'].includes(key.code)) expect(finger(key.code), key.code).toBeDefined();
    }
  });

  it('uses the other hand for Shift, and right Alt for AltGr', () => {
    expect(chord({ code: 'KeyA', layer: 'shift' }, 'windows')).toEqual({ modifier: 'ShiftRight', code: 'KeyA' });
    expect(chord({ code: 'KeyL', layer: 'shift' }, 'mac')).toEqual({ modifier: 'ShiftLeft', code: 'KeyL' });
    expect(chord({ code: 'Digit3', layer: 'alt' }, 'mac')).toEqual({ modifier: 'AltRight', code: 'Digit3' });
    expect(chord({ code: 'Digit0', layer: 'alt' }, 'mac')).toEqual({ modifier: 'AltLeft', code: 'Digit0' });
    expect(chord({ code: 'Digit0', layer: 'alt' }, 'windows')).toEqual({ modifier: 'AltRight', code: 'Digit0' });
    expect(chord({ code: 'KeyA', layer: 'plain' }, 'linux')).toEqual({ code: 'KeyA' });
  });
});
