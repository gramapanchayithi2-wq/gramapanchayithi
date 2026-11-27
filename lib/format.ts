import type { Lang } from "@/lib/i18n";

/**
 * Date formatting happens on the server, once, and the finished label is
 * passed down as a string. Formatting inside the client component instead
 * would risk the server and the browser disagreeing about locale data, which
 * shows up as a hydration mismatch.
 */
export function shortDate(iso: string, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === "te" ? "te-IN" : "en-IN", {
      day: "numeric",
      month: "short",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

/** Date and time, used in the admin panel where precision matters. */
export function shortDateTime(iso: string, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === "te" ? "te-IN" : "en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}

/**
 * The village's timezone, fixed rather than left to the runtime.
 *
 * The people who read and set these dates are all in Andhra Pradesh, but the
 * server that renders the page runs in UTC on Vercel. Formatting without a
 * timezone would show a release the administrator set for 2 pm as 8:30 am.
 */
const IST = "Asia/Kolkata";

/** Formats the planned release instant in IST, for the public board. */
export function releaseDateTime(iso: string, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === "te" ? "te-IN" : "en-IN", {
      timeZone: IST,
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}

/**
 * Turns a stored instant back into the naive "YYYY-MM-DDTHH:mm" an HTML
 * datetime-local input expects, in IST — the inverse of how the admin action
 * interprets the field. Without this the input would show the UTC wall-clock
 * and quietly shift the time on every save.
 */
export function isoToIstLocalInput(iso: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: IST,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date(iso));

    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
    // en-GB reports midnight as "24"; the input wants "00".
    const hour = get("hour") === "24" ? "00" : get("hour");
    return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
  } catch {
    return "";
  }
}
