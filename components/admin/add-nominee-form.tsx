"use client";

import { useActionState } from "react";
import { addNominee } from "@/app/admin/actions";
import { idleState } from "@/lib/form-state";
import type { StringKey } from "@/lib/i18n";

export type AdminPost = { id: string; label: string };

export default function AddNomineeForm({
  s,
  posts,
}: {
  s: Record<StringKey, string>;
  posts: AdminPost[];
}) {
  const [state, formAction, pending] = useActionState(addNominee, idleState);

  return (
    <form action={formAction} className="card flex flex-col gap-3 p-4">
      <h3 className="text-base font-bold">{s.adminAddNominee}</h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="add-postId">{s.adminAbout}</label>
          <select id="add-postId" name="postId" defaultValue={posts[0]?.id ?? ""} required>
            {posts.map((post) => (
              <option key={post.id} value={post.id}>
                {post.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="add-sortOrder">{s.adminOrderLabel}</label>
          <input id="add-sortOrder" name="sortOrder" type="number" defaultValue={0} step={1} />
        </div>

        <div>
          <label htmlFor="add-nameEn">{s.adminNameEn}</label>
          <input id="add-nameEn" name="nameEn" type="text" maxLength={120} />
        </div>

        <div>
          <label htmlFor="add-nameTe">{s.adminNameTe}</label>
          <input id="add-nameTe" name="nameTe" type="text" maxLength={120} lang="te" />
        </div>

        <div>
          <label htmlFor="add-symbolEn">{s.adminSymbolEn}</label>
          <input id="add-symbolEn" name="symbolEn" type="text" maxLength={60} />
        </div>

        <div>
          <label htmlFor="add-symbolTe">{s.adminSymbolTe}</label>
          <input id="add-symbolTe" name="symbolTe" type="text" maxLength={60} lang="te" />
        </div>
      </div>

      <button type="submit" className="btn btn-primary self-start" disabled={pending}>
        {s.adminAddNominee}
      </button>

      {state.status === "ok" ? (
        <p
          className="rounded-lg px-3 py-2 text-sm font-semibold"
          style={{ background: "var(--ok-soft)", color: "var(--ok)" }}
          role="status"
        >
          {s.adminSaved}
        </p>
      ) : null}

      {state.status === "error" ? (
        <p
          className="rounded-lg px-3 py-2 text-sm font-semibold"
          style={{ background: "var(--danger-soft)", color: "var(--danger)" }}
          role="alert"
        >
          {s[state.key ?? "errGeneric"]}
        </p>
      ) : null}
    </form>
  );
}
