/**
 * R12 (FR-X-5), extended by R20 (FR-THEME-1..3, D-84): WCAG 2.1 contrast
 * ratios of the tokens in `src/ui/styles/tokens.css`, computed for **both**
 * themes over the same pair table. It prints every column;
 * `tokens.css` documents three of them (D-100) and
 * `tests/styles/tokens.test.ts` recomputes those in CI, so the documented
 * numbers cannot drift. Run: `npx tsx scripts/contrast.ts`.
 */
import { readFileSync } from 'node:fs';
import { HORIZON_STRENGTH } from '../src/data/stars/constants';

export const TOKENS_PATH = 'src/ui/styles/tokens.css';
export const TEXT_TOKENS = ['fg', 'fg-dim', 'accent', 'danger', 'ok', 'warn'] as const;
export const GROUND_TOKENS = ['bg', 'bg-raised'] as const;

/**
 * FR-DOME-2 / FR-THEME-3 (R20): one token per chart meaning, with a value in
 * every theme. These are marks — non-text, so WCAG 1.4.11's 3 : 1 on the page
 * ground is the bar, and `scripts`/tests hold them to it. `chart-ground` and
 * `chart-sky` are the dome's base surfaces (D-92), not marks: their job is to
 * sit *barely* above the page ground, so they are listed apart.
 */
/**
 * FR-NAME-3, FR-WIDE-8 (R184, D-1104): the five planets' discs on the globe and
 * the window, and the cloud band's three shades — marks, at 3 : 1 on the page
 * ground like the rest, and none of them the dome's (its palette skips them).
 */
export const CHART_DESK_TOKENS = ['chart-planet-mercury', 'chart-planet-venus', 'chart-planet-mars', 'chart-planet-jupiter', 'chart-planet-saturn', 'chart-cloud-1', 'chart-cloud-2', 'chart-cloud-3'] as const;

export const CHART_MARK_TOKENS = [
  'chart-pass',
  'chart-pass-flown',
  'chart-pass-dim',
  'chart-peak',
  'chart-shadow',
  'chart-now',
  'chart-horizon',
  'chart-rings',
  'chart-compass',
  'chart-sun',
  'chart-moon',
  // FR-DS-8 (R103): the four reserved for the stars, drawn by the window's star field since R114.
  'chart-star',
  'chart-star-dim',
  'chart-figure',
  'chart-planet',
  // FR-DS-8 as amended (R114, D-753): the faintest rung of the stars' ladder, a mark below `--chart-star-dim`.
  'chart-star-faint',
  // FR-LIVE-2 (R32): the live page's six per-satellite arc colours.
  'chart-series-1',
  'chart-series-2',
  'chart-series-3',
  'chart-series-4',
  'chart-series-5',
  'chart-series-6',
  // FR-NAME-3, FR-WIDE-8 (R184, D-1104): the desk's planet discs and cloud band.
  ...CHART_DESK_TOKENS,
] as const;
export const CHART_SURFACE_TOKENS = ['chart-ground', 'chart-sky'] as const;
/**
 * FR-DS-8 as amended (R114, D-753): chart tokens that colour *text* — the
 * figure names of FR-STAR-6 — so WCAG's 4.5 : 1 for text is their bar, on the
 * page ground, in both themes. Listed apart from the marks for that reason.
 */
export const CHART_TEXT_TOKENS = ['chart-figure-name'] as const;
/**
 * FR-DS-8 (R103, R114): the stars' marks among `CHART_MARK_TOKENS` — reserved
 * by R103 and drawn by the sky window's star field since R114 (FR-STAR-6 as
 * amended). They are held to their ratios here and are not the dome's: the
 * dome palette names every other chart mark and none of these.
 */
export const CHART_RESERVED_TOKENS = ['chart-star', 'chart-star-dim', 'chart-star-faint', 'chart-figure', 'chart-planet'] as const;
/**
 * FR-DS-8 as amended v2.10 (R155; FR-LOOK-1, FR-LOOK-2, FR-LOOK-3): the window's
 * sky surfaces — the one sky (FR-DARK-1) and the horizon band's glow — and
 * the Milky Way's haze. Surfaces, not marks: the sky sits
 * barely under the page ground (FR-LOOK-1: `chart-sky-deep` ≤ 1.1 : 1 on
 * `--bg`) and the rest are drawn at a fraction of their alpha. Listed apart
 * from the dome's two surfaces, which the dome's palette test ties to its
 * meanings.
 */
