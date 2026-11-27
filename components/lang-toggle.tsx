import { setLanguage } from "@/app/actions";
import { t, type Lang } from "@/lib/i18n";

/**
 * Language switch. A plain form posting to a Server Action — setting the
 * cookie makes Next.js re-render the route, so the page returns in the other
 * language with no client-side state to keep in sync.
 */
export default function LangToggle({ lang }: { lang: Lang }) {
  const s = t(lang);
  const next: Lang = lang === "te" ? "en" : "te";

  return (
    <form action={setLanguage}>
      <input type="hidden" name="lang" value={next} />
      <button type="submit" className="btn btn-secondary" aria-label={s.langSwitchAria}>
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"
            stroke="currentColor"
            strokeWidth="1.8"
          />
        </svg>
        {s.langSwitch}
      </button>
    </form>
  );
}
