import type { StringKey } from "@/lib/i18n";
import type { OpinionDraft, OpinionField } from "@/lib/validation";

/**
 * Form state shapes shared between Server Actions and the client components
 * that call them.
 *
 * These live here rather than beside the actions themselves because a file
 * marked 'use server' may only export async functions — exporting an initial
 * state object from one is a build error.
 */

/** Result of the public "submit an opinion" form. */
export type SubmitState =
  | { status: "idle" }
  | { status: "ok"; opinionsPublic: boolean }
  | {
      status: "error";
      errors: Partial<Record<OpinionField, StringKey>>;
      formError: StringKey | null;
      /** What the person typed, so the form can be re-rendered without loss. */
      values: OpinionDraft;
    };

export const initialSubmitState: SubmitState = { status: "idle" };

/** Result of the small admin forms. */
export type ActionState = {
  status: "idle" | "ok" | "error";
  key?: StringKey;
  detail?: string;
};

export const idleState: ActionState = { status: "idle" };