export const CHART_SKY_TOKENS = ['chart-sky-deep', 'chart-horizon-glow', 'chart-haze'] as const;
/**
 * FR-DS-8 as amended v2.10 (R155; FR-LOOK-5): the three star tones beside
 * `--chart-star`'s white, from the B−V index. Marks on the sky surface: each
 * is held ≥ 3 : 1 on `--chart-sky-deep` and on the band's lightest value,
 * `--chart-horizon-glow` at `HORIZON_STRENGTH` × 0.5 over it (`bandLightest`),
 * in both themes, and the four together are measured there rather than on
 * `--bg`, which no star stands on any more.
 */
export const CHART_STAR_TONE_TOKENS = ['chart-star-blue', 'chart-star-yellow', 'chart-star-orange'] as const;
/** FR-LOOK-1: the band's alpha at the horizon, `HORIZON_STRENGTH` × 0.5 (`data/stars/constants.ts`), the lightest value the band reaches. */
export const BAND_ALPHA_AT_HORIZON = HORIZON_STRENGTH * 0.5;

/** The themes `tokens.css` defines, and the selector each is written under (D-84). */
export const THEMES = ['dark', 'night'] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_SELECTORS: Record<Theme, string> = { dark: ':root', night: '[data-theme="night"]' };

/**
 * The colour declarations of one theme's block. The file is hand-written and
 * flat — one selector at the start of a line, one `{ … }`, no nesting — so a
 * line-anchored match on the selector and a read to the next `}` is enough.
 * The anchor matters: `:root` is also *named* in the file's header comment,
 * and an unanchored search would find the prose first and then read the
 * wrong block.
 */
export function readTokens(css: string, theme: Theme = 'dark'): Map<string, string> {
  const selector = THEME_SELECTORS[theme];
  const opener = new RegExp(`^${selector.replace(/[[\]]/g, '\\$&')}\\s*\\{`, 'm').exec(css);
  if (!opener) throw new Error(`no ${selector} block in ${TOKENS_PATH}`);
  const close = css.indexOf('}', opener.index);
  if (close < 0) throw new Error(`unterminated ${selector} block in ${TOKENS_PATH}`);
  const block = css.slice(opener.index, close);
  const tokens = new Map<string, string>();
  for (const [, name, value] of block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})\s*;/gi)) if (name && value) tokens.set(name, value.toLowerCase());
  return tokens;
}

/**
 * FR-DS-1, D-700 (R103): the sheet's sections, in file order. `:root` is cut
 * under six `/* == name == *\/` markers — `grid`, `space`, `type`, `edges`,
 * `layers`, `colour` — and the night block is the seventh, `night`. Each
 * section is every `--name: value;` under its marker, whatever the value (a
 * colour, a `calc()`, an integer), so the guide and the style tests read the
 * sheet through one parser and not by regexes of their own.
 */
export const SECTIONS = ['grid', 'space', 'type', 'edges', 'layers', 'colour', 'night'] as const;
export type Section = (typeof SECTIONS)[number];

export interface SheetSection {
  name: Section;
  tokens: Map<string, string>;
}

/** The `--name: value;` declarations of `block`, in order; a trailing comment on the line is not the value. */
function declarations(block: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const [, name, value] of block.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) if (name && value) tokens.set(name, value.trim());
  return tokens;
}

