import Link from "next/link";
import { Suspense } from "react";
import AddNomineeForm from "@/components/admin/add-nominee-form";
import DeviceSummary from "@/components/admin/device-summary";
import IdentitySettingsForm from "@/components/admin/identity-settings-form";
import LangSync from "@/components/lang-sync";
import LoginForm from "@/components/admin/login-form";
import NomineeList, { type NomineeRow } from "@/components/admin/nominee-list";
import OpinionList, { type OpinionRow } from "@/components/admin/opinion-list";
import RevealControl from "@/components/admin/reveal-control";
import RevealScheduleForm from "@/components/admin/reveal-schedule-form";
import SetupNotice from "@/components/setup-notice";
import SubmissionControl from "@/components/admin/submission-control";
import { adminLogout } from "./actions";
import { isAdmin } from "@/lib/auth";
import { shortDateTime } from "@/lib/format";
import { pick, t, villageLabel, type StringKey } from "@/lib/i18n";
import { currentLang } from "@/lib/lang";
import { deviceSummary, getSettings, listAllNominees, listAllOpinions, listPosts } from "@/lib/queries";
import { classifySetupIssue, checkEnvironment } from "@/lib/setup";

export const metadata = {
  title: "Administrator — Kondalaveru Opinion Board",
  robots: { index: false, follow: false, nocache: true },
};

/** Guard against a runaway page if the village is unusually enthusiastic. */
const MAX_OPINION_ROWS = 500;

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-6 pb-16">
      <Suspense fallback={<AdminSkeleton />}>
        <AdminGate />
      </Suspense>
    </main>
  );
}

/**
 * The whole admin area sits behind this boundary. Reading the session cookie is
 * a request-time operation, and Next 16 requires request-time access to live
 * inside <Suspense>.
 */
