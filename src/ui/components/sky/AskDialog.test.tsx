// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AskDialog } from './AskDialog';

/** R224 (FR-CTRL-16, FR-CTRL-17): one dialog frame, its answers boxes with the first one primary. */
describe('<AskDialog> (FR-CTRL-16, FR-CTRL-17)', () => {
  it('FR-CTRL-16: the first answer is the primary box, the second a plain box', () => {
    render(<AskDialog question="Follow?" yes="Yes" no="No" onYes={vi.fn()} onNo={vi.fn()} testId="ask" yesTestId="ask-yes" noTestId="ask-no" />);
    expect(screen.getByTestId('ask-yes').className).toMatch(/accent/);
    expect(screen.getByTestId('ask-no').className).not.toMatch(/accent/);
    expect(screen.getByTestId('ask-yes')).toHaveFocus();
  });

  it('FR-PHONE-17 (D-1340): a press on the backdrop keeps focus on the first answer; one on the frame is the browser’s', () => {
    render(<AskDialog question="Follow?" yes="Yes" no="No" onYes={vi.fn()} onNo={vi.fn()} testId="ask" yesTestId="ask-yes" noTestId="ask-no" />);
    expect(fireEvent.mouseDown(screen.getByTestId('ask-overlay'))).toBe(false);
    expect(fireEvent.mouseDown(screen.getByTestId('ask'))).toBe(true);
    expect(screen.getByTestId('ask-yes')).toHaveFocus();
  });

  it('FR-CTRL-17: the frame is --bg-raised with --border-control and --radius-2', () => {
    const css = readFileSync(join(__dirname, 'AskDialog.module.css'), 'utf8');
    const frame = /\.frame\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(frame).toMatch(/border:\s*var\(--border-control\)/);
    expect(frame).toMatch(/border-radius:\s*var\(--radius-2\)/);
    expect(frame).toMatch(/background:\s*var\(--bg-raised\)/);
  });
});
