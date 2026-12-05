import * as T from '@radix-ui/react-tooltip';
import { explain } from '../../lib/glossary';

// A metric label that explains itself on hover. `text` wins; else `term` (or a string child) is looked up in the glossary.
export default function Tip({ term, text, children, side = 'top', align = 'center', block = false }) {
  const body = text ?? explain(term ?? (typeof children === 'string' ? children : null));
  if (!body) return children ?? null;
  return (
    <T.Provider delayDuration={200} skipDelayDuration={120}>
      <T.Root>
        <T.Trigger asChild>
          <span className="tip-term" tabIndex={0} style={block ? { display: 'inline-block' } : undefined}>{children}</span>
        </T.Trigger>
        <T.Portal>
          <T.Content side={side} align={align} sideOffset={6} collisionPadding={12} className="tip-panel">
            {body}
          </T.Content>
        </T.Portal>
      </T.Root>
    </T.Provider>
  );
}
