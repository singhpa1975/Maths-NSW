'use client';
import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';

export type ActionState = { error?: string; ok?: string };
type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

/** A form that runs a server action and shows its error or success message. */
export function ActionForm({ action, children, className, reset, style, onOk }: { action: Action; children: React.ReactNode; className?: string; reset?: boolean; style?: React.CSSProperties; onOk?: () => void }) {
  const [state, run] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state.ok) return;
    if (reset) ref.current?.reset();
    onOk?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <form ref={ref} action={run} className={className} style={style}>
      {children}
      {(state.error || state.ok) && (
        <p className={`msg wide ${state.error ? 'err' : 'ok'}`} role="status">{state.error || state.ok}</p>
      )}
    </form>
  );
}

export function Submit({ children, className = 'btn', confirm, name, value, disabled }: { children: React.ReactNode; className?: string; confirm?: string; name?: string; value?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending || disabled} name={name} value={value}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
      {pending ? 'Saving…' : children}
    </button>
  );
}
