/**
 * R23 (FR-DESK-1, D-71), R50 (F-6, F-10, D-252/D-253). A media query cannot
 * read `var(--cell)`, so the stylesheets carry pixel literals and this test is
 * what keeps them equal to the cell counts the requirements state: it holds
 * every `min-width` in `src/ui` to the one threshold in
 * `lib/layout.ts` (R212 retired the home's three panes), and holds it to the rule it is derived by.
 *
 * R50 (F-10) is why the derivation is no longer `cells × 0.6 em × 16 px`.
 * `1ch` is one advance of whichever family of `--font-mono` the device has,
 * and they differ — 0.6 em for SF Mono, 0.602 for Menlo, 0.55 for Consolas —
 * so a single literal is a different number of cells on each. What the tests
 * below pin is the property that matters: on every font in the stack the
 * literal is at least the cells it stands for, so a layout never engages
 * before the cells it needs exist, and on the widest of them it is not more
 * than one cell over, so the threshold is not quietly somewhere else. The
 * table itself is held to the stack in `tokens.css`, since a family added
 * there without its advance would make all of this a guess again.
 *
 * FR-DESK-1's other half — "column and panel widths are in cells" — is the
 * last test of the first block: no length inside a wide-layout block may be
 * written in px.
 *
 * R103 (FR-DS-3, D-702) widens the join to every condition in the tree: the
 * second block lists every `@media` and `@container` condition as
 * `(feature, comparator, value)`, holds the listing to the committed
 * `breakpoints.json` (so a rewrite that changes no size changes no line of
 * it), holds every condition to range syntax, and holds every length in one
 * to an export of `lib/layout.ts` — the widths, the three heights and the
 * frame's cell count.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BASE_FONT_PX, CELL_ADVANCE_EM, CELL_ADVANCE_EM_MAX, COMPACT_MAX_CELLS, FOOTER_ONE_LINE_MIN_PX, FRAME_LEGEND_MIN_CELLS, HOME_MAX_CELLS, LANDSCAPE_PHONE_QUERY, SHELL_PADDING_CELLS, SHORT_MAX_HEIGHT_PX, SIDEWAYS_MAX_HEIGHT_PX, WIDE_CELLS, WIDE_MIN_PX, WIDE_QUERY, WIDE_SHORT_MAX_HEIGHT_PX } from '../../src/lib/layout';
import { BREAKPOINTS_PATH, conditionText, cssFiles, listing, queriesOf, UI_DIR, type Listing } from './mediaConditions';

const TOKENS_PATH = 'src/ui/styles/tokens.css';
const GLOBAL_PATH = 'src/ui/styles/global.css';
/** D-1023: the footer's top gap, which the shell's short window and two-line widths halve. */
const FOOTER_CSS_PATH = 'src/ui/components/common/Footer.module.css';
/** R166 (FR-CLEAN-12, D-1003): the shell's stylesheet, where the desk's cap is written for every route. */
const SHELL_PATH = 'src/ui/Shell.module.css';
const SHEET_PATH = 'src/ui/screens/PassDetail.module.css';
const FRAME_PATH = 'src/ui/components/guide/skychart/ChartFrame.module.css';
const HEADER_PATH = 'src/ui/components/common/Header.module.css';

/** `html { … font-size: 16px … }` — the base every `em` and `ch` is measured against. */
function baseFontPx(css: string): number {
  const block = /^html\s*\{([^}]*)\}/m.exec(css);
  expect(block, `${GLOBAL_PATH} should set the base font size on html`).not.toBeNull();
  const size = /font-size:\s*(\d+(?:\.\d+)?)px/.exec(block?.[1] ?? '');
  expect(size, `${GLOBAL_PATH}'s html block should give font-size in px`).not.toBeNull();
  return Number(size?.[1]);
}

/** The families named in `--font-mono`, without the two generics. */
function fontStack(css: string): string[] {
  const declaration = /--font-mono:\s*([^;]+);/.exec(css);
  expect(declaration, `${TOKENS_PATH} should declare --font-mono`).not.toBeNull();
  return (declaration?.[1] ?? '')
    .split(',')
    .map((family) => family.trim().replace(/^'|'$/g, ''))
    .filter((family) => family !== 'ui-monospace' && family !== 'monospace');
}

