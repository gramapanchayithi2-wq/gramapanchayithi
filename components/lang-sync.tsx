"use client";

import { useEffect } from "react";
import type { Lang } from "@/lib/i18n";

/**
 * Keeps the document's lang attribute in step with the language the server
 * resolved from the visitor's cookie.
 *
 * The root layout cannot do this itself: reading a cookie there would make it
 * dynamic and give up the prerendered shell. So the layout ships a static
 * default of Telugu and each page — which already knows the language, because
 * it read the cookie inside its Suspense boundary — corrects the attribute
 * here.
 *
 * Depending on `lang` matters: when the visitor switches language, the Server
 * Action re-renders the route with a new prop, and this effect re-runs.
 * Without that dependency the attribute would keep its first value for the
 * life of the page.
 */
export default function LangSync({ lang }: { lang: Lang }) {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return null;
}
