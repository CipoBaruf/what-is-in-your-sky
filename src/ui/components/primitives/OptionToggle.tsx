import type { ComponentProps, ReactNode } from 'react';
import styles from './OptionToggle.module.css';

/**
 * R13, moved and re-cut by R104 (FR-DS-4 item 3; D-703, D-705), R206 (FR-CTRL-2;
 * D-1226): one option — the dim word when off, `--bg` on a block of `--fg` when
 * on, so the state is a shape as well as a colour (FR-X-5) and `aria-pressed`
 * carries it. `ToggleGroup` renders a row of them under a group name; alone it
 * is the live page's hidden-objects toggle (FR-LIVE-6). Pure display: the
 * parent owns the state, and `onPress` is whatever the parent wants a press to
 * mean (a group passes nothing for the option already pressed, so a click on
 * it reports nothing). In a `radiogroup` the parent passes `role="radio"` and
 * the state is `aria-checked`.
 */
export interface OptionToggleOwnProps {
  /** The option's words. */
  label: ReactNode;
  pressed: boolean;
  onPress?: () => void;
  /** R66 (FR-FSC-2, D-351): the option's value as `data-option`, so a caller can find it in its group again (the chart focuses "window" when the sky screen closes). */
  value?: string;
  /** An option standing alone (the hidden-objects toggle). Drawn as any other since FR-CTRL-2: its padding is the same each side. */
  alone?: boolean;
  /**
   * R121 (FR-FSC-6 as amended v2.5, D-834): the 48 px box as padding and a matching negative margin (global.css
   * `inline-control`, `TextButton`'s `inline`), so the option's line is one text row and a group that wraps to two
   * lines stands inside one tap row — the compact chart's view control on the landscape phone.
   */
  inline?: boolean;
  /** R134 (FR-FLOW-11, D-871): a `.target` (the default); `false` in a `.target-row`, where the row is the target. */
  target?: boolean;
  /** Placement only — a grid area, a margin from the space scale (D-704). */
  className?: string | undefined;
}

export type OptionToggleProps = OptionToggleOwnProps & Omit<ComponentProps<'button'>, keyof OptionToggleOwnProps | 'children' | 'style' | 'type' | 'onClick'>;

export function OptionToggle({ label, pressed, onPress, value, alone: _alone, inline = false, target = true, className, ...rest }: OptionToggleProps) {
  // R134 (FR-FLOW-11, D-851): a 44 px hit area at least, unless the caller's row is a `.target-row` (`ToggleGroup`'s `dense`), which passes `target={false}`.
  void _alone;
  const classes = [styles.option, "ring-host", target ? 'target' : styles.inRow, inline ? 'inline-control' : undefined, inline ? styles.inline : undefined, className].filter(Boolean).join(' ');
  const state = rest.role === 'radio' ? { 'aria-checked': pressed } : { 'aria-pressed': pressed };
  return (
    <button type="button" className={classes} {...state} {...(value === undefined ? {} : { 'data-option': value })} onClick={onPress} {...rest}>
      <span className={`${target ? styles.optionBox : styles.denseBox} ring-box`}>{label}</span>
    </button>
  );
}