const tokens = readFileSync(TOKENS_PATH, 'utf8');
const global = readFileSync(GLOBAL_PATH, 'utf8');
const files = cssFiles(UI_DIR).map((path) => [path, readFileSync(path, 'utf8')] as const);

/** Every `@media` block whose query matches `query`, as its query and its body, braces matched. */
function mediaBlocks(css: string, query: RegExp): { query: string; body: string; from: number; to: number }[] {
  const blocks: { query: string; body: string; from: number; to: number }[] = [];
  for (const match of css.matchAll(/@media([^{]*)\{/g)) {
    if (!query.test(match[1] ?? '')) continue;
    let depth = 1;
    let i = match.index + match[0].length;
    const from = i;
    while (i < css.length && depth > 0) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}') depth -= 1;
      i += 1;
    }
    blocks.push({ query: (match[1] ?? '').trim(), body: css.slice(from, i - 1), from: match.index, to: i });
  }
  return blocks;
}

/** Every `@media (width >= …)` block's body, braces matched. */
function wideBlocks(css: string): string[] {
  return mediaBlocks(css, /width\s*>=/).map((block) => block.body);
}

/** The stylesheet with every `@media` block cut out: the rules that hold at every size. */
function outsideMedia(css: string): string {
  let out = '';
  let at = 0;
  for (const block of mediaBlocks(css, /./)) {
    out += css.slice(at, block.from);
    at = block.to;
  }
  return out + css.slice(at);
}

