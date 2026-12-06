"use client";

import { useActionState, useEffect, useRef } from "react";
import type { ActionState } from "@/lib/action";
import { FormMessage } from "./ui";

/** Formulaire branché sur une Server Action, avec message d'état traduit. */
export function ActionForm({
  action,
  children,
  okText,
  className = "",
  confirm,
  resetOnOk = false,
}: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  okText?: string;
  className?: string;
  confirm?: string;
  resetOnOk?: boolean;
}) {
  const [state, run] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnOk) ref.current?.reset();
  }, [state, resetOnOk]);
  return (
    <form
      ref={ref}
      action={run}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      {(state?.error || (state?.ok && okText)) && (
        <div className="basis-full w-full mt-3">
          <FormMessage state={state} okText={okText} />
        </div>
      )}
    </form>
  );
}
