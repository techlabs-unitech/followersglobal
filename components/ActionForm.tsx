"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

export type State = { error?: string; ok?: string } | null;
type Action = (prev: State, fd: FormData) => Promise<State>;

export function SubmitButton({ children, className = "pill" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? "Working…" : children}</button>;
}

// A form that runs a server action and shows its success or error message inline.
export default function ActionForm({ action, className, children }: { action: Action; className?: string; children: React.ReactNode }) {
  const [state, run] = useActionState(action, null as State);
  return (
    <form action={run} className={className}>
      {children}
      {state?.error && <span className="hint err" role="alert">{state.error}</span>}
      {state?.ok && <span className="hint ok" role="status">{state.ok}</span>}
    </form>
  );
}
