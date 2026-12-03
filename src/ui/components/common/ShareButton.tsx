import { useEffect, useRef, useState } from 'react';
import { useT } from '../../../i18n/useT';
import { Cluster } from '../primitives/Cluster';
import { StatusLine } from '../primitives/StatusLine';
import { TextButton } from '../primitives/TextButton';
import styles from './ShareButton.module.css';

/**
 * R31 (US-12, FR-SHARE-2): one action, two paths. Where the browser has a
 * share sheet (`navigator.share`, phones and Safari) the title, the guide
 * sentence and the URL go to it; everywhere else the URL goes to the clipboard
 * and the button confirms it inline, because a copy with no confirmation is
 * indistinguishable from a dead button.
 *
 * The caller owns the strings: the URL comes from `lib/shareLinks.ts` and the
 * text is the FR-GUIDE-1 sentence for this pass, so the recipient reads what
 * they are being sent before opening it. R32's live share will hand this the
 * same three props with `#live?…` in them.
 *
 * A dismissed share sheet is not a failure — `AbortError` means the person
 * changed their mind, so nothing is said and nothing is copied. Any other
 * refusal (a browser that lists `share` but rejects the payload) falls through
 * to the clipboard, and a refused clipboard shows the link to copy by hand:
 * on this screen the link *is* the feature, so it is never left unreachable.
 */
export interface ShareButtonProps {
  /** The absolute URL to share (`shareUrl(location.href, …)`). */
  url: string;
  title: string;
  text: string;
  /** The button's own words; defaults to "Share this pass". */
  label?: string;
  /** R48 (FR-COMP-4): the accessible name when the visible label is a short form of it — the live page's compact row says "Share" for "Share this sky". */
  ariaLabel?: string;
}

/** How long the inline confirmation stays. Long enough to read, short enough not to outlive the action. */
const CONFIRMATION_MS = 4000;

type Confirmation = 'idle' | 'copied' | 'failed';

export function ShareButton({ url, title, text, label, ariaLabel }: ShareButtonProps) {
  const t = useT();
  const [confirmation, setConfirmation] = useState<Confirmation>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  const confirm = (next: Confirmation): void => {
    setConfirmation(next);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setConfirmation('idle');
    }, CONFIRMATION_MS);
  };

  const onClick = async (): Promise<void> => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      confirm('copied');
    } catch {
      confirm('failed');
    }
  };

  return (
    <Cluster>
      <TextButton
        label={label ?? t.share.pass}
        {...(ariaLabel === undefined ? {} : { 'aria-label': ariaLabel })}
        onClick={() => {
          void onClick();
        }}
      />
      {/* R224 (FR-CTRL-17): success is StatusLine `ok`, live from the first render so it is announced when it arrives;
          a refused copy is the same failure line as every form's, with the link to copy by hand. */}
      {/* R234 (FR-REV-7): while empty the line is out of the row's flow, so the button ends the view row with no gap after it. */}
      <StatusLine tone="ok" data-testid="share-status" className={confirmation === 'copied' ? undefined : styles.idle}>
        {confirmation === 'copied' && t.share.copied}
      </StatusLine>
      {confirmation === 'failed' && (
        <StatusLine tone="failure" data-testid="share-failed">
          {t.share.copyFailed} <code className={styles.url}>{url}</code>
        </StatusLine>
      )}
    </Cluster>
  );
}
