import confetti from 'canvas-confetti';
import { lockdown } from '../../shared/lockdown';
import './style.css';
import { config } from './config';
import { expected, isDone, newRound, pick, press, stars, type Round } from './game';
import { describe, renderKeyboard, renderLegend, type KeyboardView } from './keyboard';
import {
  bestLayout, detectPlatform, guessLayout, guessShape, keyFor, layoutById, learn, LAYOUTS,
  type Learned, type Platform, type Shape,
} from './layouts';

// Nothing is saved: choices live in the URL (#level=2&ink=red&layout=dvorak)
// so a shared or bookmarked link keeps them.

lockdown();

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const catcher = $<HTMLInputElement>('catcher');

let level = 0;
let ink = config.defaultInk;
let round: Round = newRound('');
let hintOn = false;

// --- Which keyboard? ---------------------------------------------------------
// We start with a guess from the browser, then learn from every key press (and,
// in Chrome and Edge, from the browser's own keyboard map). Anything the player
// picks from the menus wins over guessing.

const nav = navigator as Navigator & {
  userAgentData?: { platform?: string };
  keyboard?: { getLayoutMap?: () => Promise<Map<string, string>> };
};
const language = navigator.language || 'en-US';
const guessed = {
  platform: detectPlatform(nav.userAgentData?.platform || navigator.platform || navigator.userAgent),
  shape: guessShape(language),
  layout: '',
};
guessed.layout = guessLayout(language, guessed.platform);
const chosen: { platform?: Platform; shape?: Shape; layout?: string } = {};
const learned: Learned = {};
let sawIsoKey = false;

function keyboardView(): KeyboardView {
  const platform = chosen.platform ?? guessed.platform;
  return {
    platform,
    shape: chosen.shape ?? (sawIsoKey ? 'iso' : guessed.shape),
    layout: layoutById(chosen.layout ?? bestLayout(learned, guessed.layout)),
    learned,
  };
}

nav.keyboard
  ?.getLayoutMap?.()
  .then((map) => {
    map.forEach((key, code) => (learned[code] = { ...learned[code], plain: key }));
    update();
  })
  .catch(() => {}); // not allowed here (some browsers, or inside a frame): just keep guessing

// --- Remembering choices in the URL -----------------------------------------

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const n = Number(p.get('level'));
  if (Number.isInteger(n) && n >= 1 && n <= config.levels.length) level = n - 1;
  const i = p.get('ink');
  if (i && config.inks.some((x) => x.name.toLowerCase() === i)) ink = config.inks.find((x) => x.name.toLowerCase() === i)!.color;
  const l = p.get('layout');
  if (l && LAYOUTS.some((x) => x.id === l)) chosen.layout = l;
  const s = p.get('shape');
  if (s === 'ansi' || s === 'iso') chosen.shape = s;
  const pf = p.get('computer');
  if (pf === 'mac' || pf === 'windows' || pf === 'linux') chosen.platform = pf;
}

function writeHash() {
  const p = new URLSearchParams({ level: String(level + 1), ink: config.inks.find((x) => x.color === ink)!.name.toLowerCase() });
  if (chosen.layout) p.set('layout', chosen.layout);
  if (chosen.shape) p.set('shape', chosen.shape);
  if (chosen.platform) p.set('computer', chosen.platform);
  history.replaceState(null, '', `#${p}`);
}

// --- Menu -------------------------------------------------------------------

function renderMenu() {
  $('inks').replaceChildren(
    ...config.inks.map((x) => {
      const b = document.createElement('button');
      b.title = x.name;
      b.setAttribute('aria-label', x.name);
      b.style.background = x.color === 'rainbow' ? `conic-gradient(${config.rainbow.join(', ')}, ${config.rainbow[0]})` : x.color;
      b.classList.toggle('selected', x.color === ink);
      b.addEventListener('click', () => {
        ink = x.color;
        writeHash();
        renderMenu();
      });
      return b;
    }),
  );
  $('levels').replaceChildren(
    ...config.levels.map((l, i) => {
      const b = document.createElement('button');
      b.classList.toggle('selected', i === level);
      for (const [cls, text] of [['icon', l.icon], ['name', l.name], ['about', l.about]]) {
        const s = document.createElement('span');
        s.className = cls;
        s.textContent = text;
        b.append(s);
      }
      b.addEventListener('click', () => {
        level = i;
        writeHash();
        start();
      });
      return b;
    }),
  );
}

function showMenu() {
  $('play').hidden = true;
  $('menu').hidden = false;
  renderMenu();
  ($('levels').children[level] as HTMLElement | undefined)?.focus();
}

// --- Playing ----------------------------------------------------------------

function start() {
  const l = config.levels[level];
  round = newRound(pick(l.items, round.target));
  $('menu').hidden = true;
  $('play').hidden = false;
  $('level-name').textContent = `${l.icon} ${l.name}`;
  $('done').hidden = true;
  catcher.value = '';
  catcher.focus();
  update();
}

function inkFor(i: number) {
  return ink === 'rainbow' ? config.rainbow[i % config.rainbow.length] : ink;
}

function renderLines() {
  const want = $('want');
  const got = $('got');
  want.replaceChildren();
  got.replaceChildren();
  let letters = 0;
  [...round.target].forEach((ch, i) => {
    const w = document.createElement('span');
    w.textContent = ch;
    if (i < round.typed) w.className = 'done';
    if (i === round.typed) w.className = 'now';
    want.append(w);

    const g = document.createElement('span');
    g.textContent = ch;
    if (i < round.typed) g.style.color = inkFor(letters);
    if (i === round.typed) g.className = 'cursor';
    if (ch !== ' ') letters++;
    got.append(g);
  });
}

