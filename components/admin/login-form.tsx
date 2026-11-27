"use client";

import { useActionState } from "react";
import { adminLogin } from "@/app/admin/actions";
import { idleState } from "@/lib/form-state";
import type { StringKey } from "@/lib/i18n";

export default function LoginForm({ s }: { s: Record<StringKey, string> }) {
  const [state, formAction, pending] = useActionState(adminLogin, idleState);

  return (
    <form action={formAction} className="card flex flex-col gap-4 p-5">
      <h2 className="text-lg font-bold">{s.adminLogin}</h2>

      <div>
        <label htmlFor="password">{s.adminPassword}</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={state.status === "error" ? true : undefined}
          aria-describedby={state.status === "error" ? "password-error" : undefined}
        />
        {state.status === "error" ? (
          <p id="password-error" className="field-error" role="alert">
            {s[state.key ?? "adminWrongPassword"]}
          </p>
        ) : null}
      </div>

      <button type="submit" className="btn btn-primary" disabled={pending}>
        {s.adminLogin}
      </button>
    </form>
  );
}