export function readSections(css: string): SheetSection[] {
  const root = /^:root\s*\{([\s\S]*?)^\}/m.exec(css);
  if (!root?.[1]) throw new Error(`no :root block in ${TOKENS_PATH}`);
  const night = /^\[data-theme="night"\]\s*\{([\s\S]*?)^\}/m.exec(css);
  if (!night?.[1]) throw new Error(`no night block in ${TOKENS_PATH}`);
  const parts = root[1].split(/\/\*\s*==\s*([a-z]+)\s*==\s*\*\//);
  // `split` with a capture group: [before the first marker, name, body, name, body, …].
  if ((parts[0] ?? '').trim() !== '') throw new Error(`${TOKENS_PATH}: a declaration before the first section marker: ${(parts[0] ?? '').trim().split('\n')[0] ?? ''}`);
  const sections: SheetSection[] = [];
  for (let i = 1; i + 1 < parts.length; i += 2) {
    const name = parts[i];
    if (!SECTIONS.includes(name as Section)) throw new Error(`${TOKENS_PATH}: unknown section marker == ${name ?? ''} ==`);
    sections.push({ name: name as Section, tokens: declarations(parts[i + 1] ?? '') });
  }
  sections.push({ name: 'night', tokens: declarations(night[1]) });
  const names = sections.map((section) => section.name);
  if (names.join(' ') !== SECTIONS.join(' ')) throw new Error(`${TOKENS_PATH}: sections are ${names.join(', ')}; expected ${SECTIONS.join(', ')}`);
  return sections;
}

/** `fg` composited over `bg` at `alpha`, as a `#rrggbb`: the lightest value a band or a haze reaches. */
export function composite(fg: string, bg: string, alpha: number): string {
  const part = (hex: string, i: number): number => Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `#${[0, 1, 2].map((i) => Math.round(part(fg, i) * alpha + part(bg, i) * (1 - alpha)).toString(16).padStart(2, '0')).join('')}`;
}

/** FR-LOOK-1: the lightest sky a star stands on — the horizon glow at the band's alpha over the deep sky. */
export function bandLightest(tokens: Map<string, string>): string {
  const glow = tokens.get('chart-horizon-glow');
  const deep = tokens.get('chart-sky-deep');
  if (!glow || !deep) throw new Error(`no --chart-horizon-glow or --chart-sky-deep in ${TOKENS_PATH}`);
  return composite(glow, deep, BAND_ALPHA_AT_HORIZON);
}

/**
 * FR-DS-10 (D-1225): the pairs the control tokens make — the words of what is
 * on, at text's 4.5 : 1, and a control's edge at WCAG 1.4.11's 3 : 1. R228 (FR-CTRL-17 as amended,
 * D-1330): a disabled control's dashed edge is `--fg-dim`, held at the same 3 : 1 on the ground in both themes.
 */
export const CONTROL_PAIRS = [
  { fg: 'on-ink', bg: 'on-ground', min: 4.5 },
  { fg: 'control-edge', bg: 'bg', min: 3 },
  { fg: 'fg-dim', bg: 'bg', min: 3 },
] as const;

/** The colour a token ends at in one theme: an alias is followed through the sheet, a border to the colour it names last. */
export function resolveColour(css: string, theme: Theme, name: string): string {
  const colours = readTokens(css, theme);
  const aliases = new Map(readSections(css).flatMap((section) => (section.name === 'night' ? [] : [...section.tokens])));
  let at = name;
  for (let step = 0; step < aliases.size; step += 1) {
    const colour = colours.get(at);
    if (colour) return colour;
    const next = [...(aliases.get(at) ?? '').matchAll(/var\(--([a-z0-9-]+)\)/g)].at(-1)?.[1];
    if (!next) break;
    at = next;
  }
  throw new Error(`--${name} ends at no colour in the ${theme} theme of ${TOKENS_PATH}`);
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.1 relative luminance of a `#rrggbb` colour. */
export function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG 2.1 contrast ratio, ≥ 1. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** HSL hue in degrees; 0 for a grey, where hue is undefined. */
export function hue(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
}

/**
 * FR-THEME-3: "no element keeps a non-red hue in night mode". A colour is red
 * when its channels descend (`r ≥ g ≥ b`, so nothing green or blue can lead)
 * and its hue is within `MAX_RED_HUE` of red — the descending order alone
 * allows anything up to yellow at 60°, which a red-adaptation palette must
 * not reach. A neutral grey (`max === min`) has no hue and passes: pure black
 * and pure white are not a colour cast.
 */
export const MAX_RED_HUE = 30;

export function isRedHue(hex: string): boolean {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255] as [number, number, number];
  if (r < g || g < b) return false;
  return r === b || hue(hex) <= MAX_RED_HUE;
}

if (process.argv[1]?.endsWith('contrast.ts')) {
  const css = readFileSync(TOKENS_PATH, 'utf8');
  const byTheme = new Map<Theme, Map<string, string>>(THEMES.map((theme) => [theme, readTokens(css, theme)] as const));
  const get = (theme: Theme, name: string): string => {
    const value = byTheme.get(theme)?.get(name);
    if (!value) throw new Error(`no --${name} in the ${theme} block of ${TOKENS_PATH}`);
    return value;
  };
  /** One row: the token, then its ratio on each ground in each theme, in the header comment's column order. */
  const row = (name: string, cell: (theme: Theme, ground: string) => string, grounds: readonly string[] = GROUND_TOKENS): string =>
    `--${name.padEnd(16)} ${THEMES.flatMap((theme) => grounds.map((ground) => cell(theme, ground).padEnd(24))).join('')}`;
  const ratio = (fg: string) => (theme: Theme, ground: string) => `${contrastRatio(get(theme, fg), get(theme, ground)).toFixed(2)} : 1`;

  console.log(`token${' '.repeat(14)}${THEMES.flatMap((theme) => GROUND_TOKENS.map((g) => `${theme} on --${g} (${get(theme, g)})`.padEnd(24))).join('')}`);
  for (const text of TEXT_TOKENS) console.log(row(text, ratio(text)));
  console.log(`--bg on --accent   ${THEMES.map((theme) => `${theme} ${contrastRatio(get(theme, 'bg'), get(theme, 'accent')).toFixed(2)} : 1`).join(', ')}`);
  console.log(row('edge (non-text)', ratio('edge')));
  console.log(row('rule (decor.)', ratio('rule')));

  for (const { fg, bg, min } of CONTROL_PAIRS) {
    console.log(`--${fg} on --${bg} (${String(min)} : 1)  ${THEMES.map((theme) => `${theme} ${contrastRatio(resolveColour(css, theme, fg), resolveColour(css, theme, bg)).toFixed(2)} : 1`).join(', ')}`);
  }

  console.log('\nFR-DOME-2 marks, on each theme’s --bg (3 : 1 is the bar); the two base surfaces are meant to sit near 1.');
  for (const chart of [...CHART_MARK_TOKENS, ...CHART_SURFACE_TOKENS]) {
    console.log(row(chart, (theme) => `${get(theme, chart)}  ${contrastRatio(get(theme, chart), get(theme, 'bg')).toFixed(2)} : 1`, ['bg']));
  }
  console.log('\nFR-DS-8 as amended: chart text, on each theme’s --bg (4.5 : 1 is the bar).');
  for (const chart of CHART_TEXT_TOKENS) {
    console.log(row(chart, (theme) => `${get(theme, chart)}  ${contrastRatio(get(theme, chart), get(theme, 'bg')).toFixed(2)} : 1`, ['bg']));
  }

  console.log('\nFR-LOOK-1, FR-LOOK-5 (v2.10): the sky surfaces on each theme’s --bg, and the four star tones on --chart-sky-deep and on the band’s lightest value (3 : 1 is the bar).');
  for (const sky of CHART_SKY_TOKENS) console.log(row(sky, (theme) => `${get(theme, sky)}  ${contrastRatio(get(theme, sky), get(theme, 'bg')).toFixed(2)} : 1`, ['bg']));
  for (const tone of ['chart-star', ...CHART_STAR_TONE_TOKENS]) {
    console.log(row(tone, (theme) => `${get(theme, tone)}  ${contrastRatio(get(theme, tone), get(theme, 'chart-sky-deep')).toFixed(2)} / ${contrastRatio(get(theme, tone), bandLightest(byTheme.get(theme) ?? new Map())).toFixed(2)} : 1`, ['bg']));
  }

  const offHue = [...(byTheme.get('night') ?? [])].filter(([, value]) => !isRedHue(value));
  console.log(offHue.length === 0 ? '\nEvery night value is a red hue (FR-THEME-3).' : `\nNOT RED: ${offHue.map(([name, value]) => `--${name} ${value} (hue ${hue(value).toFixed(0)}°)`).join(', ')}`);
}