/** The selectors of the first rule in `css` carrying `declaration`, comments stripped. */
function selectorsOf(css: string, declaration: string): string {
  const rule = new RegExp(`([^{}]+)\\{[^{}]*${declaration.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).exec(css.replace(/\/\*[\s\S]*?\*\//g, ''));
  return rule?.[1]?.trim() ?? '';
}

/** What `cells` of that font are in px at the app's base size. */
function pxFor(cells: number, advanceEm: number): number {
  return cells * advanceEm * BASE_FONT_PX;
}

describe('the wide breakpoints (FR-DESK-1, FR-DESK-3, D-71, D-252)', () => {
  it('measures the cell from the font stack rather than assuming it (F-10)', () => {
    expect(baseFontPx(global)).toBe(BASE_FONT_PX);
    expect(tokens).toMatch(/--cell:\s*1ch;/);
    // A family in the stack with no advance recorded is what made the old
    // derivation wrong: 960 px was 100 cells on a Mac and 109 on Consolas.
    expect(fontStack(tokens).sort()).toEqual(Object.keys(CELL_ADVANCE_EM).sort());
  });

  it.each([
    ['the wide breakpoint', WIDE_CELLS, WIDE_MIN_PX],
  ])('%s is at least its cells on every font in the stack, and no more than one cell over on the widest', (_name, cells, px) => {
    for (const [family, advanceEm] of Object.entries(CELL_ADVANCE_EM)) {
      expect(px, `${family} reaches ${String(cells)} cells before the literal does`).toBeGreaterThanOrEqual(pxFor(cells, advanceEm));
    }
    expect(px).toBeLessThan(pxFor(cells + 1, CELL_ADVANCE_EM_MAX));
  });

  it('takes the shell padding of the split literal from the stylesheet, not from memory (D-253)', () => {
    const padding = /padding:\s*0\s*calc\((\d+)\s*\*\s*var\(--cell\)\)/.exec(global);
    expect(padding, `${GLOBAL_PATH} should give the shell's side padding in cells`).not.toBeNull();
    expect(Number(padding?.[1])).toBe(SHELL_PADDING_CELLS);
  });

  it('is written once: every `width >=` in src/ui is the threshold (R186 retired the split, R212 the three panes)', () => {
    const found = files.flatMap(([path, css]) => [...css.matchAll(/width\s*>=\s*(\d+(?:\.\d+)?)px/g)].map((m) => [path, Number(m[1])] as const));
    expect(found.length, 'no `width >=` media query in src/ui — the wide layout is not there').toBeGreaterThan(0);
    for (const [path, px] of found) expect(px, `${path} uses a different breakpoint`).toBe(WIDE_MIN_PX);
    const literals = found.map(([, px]) => px);
    expect(literals, 'nothing keys off the wide breakpoint').toContain(WIDE_MIN_PX);
  });

  /*
   * R93 (FR-HOME-4, D-546): the second literal is a cap, not a threshold — 160
   * cells as a `max-width` on the shell's rows, so it has no pixel twin and is
   * written in cells in the stylesheet itself, wider than the wide breakpoint. R166 (FR-CLEAN-12, D-1003): the
   * rule is the shell's, for every route — the shell's `main` and `#root`'s other rows, the wide live
   * page's grid among them.
   */
  it('caps every route at 160 cells beside 964, in cells: the shell\'s rows and the live page\'s grid (FR-HOME-4, FR-CLEAN-12)', () => {
    expect(HOME_MAX_CELLS).toBe(160);
    expect(WIDE_MIN_PX).toBe(964);
    expect(pxFor(HOME_MAX_CELLS, CELL_ADVANCE_EM_MAX)).toBeGreaterThan(WIDE_MIN_PX);
    const literal = `max-width: calc(${String(HOME_MAX_CELLS)} * var(--cell))`;
    const shell = readFileSync(SHELL_PATH, 'utf8');
    expect(outsideMedia(shell), 'the cap is wide\'s alone').not.toContain(literal);
    const cap = wideBlocks(shell).find((block) => block.includes(literal));
    expect(cap, `${SHELL_PATH} should cap the shell's rows at HOME_MAX_CELLS inside a wide block`).toBeDefined();
    const rule = /([^{}]+)\{[^{}]*max-width: calc\(160 \* var\(--cell\)\)/.exec((cap ?? '').replace(/\/\*[\s\S]*?\*\//g, ''));
    const selectors = rule?.[1] ?? '';
    for (const row of ['.main', '#root) > :global(header)', '#root) > :global(footer)', '#root) > :global([data-page-notices])', "#root) > :global([data-compact='false'])"]) expect(selectors).toContain(row);
    expect(cap).toContain('margin-inline: auto');
    expect(cap).toContain('width: 100%');
  });

  it('starts at the stylesheet frame: wide drops the 60-cell compact frame', () => {
    expect(wideBlocks(global).join('\n')).toMatch(/max-width:\s*none/);
  });

  /*
   * R99 (FR-TAB-1..3, US-35; D-625, D-634): the third literal is the compact
   * column's cap — `COMPACT_MAX_CELLS`, 60 cells as a `max-width` on the
   * shell's rows and the guide's sheet, centred, written in cells like
   * `HOME_MAX_CELLS` and with no pixel twin. It stands beside the other two:
   * under the wide breakpoint on every font, so it binds on compact only and
   * the wide block's `max-width: none` is what lifts it; over the 36-cell card
   * (FR-COMP-4), which is a row's budget and not the column's. The compact
   * live page is under it by the shell's own rule (its landmarks are
   * `display: contents`, D-529), and the one exception is the landscape
   * phone's live page, whose two panes already divide the width (FR-TAB-2):
   * D-173's query lifts the cap from that page and from nothing else. The
   * literal is written once per column — the shell's and the sheet's — and the
   * 80-cell frame it replaces is gone from `src/ui`.
   */
  it('caps the compact column at 60 cells beside 964 and 160: the shell, the notices and the live page, lifted from the landscape phone alone (FR-TAB-1, FR-TAB-2, D-625)', () => {
    const CARD_CELLS = 36;
    expect(COMPACT_MAX_CELLS).toBe(60);
    expect([WIDE_MIN_PX, HOME_MAX_CELLS, COMPACT_MAX_CELLS]).toEqual([964, 160, 60]);
    expect(pxFor(COMPACT_MAX_CELLS, CELL_ADVANCE_EM_MAX)).toBeLessThan(WIDE_MIN_PX);
    expect(COMPACT_MAX_CELLS).toBeGreaterThan(CARD_CELLS + 2 * SHELL_PADDING_CELLS);
    expect(COMPACT_MAX_CELLS).toBeLessThan(HOME_MAX_CELLS);

    const cap = `max-width: calc(${String(COMPACT_MAX_CELLS)} * var(--cell))`;
    // The shell's rule holds at every size the wide block does not undo it at: outside any media block.
    const shell = outsideMedia(global);
    const selectors = selectorsOf(shell, cap);
    expect(selectors, `${GLOBAL_PATH} should cap the compact column at COMPACT_MAX_CELLS outside any media block`).not.toBe('');
    for (const row of ['header', 'main', 'footer', '[data-page-notices]', '[data-update-bar]', "#root > [data-compact='true']"]) expect(selectors.split(',').map((s) => s.trim())).toContain(row);
    expect(shell.slice(shell.indexOf(cap)).split('}')[0]).toContain('margin-inline: auto');

    // R164 (FR-CLEAN-1): the pass detail is the full form — the box is the viewport on a tablet too — so its stylesheet
    // no longer carries the column's cap (the sheet's frame of R99 is gone with the column).
    const sheet = readFileSync(SHEET_PATH, 'utf8');
    expect(selectorsOf(outsideMedia(sheet), cap), `${SHEET_PATH} should not cap the full form`).toBe('');

    // The landscape phone lifts it from the live page and from nothing else: D-173's query, the live page's selector alone.
    const lifted = mediaBlocks(global, /orientation: landscape/);
    expect(lifted.map((block) => block.query)).toEqual([LANDSCAPE_PHONE_QUERY]);
    expect(selectorsOf(lifted[0]?.body ?? '', 'max-width: none')).toBe("#root > [data-compact='true']");
    expect(selectorsOf(lifted[0]?.body ?? '', 'max-width: none')).not.toMatch(/header|main|footer|notices/);

    // Nothing in src/ui still draws the 80-cell frame. (The shortcuts overlay's 72-cell panel is a layer over the
    // page, like the sky screen, and not a column of it.)
    for (const [path, css] of files) expect(css, `${path} still carries the 80-cell frame`).not.toContain('80 * var(--cell)');
  });

  /*
   * R102 (FR-HOME-3 as amended v2.2, FR-SHOW-8; D-664, D-681): a measured
   * pair, one per language — the width from which the wide
   * one-row footer holds one line with its fourth credit, measured on the
   * built app and not derived, so this test cannot check it against a cell
   * count. What it holds: the two numbers are the measured ones (R190, the privacy note's `[ × ]` in it,
   * 1176/1195); the Spanish row is the longer; both stand inside the wide
   * range, between the two desk capture widths; and the shell's stylesheet (R212: the home's had it) carries
   * each under its own `:root[lang]`, as a `width <` fold from the wide breakpoint, halving the short footer's
   * top padding and touching nothing else.
   */
  it('pins the two-line footer\'s fold per language, and its air halves (FR-HOME-3, D-681)', () => {
    expect(FOOTER_ONE_LINE_MIN_PX).toEqual({ en: 1176, es: 1195 });
    expect(FOOTER_ONE_LINE_MIN_PX.en).toBeLessThan(FOOTER_ONE_LINE_MIN_PX.es);
    const CAPTURE_MID_PX = 1024;
    const CAPTURE_DESK_PX = 1280;
    for (const px of Object.values(FOOTER_ONE_LINE_MIN_PX)) {
      expect(px).toBeGreaterThan(WIDE_MIN_PX);
      expect(px).toBeGreaterThan(CAPTURE_MID_PX);
      expect(px).toBeLessThan(CAPTURE_DESK_PX);
      expect(px).toBeLessThan(pxFor(HOME_MAX_CELLS, CELL_ADVANCE_EM_MAX));
    }
    const shell = readFileSync(SHELL_PATH, 'utf8');
    for (const [lang, px] of Object.entries(FOOTER_ONE_LINE_MIN_PX)) {
      const blocks = mediaBlocks(shell, new RegExp(`^\\s*\\(width >= ${String(WIDE_MIN_PX)}px\\)\\s*and\\s*\\(width < ${String(px)}px\\)\\s*$`));
      expect(blocks, `${SHELL_PATH} should fold the ${lang} footer at ${String(px)} px from the wide breakpoint, once`).toHaveLength(1);
      const body = (blocks[0]?.body ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
      const rules = [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1]?.trim() ?? '', m[2]?.trim() ?? ''] as const);
      expect(rules.map(([selector]) => selector)).toEqual([`:global(:root[lang='${lang}'] #root) > :global(footer[data-form='short'])`]);
      // R105 (D-720): the space under the footer's `Rule`, which Footer.module.css reads from this name; D-1023: and the
      // footer's own top gap, halved.
      expect(rules[0]?.[1]).toBe('--footer-rule-gap: var(--space-2);\n    --footer-two-line: 0.5;');
    }
    const footer = readFileSync(FOOTER_CSS_PATH, 'utf8');
    expect(footer).toContain('padding-top: calc(var(--space-3) * (1 - var(--footer-short-window, 0) - var(--footer-two-line, 0)));');
    const short = mediaBlocks(shell, new RegExp(`height <= ${String(WIDE_SHORT_MAX_HEIGHT_PX)}px`));
    expect(short).toHaveLength(1);
    expect(short[0]?.body.trim()).toBe(":global(#root) > :global(footer[data-form='short']) {\n    --footer-short-window: 0.5;\n  }");
  });

  it('writes every width inside a wide block in cells or rows, never in px (FR-DESK-1)', () => {
    for (const [path, css] of files) {
      for (const block of wideBlocks(css)) {
        const pxLengths = [...block.matchAll(/[\d.]+px/g)].map((m) => m[0]).filter((length) => length !== '1px'); // hairlines: a rule is one device pixel, not a column width
        expect(pxLengths, `${path} sizes something in px inside a wide block`).toEqual([]);
      }
    }
  });
});