async function AdminGate() {
  const lang = await currentLang();
  const s = t(lang);

  // Without these there is no password to check and no session to sign, so
  // offering a login form would be pointless — say what is missing instead.
  const envIssue = checkEnvironment();
  if (envIssue) {
    return (
      <>
        <LangSync lang={lang} />
        <SetupNotice issue={envIssue} />
      </>
    );
  }

  const authed = await isAdmin();

  if (!authed) {
    return (
      <>
        <LangSync lang={lang} />
        <AdminHeader s={s} authed={false} />
        <LoginForm s={s} />
      </>
    );
  }

  let settings, posts, nominees, opinions, devices;
  try {
    [settings, posts, nominees, opinions, devices] = await Promise.all([
      getSettings(),
      listPosts(),
      listAllNominees(),
      listAllOpinions(),
      deviceSummary(),
    ]);
  } catch (error) {
    // A half-finished setup is the likeliest reason this page fails, so name
    // the missing step rather than showing a generic error.
    const issue = classifySetupIssue(error);
    if (issue) return <SetupNotice issue={issue} />;
    throw error;
  }

  // The add-a-candidate form offers two choices, not one per ward. The ward
  // number is not asked for: the public board lists ward members by name in one
  // list and the admin groups them the same way, so a ward member is stored
  // against the first ward post — which is enough to place them in that list.
  const sarpanchPost = posts.find((post) => post.kind === "sarpanch");
  const firstWardPost = posts.find((post) => post.kind === "ward");
  const addPostOptions = [
    ...(sarpanchPost ? [{ id: sarpanchPost.id, label: s.chooseSarpanch }] : []),
    ...(firstWardPost ? [{ id: firstWardPost.id, label: s.chooseWard }] : []),
  ];
  const postKind = new Map(posts.map((post) => [post.id, post.kind]));

  const nomineeName = new Map(nominees.map((nominee) => [nominee.id, pick(nominee, lang)]));

  const nomineeRows: NomineeRow[] = nominees.map((nominee) => ({
    id: nominee.id,
    postId: nominee.post_id,
    nameEn: nominee.name_en,
    nameTe: nominee.name_te ?? "",
    symbolEn: nominee.symbol_en ?? "",
    symbolTe: nominee.symbol_te ?? "",
    isActive: nominee.is_active,
    sortOrder: nominee.sort_order,
    opinionCount: opinions.filter((opinion) => opinion.nominee_id === nominee.id).length,
    // Jump to the group of opinions about this kind of candidate, rather than
    // to an individual row — that is what is useful when triaging by hand.
    anchor: `#opinions-${postKind.get(nominee.post_id) ?? "sarpanch"}`,
    // Ward members are one list, not one list per ward: the ward is recorded
    // but it is not how you find a person.
    group: (postKind.get(nominee.post_id) ?? "sarpanch") as "sarpanch" | "ward",
  }));

  const opinionRows: OpinionRow[] = opinions.slice(0, MAX_OPINION_ROWS).map((opinion) => {
    // A general opinion has no candidate, so there is nothing to name.
    const nominee = opinion.nominees;
    return {
      id: opinion.id,
      topic: opinion.topic,
      // What kind of candidate this is about — not which ward, which is no
      // longer recorded and is already the heading this list sits under.
      contextLabel: nominee
        ? postKind.get(nominee.post_id) === "ward"
          ? s.chooseWard
          : s.chooseSarpanch
        : "",
      subjectName: opinion.nominee_id ? (nomineeName.get(opinion.nominee_id) ?? "") : "",
      body: opinion.body,
      authorName: opinion.author_name,
      villageLabel: opinion.village ? villageLabel(opinion.village, lang) : null,
      createdLabel: shortDateTime(opinion.created_at, lang),
      hidden: opinion.hidden,
    };
  });

  const hiddenCount = opinions.filter((opinion) => opinion.hidden).length;

  return (
    <>
      <LangSync lang={lang} />
      <AdminHeader s={s} authed />

      <div className="flex flex-col gap-5">
        <RevealControl
          s={s}
          isPublic={settings.opinions_public}
          visibleCount={opinions.length - hiddenCount}
          hiddenCount={hiddenCount}
        />

        <RevealScheduleForm
          s={s}
          revealAt={settings.reveal_at}
          noteTe={settings.reveal_note_te ?? ""}
          noteEn={settings.reveal_note_en ?? ""}
        />

        <SubmissionControl s={s} open={settings.submissions_open !== false} />

        <IdentitySettingsForm
          s={s}
          askName={settings.ask_name}
          askVillage={settings.ask_village}
        />

        <AddNomineeForm s={s} posts={addPostOptions} />

        <NomineeList
          s={s}
          rows={nomineeRows}
          sections={[
            { key: "sarpanch", label: s.chooseSarpanch },
            { key: "ward", label: s.chooseWard },
          ]}
        />

        {opinions.length > MAX_OPINION_ROWS ? (
          <p className="hint">
            Showing the {MAX_OPINION_ROWS} most recent of {opinions.length} opinions.
          </p>
        ) : null}

        <OpinionList s={s} rows={opinionRows} />

        <DeviceSummary stats={devices} />
      </div>
    </>
  );
}

function AdminHeader({ s, authed }: { s: Record<StringKey, string>; authed: boolean }) {
  return (
    <header className="mb-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold">{s.adminTitle}</h1>
          <p className="hint mt-0.5">
            {s.panchayat} · {s.boardName}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/" className="btn btn-secondary">
            {s.adminBackToBoard}
          </Link>
          {authed ? (
            <form action={adminLogout}>
              <button type="submit" className="btn btn-quiet">
                {s.adminLogout}
              </button>
            </form>
          ) : null}
        </div>
      </div>
    </header>
  );
}

function AdminSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-hidden="true">
      <div className="bg-surface-2 h-6 w-40 animate-pulse rounded" />
      <div className="card h-36 animate-pulse" />
      <div className="card h-48 animate-pulse" />
    </div>
  );
}
