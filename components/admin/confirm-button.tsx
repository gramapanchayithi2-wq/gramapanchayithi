"use client";

import type { ReactNode } from "react";

/**
 * A submit button that asks for confirmation first.
 *
 * A native confirm() is deliberately used instead of a custom dialog: it
 * works before hydration completes, needs no JavaScript bundle, and cannot
 * be dismissed by a stray tap on the backdrop. Used only for actions that
 * cannot be undone.
 */
export default function ConfirmButton({
  message,
  children,
  className = "btn btn-danger",
  title,
}: {
  message: string;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      title={title}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
