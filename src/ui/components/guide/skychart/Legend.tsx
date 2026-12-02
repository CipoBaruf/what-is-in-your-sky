import type { CSSProperties, ReactNode } from 'react';
import { useT } from '../../../../i18n/useT';
import { degrees } from '../../../../lib/format';
import { upNowBodies, upNowColumns, upNowPlace, upNowRows, type BodyLine, type LegendRow } from '../../../../lib/legend';
import { LegendSwatch } from './LegendSwatch';
import { PickRow } from '../../primitives/PickRow';
import styles from './Legend.module.css';

/**
 * FR-LEG-1..5 / D-186 (R45): the legend, the text alternative FR-GUIDE-7 asks for, rendered by `SkyChart` from the
 * props the drawing gets. R217 (FR-NOW-2, FR-CTRL-15; D-1239) gave it `Up now`; R233 (FR-REV-2, D-1326) made that its
 * one form, on the live page and the pass sheet: the satellites above the horizon at the shown instant as `PickRow`s,
 * or `No satellite up` at the column's edge, then the Moon and the Sun at every altitude — each its swatch, its name,
 * its compass point and its height, in aligned columns. A pinned row has the mark down its left edge and `aria-pressed`.
 *
 * R51 (FR-LEG-3): on the pass detail the FR-GUIDE-1 numeric table is the legend, so the caller hands in a `lead` —
 * the table, already rendered against its row — and it heads the list in that row's place; under a lead the list
 * has no `No satellite up` line (FR-LEG-7), the table being a row. `data-lead` tells `ChartFrame` to keep this
 * legend under the drawing at every width (D-259). It cannot clip: a long name ends in an ellipsis.
 */
export interface LegendProps {
  rows: readonly LegendRow[];
  bodies: readonly BodyLine[];
  /** The pass the drawing emphasises alone, or null when every arc is at full weight. */
  highlightedPassId: string | null;
  /** A click or a tap: pin the row and promote it (FR-LEG-4). */
  onActivate: (passId: string) => void;
  /** Keyboard focus: highlight the row's arc without reordering the list (R54, D-271). */
  onFocusRow: (passId: string) => void;
  /** FR-LEG-3 (R51): the pass detail's numeric table, standing in for the row of the pass it explains, at the list's head. */
  lead?: { passId: string; node: ReactNode } | undefined;
  /** R188 (FR-WIDE-7): the row a hover or focus emphasises, or the one whose arc the pointer is on. */
  hoveredPassId?: string | null;
  /** R188 (FR-WIDE-7): the pointer or the focus came onto a row (its id) or left it (`null`); a hover changes no state. */
  onHoverRow?: (passId: string | null) => void;
}

interface Cell {
  point: string;
  height: string;
}

export function Legend({ rows, bodies, highlightedPassId, onActivate, onFocusRow, lead, hoveredPassId = null, onHoverRow }: LegendProps) {
  const t = useT();
  const words = t.chart.legend;
  // The lead's row is the table itself, so it is not repeated as a button below it (FR-LEG-3).
  const upRows = upNowRows(lead === undefined ? rows : rows.filter((row) => row.passId !== lead.passId));
  const upBodies = upNowBodies(bodies);
  const placed = (azDeg: number, altDeg: number): Cell => {
    const place = upNowPlace(azDeg, altDeg);
    return { point: place.point, height: words.height({ degrees: degrees(place.degrees), up: place.up }) };
  };
  const rowCells = upRows.map((row) => placed(row.at?.azDeg ?? 0, row.at?.elDeg ?? 0));
  const bodyCells = upBodies.map((line) => placed(line.azDeg, line.altDeg));
  const columns = upNowColumns([...rowCells, ...bodyCells]);
  const columnStyle = { ['--up-point' as string]: `${String(columns.point)}ch`, ['--up-height' as string]: `${String(columns.height)}ch` } as CSSProperties;
  const tail = (cell: Cell | undefined): ReactNode => (
    <>
      <span className={styles.point}>{cell?.point}</span>
      <span className={styles.height}>{cell?.height}</span>
    </>
  );
  return (
    <ol className={styles.legend} aria-label={words.label} data-testid="chart-legend" data-up-only="true" data-lead={lead !== undefined} style={columnStyle}>
      {lead !== undefined && (
        <li className={[styles.item, styles.lead].join(' ')} data-testid="legend-lead" data-pass-id={lead.passId}>
          {lead.node}
        </li>
      )}
      {lead === undefined && upRows.length === 0 && (
        <li className={[styles.item, styles.upNone].join(' ')} data-testid="legend-up-none">
          {words.upNone}
        </li>
      )}
      {upRows.map((row, index) => (
        <li key={row.passId} className={styles.item}>
          <PickRow
            picked={highlightedPassId === row.passId}
            className={[styles.row, hoveredPassId === row.passId ? styles.hovered : undefined].filter(Boolean).join(' ')}
            data-pass-id={row.passId}
            data-key={row.key}
            data-state={row.state}
            data-highlighted={row.highlighted}
            data-hovered={hoveredPassId === row.passId}
            onPick={() => {
              onActivate(row.passId);
            }}
            onFocus={() => {
              onFocusRow(row.passId);
              onHoverRow?.(row.passId);
            }}
            onBlur={() => {
              onHoverRow?.(null);
            }}
            onPointerEnter={(event: { pointerType: string }) => {
              // A finger has no hover: its tap is the click, which pins the row (FR-LEG-4).
              if (event.pointerType !== 'touch') onHoverRow?.(row.passId);
            }}
            onPointerLeave={(event: { pointerType: string }) => {
              if (event.pointerType !== 'touch') onHoverRow?.(null);
            }}
          >
            <span className={styles.upCells}>
              <LegendSwatch color={row.colorToken} />
              <span className={styles.name}>{row.name}</span>
              {tail(rowCells[index])}
            </span>
          </PickRow>
        </li>
      ))}
      {upBodies.map((line, index) => (
        <li key={line.body} className={[styles.item, styles.upBody].join(' ')} data-body={line.body}>
          <span className={styles.upCells}>
            <LegendSwatch color={line.body} />
            <span className={styles.name}>{line.body === 'sun' ? words.sunName : words.moonName}</span>
            {tail(bodyCells[index])}
          </span>
        </li>
      ))}
    </ol>
  );
}