function renderHint() {
  $('hint').hidden = !hintOn || isDone(round);
  $('hint-button').setAttribute('aria-pressed', String(hintOn));
  if ($('hint').hidden) return;
  const view = keyboardView();
  const ch = expected(round);
  const key = ch === undefined ? null : keyFor(ch, view.layout, learned);
  $('how').textContent = ch === undefined ? '' : key ? describe(view, key, ch) : config.messages.noKey;
  renderKeyboard($('keyboard'), view, key);

  const fill = (id: string, options: [string, string][], value: string, auto: string) => {
    const select = $<HTMLSelectElement>(id);
    select.replaceChildren(
      ...[['', `Guess: ${auto}`] as [string, string], ...options].map(([v, label]) => new Option(label, v)),
    );
    select.value = value;
  };
  const autoLayout = layoutById(bestLayout(learned, guessed.layout)).name;
  fill('kb-layout', LAYOUTS.map((l) => [l.id, l.name]), chosen.layout ?? '', autoLayout);
  fill('kb-shape', [['ansi', 'ANSI (wide Enter)'], ['iso', 'ISO (tall Enter)']], chosen.shape ?? '', (sawIsoKey ? 'iso' : guessed.shape).toUpperCase());
  fill('kb-platform', [['mac', 'Mac'], ['windows', 'Windows'], ['linux', 'Linux / other']], chosen.platform ?? '', { mac: 'Mac', windows: 'Windows', linux: 'Linux / other' }[guessed.platform]);
}

function update() {
  if ($('play').hidden) return;
  renderLines();
  renderHint();
}

function flashWrong(ch: string) {
  const cursor = $('got').querySelector<HTMLElement>('.cursor');
  if (!cursor) return;
  cursor.dataset.wrong = ch === ' ' ? '␣' : ch;
  setTimeout(() => cursor.isConnected && delete cursor.dataset.wrong, 500);
}

function finish() {
  const messages = config.messages.done;
  $('done-message').textContent = messages[Math.floor(Math.random() * messages.length)];
  $('stars').textContent = { 3: config.messages.perfect, 2: config.messages.fewMistakes, 1: config.messages.mistakes }[stars(round)];
  $('done').hidden = false;
  confetti({ particleCount: 160, spread: 100, origin: { y: 0.5 }, colors: config.rainbow });
  if (round.mistakes === 0) setTimeout(() => confetti({ particleCount: 100, spread: 140, origin: { y: 0.3 } }), 300);
}

function typed(text: string) {
  for (const ch of text) {
    const result = press(round, ch);
    if (result === 'wrong') {
      renderLines();
      flashWrong(ch);
      if (config.autoHintAfter && round.wrongInARow >= config.autoHintAfter && !hintOn) {
        hintOn = true;
        renderHint();
      }
    } else if (result === 'right' || result === 'done') {
      update();
      if (result === 'done') finish();
    }
  }
}

// Typing arrives through a hidden text box rather than key presses, so on-screen
// keyboards, accents and keys that need two presses (like ^ then space) all work.
const takeTyping = () => {
  const text = catcher.value;
  catcher.value = '';
  if (text) typed(text);
};
catcher.addEventListener('input', (e) => !(e as InputEvent).isComposing && takeTyping());
catcher.addEventListener('compositionend', takeTyping);

// Key presses teach us the keyboard layout, and handle Enter and Escape.
window.addEventListener('keydown', (e) => {
  if (e.code === 'IntlBackslash') sawIsoKey = true;
  const capsLock = e.getModifierState?.('CapsLock') ?? false;
  const changed = learn(learned, {
    code: e.code, key: e.key, shiftKey: e.shiftKey, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey,
    capsLock, altGraph: e.getModifierState?.('AltGraph') ?? false,
  });
  if ($('play').hidden) return;
  $('caps').hidden = !capsLock;
  if (e.key === 'Escape') return showMenu();
  if (isDone(round)) {
    if (e.key === 'Enter') {
      e.preventDefault();
      start();
    }
    return;
  }
  // Keep typing going into the hidden box, unless a menu is being used.
  const active = document.activeElement;
  if (active !== catcher && !(active instanceof HTMLSelectElement) && !e.ctrlKey && !e.metaKey) catcher.focus();
  if (changed && hintOn) requestAnimationFrame(renderHint); // after the key is typed, so the hint moves on too
});

// Tapping the words brings the on-screen keyboard back on phones and tablets.
$('lines').addEventListener('pointerup', () => catcher.focus());

$('hint-button').addEventListener('click', () => {
  hintOn = !hintOn;
  renderHint();
  catcher.focus();
});
for (const [id, key] of [['kb-layout', 'layout'], ['kb-shape', 'shape'], ['kb-platform', 'platform']] as const) {
  $<HTMLSelectElement>(id).addEventListener('change', (e) => {
    const v = (e.target as HTMLSelectElement).value;
    if (v) (chosen as Record<string, string>)[key] = v;
    else delete chosen[key];
    writeHash();
    renderHint();
    catcher.focus();
  });
}
$('again').addEventListener('click', start);
$('back').addEventListener('click', showMenu);
$('levels-button').addEventListener('click', showMenu);

document.title = config.title;
$('title').textContent = config.title;
$('intro').textContent = config.messages.start;
renderLegend($('legend'));
readHash();
showMenu();
