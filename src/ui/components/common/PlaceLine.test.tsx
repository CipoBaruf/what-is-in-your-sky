/**
 * R234 (FR-REV-10): the place line reads `<city> · ejemplo` / `<city> · example`, a space each side of `·`, and the
 * example's span keeps its leading space as a flex item (`white-space: pre`). The box gap is `live-compact`'s to measure.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CATALOGS, I18nProvider } from '../../../i18n/useT';
import { PlaceLine } from './PlaceLine';

const css = readFileSync(resolve(process.cwd(), 'src/ui/components/common/PlaceLine.module.css'), 'utf8');
const rule = (selector: string): string => new RegExp(`(?:^|\\n)\\${selector}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';

describe('PlaceLine', () => {
  it.each(['en', 'es'] as const)('FR-REV-10: `Salta · %s-example`, a space each side of the separator', (locale) => {
    const t = CATALOGS[locale];
    render(
      <I18nProvider locale={locale}>
        <PlaceLine place={{ label: 'Salta', example: true }} onChangePlace={vi.fn()} />
      </I18nProvider>,
    );
    const name = screen.getByTestId('place-name');
    const separator = screen.getByTestId('place-separator');
    expect(`${name.textContent ?? ''}${separator.parentElement?.textContent ?? ''}`).toBe(`Salta · ${t.header.place.example}`);
    expect(separator.previousSibling?.textContent).toBe(' ');
    expect(separator.nextSibling?.textContent).toBe(` ${t.header.place.example}`);
    expect(screen.getByTestId('place-line')).toHaveTextContent(`Salta · ${t.header.place.example}${t.header.place.change}`);
  });

  it('FR-REV-10: the example span keeps its leading space (a flex item drops it otherwise)', () => {
    expect(rule('.example')).toMatch(/white-space:\s*pre;/);
  });

  it('draws no separator for a set place', () => {
    render(<PlaceLine place={{ label: 'Salta', example: false }} onChangePlace={vi.fn()} />);
    expect(screen.queryByTestId('place-separator')).toBeNull();
    expect(screen.getByTestId('place-line')).toHaveTextContent(/^Salta/);
  });
});
