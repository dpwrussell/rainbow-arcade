# Super Typer

Learn to type! Something to type appears at the top in black. As you press each key, your typing fills in the box underneath in your chosen colour (or a rainbow). Only the right key moves you on. A wrong one flashes up crossed out. Finish it for confetti and stars, then press Enter to play again.

- **Levels:** home row words, little words, big words, little phrases, sentences with capitals and full stops, numbers, and symbols that need Shift.
- **💡 Hints:** shows a keyboard with every key coloured by the finger that presses it, lights up the key to press next (and Shift or Option/AltGr if it needs one, on the other hand), and says it in words: "Hold Shift with your right little finger, then press T with your left pointer finger." It pops up by itself after 3 wrong presses in a row.
- **Your keyboard:** the hint keyboard tries to match the real one:
  - **Computer** (Mac, Windows, Linux) from the browser. This changes the key names (return/Enter, option/Alt/AltGr, command/⊞).
  - **Layout** (US, UK, UK Mac, Dvorak, Colemak, German QWERTZ, French AZERTY) is guessed from the browser's language, then from the browser's own keyboard map (Chrome and Edge only). After that it's checked against every key press: each press says "the key in this place typed this", so after a few words it knows. Anything it has seen a key type is shown on that key, even on layouts not in the list.
  - **Shape**, ANSI (wide Enter) or ISO (tall Enter and an extra key by the left Shift), is guessed from the language, and set to ISO as soon as that extra key is pressed. Browsers can't see the shape directly.
  - If a guess is wrong, pick from the menus under the hint keyboard. Choices are kept in the URL.
- **Phones and tablets:** typing goes through a hidden text box, so on-screen keyboards work too, and curly quotes count as straight ones.

## Running it

```sh
npm install      # run once, from the top-level folder
npm run dev      # play at http://localhost:5173
npm test         # tests for the rules and the keyboard layouts
```

## Design ideas (all in `src/config.ts`)

- **Levels and words:** `levels`. A test checks that every word can be typed on every layout.
- **Colours:** `inks`, `rainbow`, and `fingers` for the hint keyboard
- **When the hint pops up by itself:** `autoHintAfter`
- **Messages:** `messages`, `fingerNames`

## How it works

| File | What it does |
|---|---|
| `src/game.ts` | The rules: what's typed, mistakes, stars. Tested in `tests/game.test.ts`. |
| `src/layouts.ts` | Each layout's characters, the physical key shapes, fingers, and guessing the keyboard. Tested in `tests/layouts.test.ts`. |
| `src/keyboard.ts` | Draws the hint keyboard and writes the "which finger" sentence. |
| `src/main.ts` | The menu, typing, learning the layout from key presses, and confetti. |