/*
 * R103 (FR-DS-3, D-702): every condition in the tree. The listing is read
 * syntax-blind — `(min-width: 964px)` and `(width >= 964px)` are both
 * `width >= 964px` — so the committed `breakpoints.json`, written before the
 * range-syntax rewrite, is what proves the rewrite moved no size: the listing
 * is identical before and after, and a task that adds, removes or moves a
 * condition changes a line of it on purpose. Range syntax is the browser
 * floor from here on — Safari 16.4, Chrome 104, Firefox 63 (V23-10).
 */
describe('every media and container condition (FR-DS-3, D-702)', () => {
  const queries = cssFiles(UI_DIR).flatMap((path) => queriesOf(readFileSync(path, 'utf8')).map((query) => ({ path, ...query })));
  const conditions = queries.flatMap((query) => query.conditions.map((condition) => ({ path: query.path, at: query.at, prelude: query.prelude, ...condition })));
  const committed = JSON.parse(readFileSync(BREAKPOINTS_PATH, 'utf8')) as Listing;

  it('is the committed listing, line for line', () => {
    expect(listing()).toEqual(committed);
    expect(Object.values(committed).flat().length, 'the listing is not empty').toBeGreaterThan(0);
  });

  it('is written in range syntax: `width >=`, `width <`, `height <=`, or an orientation; a container query in cells', () => {
    for (const query of queries) {
      for (const match of query.prelude.matchAll(/\([^()]*\)/g)) {
        const where = `${query.path}: @${query.at} ${query.prelude}`;
        if (query.at === 'container') expect(match[0], where).toMatch(/^\(min-width: \d+ch\)$/);
        else expect(match[0], where).toMatch(/^\((width >= \d+px|width < \d+px|height <= \d+px|orientation: (landscape|portrait))\)$/);
      }
    }
  });

  it('holds every length in a condition to an export of lib/layout.ts', () => {
    const widths = new Set<number>([WIDE_MIN_PX, ...Object.values(FOOTER_ONE_LINE_MIN_PX)]);
    const heights = new Set([SIDEWAYS_MAX_HEIGHT_PX, SHORT_MAX_HEIGHT_PX, WIDE_SHORT_MAX_HEIGHT_PX]);
    for (const condition of conditions) {
      const where = `${condition.path}: ${conditionText(condition)}`;
      if (condition.feature === 'orientation') continue;
      const value = /^(\d+)(px|ch)$/.exec(condition.value);
      expect(value, `${where} is not a whole number of px or ch`).not.toBeNull();
      const n = Number(value?.[1]);
      if (condition.at === 'container') expect(n, where).toBe(FRAME_LEGEND_MIN_CELLS);
      else if (condition.feature === 'width') expect(widths, where).toContain(n);
      else expect(heights, where).toContain(n);
    }
  });

  it('keys the heights only where lib/layout.ts says they fold', () => {
    const at = (feature: string, px: number): string[] => conditions.filter((c) => c.feature === feature && c.value === `${String(px)}px`).map((c) => c.path);
    expect(SIDEWAYS_MAX_HEIGHT_PX).toBe(500);
    expect(SHORT_MAX_HEIGHT_PX).toBe(700);
    expect(WIDE_SHORT_MAX_HEIGHT_PX).toBe(720);
    expect(SHORT_MAX_HEIGHT_PX).toBeLessThan(WIDE_SHORT_MAX_HEIGHT_PX);
    // R214 (D-1273): the sky layout stands the zoom's row over the box's foot in the same short window.
    expect(at('height', SIDEWAYS_MAX_HEIGHT_PX).sort()).toEqual([GLOBAL_PATH, 'src/ui/screens/Live.module.css', 'src/ui/components/sky/SkyViewLayout.module.css'].sort());
    // R106 (D-722): the boxed field's tighter padding on a short screen is the `Field`'s own rule; R218 (FR-DS-12)
    // took the place group's own short-screen gap away, its rows `--gap-row` apart at every height.
    // R231 (V301-21) took the boxed field away, the short window's last reader: nothing folds at 700 px now.
    expect(at('height', SHORT_MAX_HEIGHT_PX)).toEqual([]);
    expect(at('height', WIDE_SHORT_MAX_HEIGHT_PX)).toEqual([SHELL_PATH]);
    // The landscape phone's height stands with its orientation and nothing else, in both files, and is the query the page asks in script.
    for (const query of queries.filter((q) => q.conditions.some((c) => c.feature === 'height' && c.value === `${String(SIDEWAYS_MAX_HEIGHT_PX)}px`))) expect(query.prelude).toBe(LANDSCAPE_PHONE_QUERY);
  });

  it('folds by `width <` for the footer’s two lines alone: the header’s tagline went with the home (R212)', () => {
    expect(conditions.filter((c) => c.path === HEADER_PATH)).toEqual([]);
    // One per language, each under its language's selector (R93, D-546).
    const shell = readFileSync(SHELL_PATH, 'utf8');
    const footerFolds = conditions.filter((c) => c.comparator === '<');
    expect(footerFolds.map((c) => c.path)).toEqual([SHELL_PATH, SHELL_PATH]);
    expect(footerFolds.map((c) => Number.parseInt(c.value, 10)).sort((a, b) => a - b)).toEqual([FOOTER_ONE_LINE_MIN_PX.en, FOOTER_ONE_LINE_MIN_PX.es].sort((a, b) => a - b));
    for (const [lang, px] of Object.entries(FOOTER_ONE_LINE_MIN_PX)) {
      const block = new RegExp(`@media \\(width >= \\d+px\\) and \\(width < ${String(px)}px\\) \\{([^}]*\\{[^}]*\\})`).exec(shell)?.[1] ?? '';
      expect(block, `footer ${lang} at ${String(px)}px`).toContain(`[lang='${lang}']`);
    }
  });

  it('holds the chart frame’s container query to FRAME_LEGEND_MIN_CELLS, the one container query in the tree', () => {
    expect(FRAME_LEGEND_MIN_CELLS).toBe(62);
    const containers = queries.filter((q) => q.at === 'container');
    expect(containers.map((q) => q.path)).toEqual([FRAME_PATH]);
    expect(containers[0]?.prelude).toBe(`(min-width: ${String(FRAME_LEGEND_MIN_CELLS)}ch)`);
  });

  it('asks the same query in script: the wide query is the stylesheets’ condition', () => {
    expect(WIDE_QUERY).toBe(`(width >= ${String(WIDE_MIN_PX)}px)`);
    expect(queries.map((q) => q.prelude)).toContain(WIDE_QUERY);
  });
});
