import { useLayoutEffect, type RefObject } from 'react';

/**
 * R234 (FR-REV-8): a line's sides (`[data-side]`, each led by its ` · `) that start a line of their own lose the
 * separator, and the break before each (`[data-line-break]`) holds it there. Measured with every mark cleared, then
 * marked, before paint, at each render and each width; it cannot see a font that changes widths without either.
 */
export function useWrappedSides(row: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = (): void => {
      const marked = [...el.querySelectorAll<HTMLElement>('[data-side], [data-line-break]')];
      for (const node of marked) delete node.dataset['wrapped'];
      const left = el.getBoundingClientRect().left;
      const starts = [...el.querySelectorAll<HTMLElement>('[data-side]')].filter((side) => side.previousElementSibling !== null && side.getBoundingClientRect().left - left < 1);
      for (const side of starts) {
        side.dataset['wrapped'] = '';
        const before = side.previousElementSibling;
        if (before instanceof HTMLElement && before.hasAttribute('data-line-break')) before.dataset['wrapped'] = '';
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    let width = el.getBoundingClientRect().width;
    const observer = new ResizeObserver(() => {
      const next = el.getBoundingClientRect().width;
      if (next === width) return;
      width = next;
      measure();
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  });
}
