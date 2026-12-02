/**
 * R214 (FR-CTRL-9; D-1228): the zoom keys in both themes — the three in their
 * order, named, each its own press, and the one at the range's end disabled.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ZoomKeys } from './ZoomKeys';

const THEMES = ['dark', 'night'] as const;
const names = { in: 'Zoom in', out: 'Zoom out', reset: 'Reset view' };

afterEach(() => {
  document.documentElement.removeAttribute('data-theme');
});

describe.each(THEMES)('<ZoomKeys> under data-theme=%s', (theme) => {
  it('FR-CTRL-9: is − + ⟲ in one box, each key named and its own press', async () => {
    document.documentElement.setAttribute('data-theme', theme);
    const [onIn, onOut, onReset] = [vi.fn(), vi.fn(), vi.fn()];
    const { container } = render(<ZoomKeys onIn={onIn} onOut={onOut} onReset={onReset} names={names} />);
    expect(container.children).toHaveLength(1);
    const keys = screen.getAllByRole('button');
    expect(keys.map((key) => key.textContent)).toEqual(['−', '+', '⟲']);
    expect(keys.map((key) => key.getAttribute('aria-label'))).toEqual(['Zoom out', 'Zoom in', 'Reset view']);
    for (const key of keys) expect(key).toHaveAttribute('type', 'button');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(onIn).toHaveBeenCalledExactlyOnceWith();
    expect(onOut).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(onOut).toHaveBeenCalledExactlyOnceWith();
    fireEvent.click(screen.getByRole('button', { name: 'Reset view' }));
    expect(onReset).toHaveBeenCalledExactlyOnceWith();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('FR-CTRL-17: disables the key at the end the zoom is at, and never the reset', () => {
    document.documentElement.setAttribute('data-theme', theme);
    const disabled = (): boolean[] => screen.getAllByRole<HTMLButtonElement>('button').map((key) => key.disabled);
    const press = vi.fn();
    const { rerender } = render(<ZoomKeys onIn={press} onOut={press} onReset={press} names={names} end="in" />);
    expect(disabled()).toEqual([false, true, false]);
    rerender(<ZoomKeys onIn={press} onOut={press} onReset={press} names={names} end="out" />);
    expect(disabled()).toEqual([true, false, false]);
    rerender(<ZoomKeys onIn={press} onOut={press} onReset={press} names={names} />);
    expect(disabled()).toEqual([false, false, false]);
  });
});

const css = readFileSync('src/ui/components/primitives/ZoomKeys.module.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (selector: string): string => new RegExp(`(?:^|\\})\\s*${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';

describe('<ZoomKeys> in its stylesheet (R228)', () => {
  it('FR-REV-16: hover lays the raised ground and draws the edge in --fg-dim, as a button does', () => {
    const hover = rule('.key:is(:hover, :active):not(:disabled) > .face');
    expect(hover).toMatch(/background:\s*var\(--hover-ground\)/);
    expect(hover).toMatch(/border-color:\s*var\(--fg-dim\)/);
  });

  it('FR-REV-16, FR-CTRL-17 as amended: a disabled key keeps its face, its edges dashed in --fg-dim, and no hover', () => {
    expect(rule('.key:disabled')).toMatch(/color:\s*var\(--fg-dim\)/);
    const face = rule('.key:disabled > .face');
    expect(face).toMatch(/border-style:\s*dashed/);
    expect(face).toMatch(/border-color:\s*var\(--fg-dim\)/);
    for (const [selector] of css.matchAll(/[^{}]*:hover[^{}]*(?=\{)/g)) expect(selector).toContain(':not(:disabled)');
  });

  it('FR-REV-16: a face’s end edge is the next key’s start border, so a disabled or hovered key draws it in its state too', () => {
    const afterDisabled = rule('.key:disabled + .key > .face');
    expect(afterDisabled).toMatch(/border-inline-start-style:\s*dashed/);
    expect(afterDisabled).toMatch(/border-inline-start-color:\s*var\(--fg-dim\)/);
    expect(rule('.key:is(:hover, :active):not(:disabled) + .key > .face')).toMatch(/border-inline-start-color:\s*var\(--fg-dim\)/);
  });

  it('FR-REV-9: each key wears the ring on its face', () => {
    render(<ZoomKeys onIn={vi.fn()} onOut={vi.fn()} onReset={vi.fn()} names={names} />);
    for (const key of screen.getAllByRole('button')) {
      expect(key).toHaveClass('ring-host');
      expect(key.firstElementChild).toHaveClass('ring-box');
    }
  });
});
