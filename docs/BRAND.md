# Brand guide

**The idea: specimen and stamp.** A lab looks at the plant through a microscope. An inspector stamps the paperwork. COA Crosscheck does both, so those two objects carry all the personality, and everything else stays quiet enough to read.

## Voice

Plain, exact, a little dry. The trichomes are allowed to be funny; the words are not trying to be.

| Do | Don't |
|---|---|
| "THC per package is 1,158 mg, over the 1 g limit" | "Uh-oh, too much THC!" |
| "Check the linked rule before you act on a finding" | "Guaranteed compliant" |
| Say what's unclear and send it to a person ("Review") | Guess, or hide the doubt |
| Sentence case, one idea per sentence | ALL CAPS labels, jargon without a tooltip |

**One-line description:** Check a cannabis lab certificate against the rules of the state where it will be sold. Every finding links to the rule behind it.

## Color

All values live in `src/styles.css`, on `:root`, with a dark set beside them. Use the token, never a new hex value.

| Role | Token | Light | Use |
|---|---|---|---|
| Fir | `--band` | `#123a2e` | The header |
| Resin | `--band-hi` | `#f2b04e` | Accents on fir only: the limits and the picker |
| Leaf | `--accent` | `#1b6049` | Links, buttons, focus |
| Bench | `--paper` | `#e3e9e2` | Page background |
| Sheet | `--sheet` | `#f7f9f5` | Panels |
| Ink | `--ink` | `#10221b` | Text |

**Red, amber, and green belong to verdicts** (`--fail`, `--warn`, `--pass`), always with the word beside them. The `--cat-*` hues only name kinds of test. Don't color anything just for variety.

## Type

- **Besley**, a Clarendon like the ones on old specimen labels and rubber stamps: titles, verdicts, big numbers.
- **IBM Plex Sans**: everything people read.
- **IBM Plex Mono**: the COA text and code, nothing else.

## The micrograph

Three trichomes (clear, milky, amber) seen through an eyepiece. They look like real glands: glass, a stalk with cell walls, depth of field.

- **They are deadpan.** Two small dark eyes with lowered lids. No whites of the eyes, mouths, cheeks, tears, or sparkles.
- **The lids and the light do the acting.** Clear: a small smile with the eyes, green ring. Review: a squint, amber ring. Hold: downcast, red ring, and the lamp dims.
- One hat per state, on the tall one. Muted, natural colors.
- Decorative only: hidden from screen readers, and still for people who prefer reduced motion.

## The stamp

The verdict is the loudest thing on the page: a double-ruled box, tilted 4 degrees, in the verdict's color. Use it for verdicts only.

## Layout

One sheet per job, no boxes inside boxes. Separate things with space first, then a thin rule. The citation gets its own line under every finding, because it's the promise the tool makes.
