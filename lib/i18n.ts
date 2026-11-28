/**
 * Telugu-first UI strings.
 *
 * The English table below is the source of truth: `te` is typed as
 * Record<StringKey, string>, so if a Telugu string is missing the build fails
 * rather than the page rendering `undefined`.
 *
 * The everyday UI wording here is standard Telugu. The *place names* are a
 * best-effort transliteration and should be checked against local usage before
 * the board goes public:
 *     Badam            -> బాదం
 *     Bhagirathipuram  -> భగీరథిపురం అగ్రహారం
 *     Kondalaveru      -> కొండలవేరు
 * Fix them here and the whole app follows.
 */

import type { AskLevel } from '@/lib/types';

export const LANGS = ['te', 'en'] as const;
export type Lang = (typeof LANGS)[number];

export const DEFAULT_LANG: Lang = 'te';

const ASK_LEVELS: readonly string[] = ['off', 'optional', 'required'];

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (LANGS as readonly string[]).includes(value);
}

export function isAskLevel(value: unknown): value is AskLevel {
  return typeof value === 'string' && ASK_LEVELS.includes(value);
}

/** The three villages that make up Kondalaveru Gram Panchayat. */
export const VILLAGES = [
  { id: 'badam', te: 'బాదం', en: 'Badam' },
  { id: 'bhagirathipuram', te: 'భగీరథిపురం అగ్రహారం', en: 'Bhagirathipuram Agraharam' },
  { id: 'kondalaveru', te: 'కొండలవేరు', en: 'Kondalaveru' },
] as const;

export type VillageId = (typeof VILLAGES)[number]['id'];

export function villageLabel(id: string, lang: Lang): string {
  const v = VILLAGES.find((x) => x.id === id);
  return v ? v[lang] : id;
}

/**
 * Which village each ward sits in.
 *
 * Every ward lies wholly inside one village, so this is fixed geography — the
 * village belongs to the ward, not to a candidate, which is why it is not
 * stored against each nominee. Ward 3 has no candidates this election; it is
 * listed for completeness.
 */
export const WARD_VILLAGE: Record<number, VillageId> = {
  1: 'kondalaveru',
  2: 'kondalaveru',
  3: 'kondalaveru',
  4: 'bhagirathipuram',
  5: 'badam',
  6: 'badam',
  7: 'badam',
  8: 'kondalaveru',
  9: 'kondalaveru',
  10: 'kondalaveru',
};

/** The village a ward sits in, or null when the ward number is unknown. */
export function wardVillage(wardNo: number | null | undefined): VillageId | null {
  if (wardNo === null || wardNo === undefined) return null;
  return WARD_VILLAGE[wardNo] ?? null;
}

/** The village a ward sits in, as a label in the reader's language, or null. */
export function wardVillageLabel(
  wardNo: number | null | undefined,
  lang: Lang,
): string | null {
  const village = wardVillage(wardNo);
  return village ? villageLabel(village, lang) : null;
}

const en = {
  // --- identity -----------------------------------------------------
  panchayat: 'Kondalaveru Gram Panchayat',
  boardName: 'Opinion Board',
  villageList: 'Badam · Bhagirathipuram Agraharam · Kondalaveru',
  langSwitch: 'తెలుగు',
  langSwitchAria: 'Switch to Telugu',

  // --- module headings ----------------------------------------------
  aboutHeading: 'About this board',

  // --- reveal status ------------------------------------------------
  collectingTitle: 'Opinions are being collected',
  publishedTitle: 'Opinions are public',
  publishedBody: 'Everyone can now read the opinions written about each candidate.',

  // --- the form -----------------------------------------------------
  writeTitle: 'Write your opinion',
  writeIntro: 'Say it plainly and fairly. This is read by your own neighbours.',
  writingClosedTitle: 'Opinion writing is closed right now',
  writingClosedBody:
    'No new opinions can be sent at the moment. You can still read the board below.',
  chooseTopic: 'What do you want to write about?',
  chooseSarpanch: 'Sarpanch',
  chooseWard: 'Ward members',
  chooseGeneral: 'Opinion about elections',
  kindSarpanch: 'Sarpanch',
  kindWard: 'Ward members',
  kindWardMember: 'Ward member',
  kindGeneral: 'Opinion about elections',

  wardPlaceholder: 'Choose a ward…',
  villageFieldLabel: 'Village',
  chooseWardFirst: 'Choose a ward first.',
  nomineeLabel: 'Candidate',
  nomineeHelp: 'Pick the candidate you want to write about.',
  nomineePlaceholder: 'Choose a candidate…',
  noCandidatesForPost: 'No candidates have been added here yet.',

  // Shown once a candidate is picked: "<prefix> <Kind> <Name> <suffix>". Split
  // into two keys so Telugu can put the name first: English fills the prefix and
  // leaves the suffix empty; Telugu does the opposite.
  shareAboutPrefix: 'Share your opinion about',
  shareAboutSuffix: '',

  sarpanchLabel: 'Sarpanch',
  wardLabel: 'Ward',
  symbolLabel: 'Symbol',

  opinionLabel: 'Your opinion',
  opinionPlaceholder: 'Write what you think about this candidate…',
  generalIntro: 'Your opinion about the election, about the village, or about anything you want to say.',
  generalPlaceholder: 'Write whatever you want to say…',
  charsLeft: 'characters left',

  nameLabel: 'Your name',
  namePlaceholder: 'e.g. Ravi Kumar',
  nameOptional: '(optional)',
  villageLabel: 'Your village',
  villagePlaceholder: 'Choose your village…',
  villageOptional: '(optional)',
  identityHint: 'If you leave this blank, your opinion is posted without it.',

  submit: 'Send',
  submitting: 'Sending…',

  // --- after submitting ---------------------------------------------
  thanksTitle: 'Thank you',
  thanksBody: 'Your opinion has been recorded.',
  thanksBodyHidden:
    'Your opinion has been recorded. It will appear on the board once opinions are published.',
  writeAnother: 'Write another',

  // --- errors -------------------------------------------------------
  errChoosePost: 'Please choose a ward.',
  errChooseNominee: 'Please choose a candidate.',
  errBodyEmpty: 'Please write your opinion.',
  errBodyShort: 'That is too short — please write a little more.',
  errBodyLong: 'That is too long. Please keep it under 1200 characters.',
  errName: 'Please write your name.',
  errVillage: 'Please choose your village.',
  errRateLimited: 'You are sending too quickly. Please try again in a few minutes.',
  errGeneric: 'Something went wrong. Please try again.',
  errClosed: 'Opinion writing is closed right now.',

  // --- the board ----------------------------------------------------
  boardTitle: 'What people are saying',
  boardIntro: 'Opinions received so far, by category.',
  tapToRead: 'Tap a category to read what people wrote.',
  publicSoonTitle: 'Opinions will be public soon',
  publicSoonBody:
    'They are being collected now. Everyone will be able to read them once the board opens.',
  notPublicPopup: 'Currently opinions are not public.',
  noOpinionsYet: 'No one has written about this candidate yet.',
  beFirst: 'Be the first to write.',
  noGeneralYet: 'No one has written here yet.',
  nameNotGiven: 'Name not given',
  opinionsCountOne: 'opinion',
  opinionsCountMany: 'opinions',

  countsTitle: 'Opinions received',
  countOf: 'of',
  submissionsSoFar: 'opinions recorded so far',
  revealOn: 'Published',
  revealOff: 'Not published yet',
  releaseDateLabel: 'Opinions will be published on',
  wardHeading: 'Ward',

  // --- disclaimer ---------------------------------------------------
  disclaimerTitle: 'Please note',
  disclaimer:
    'This is a board of personal opinions written by villagers. It is not a government website and has no connection to the State Election Commission or the Gram Panchayat office. Each opinion is only the personal view of the person who wrote it, and the number of opinions is not a count of votes.',
  pollingLine: 'Polling:',
  countingLine: 'Counting:',
  pollingDate: '2 December 2026, 7 am to 1 pm',
  countingDate: '2 December 2026, from 2 pm',

  // --- admin --------------------------------------------------------
  adminTitle: 'Administrator',
  adminLogin: 'Log in',
  adminPassword: 'Password',
  adminWrongPassword: 'That password is not correct.',
  adminLogout: 'Log out',
  adminBackToBoard: 'View the board',

  adminRevealHeading: 'Publishing control',
  adminRevealOn: 'Opinions are public',
  adminRevealOff: 'Opinions are private',
  adminRevealToggleToPublic: 'Make opinions public',
  adminRevealToggleToPrivate: 'Hide opinions again',
  adminRevealWarning:
    'Making opinions public reveals every opinion to everyone, immediately. You can still hide or delete individual ones afterwards.',
  adminVisible: 'visible',
  adminHidden: 'hidden',

  adminRevealScheduleHeading: 'Publishing schedule',
  adminRevealScheduleNote:
    'Optionally set the date you plan to publish and a short message. Both are shown on the board while opinions are still private. Publishing stays manual — setting a date does not open the board by itself.',
  adminRevealDateLabel: 'Public release date',
  adminRevealNoteTe: 'Message (Telugu)',
  adminRevealNoteEn: 'Message (English)',
  adminRevealNotePlaceholder: 'e.g. Within a few days — keep writing!',

  adminWritingHeading: 'Opinion writing',
  adminWritingNote:
    'When writing is closed the form is hidden and no new opinions can be sent. Opinions already on the board are kept.',
  adminWritingOpen: 'Writing is open',
  adminWritingClosed: 'Writing is closed',
  adminWritingClose: 'Stop accepting opinions',
  adminWritingReopen: 'Accept opinions again',

  adminIdentityHeading: "Writer's details",
  adminIdentityNote:
    'By default the form asks for nothing, so nobody can be identified. Switch a field on if you want it — "Optional" still accepts a blank answer.',
  adminAskName: 'Ask for the writer’s name',
  adminAskVillage: 'Ask for the writer’s village',
  adminAskOff: 'Do not ask',
  adminAskOptional: 'Optional',
  adminAskRequired: 'Required',
  adminIdentityCurrent: 'Currently asking for:',

  adminNomineesHeading: 'Candidates',
  adminAddNominee: 'Add a candidate',
  adminExpand: 'Edit',
  adminCollapse: 'Close',
  adminNoCandidates: 'No candidates have been added yet. Use the form above to add one.',

  adminOpinionsHeading: 'Opinions',
  adminGeneralHeading: 'Opinions about the election',
  adminGroupSarpanch: 'About the Sarpanch candidates',
  adminGroupWard: 'About the ward candidates',
  adminHide: 'Hide',
  adminUnhide: 'Unhide',
  adminDelete: 'Delete',
  adminConfirmDelete: 'Delete this opinion for good? This cannot be undone.',
  adminDeleteNominee: 'Delete',
  adminConfirmDeleteNominee:
    'Delete this candidate and every opinion written about them? This cannot be undone.',
  adminSave: 'Save',
  adminSaved: 'Saved',
  adminShowOnBoard: 'Show on the public board',
  adminOrderLabel: 'Order',
  adminNameEn: 'Name (English)',
  adminNameTe: 'Name (Telugu)',
  adminSymbolEn: 'Symbol (English)',
  adminSymbolTe: 'Symbol (Telugu)',
  adminAbout: 'About',
} as const;

export type StringKey = keyof typeof en;

const te: Record<StringKey, string> = {
  panchayat: 'కొండలవేరు గ్రామ పంచాయతీ',
  boardName: 'అభిప్రాయాల బోర్డు',
  villageList: 'బాదం · భగీరథిపురం అగ్రహారం · కొండలవేరు',
  langSwitch: 'English',
  langSwitchAria: 'Switch to English',

  aboutHeading: 'ఈ బోర్డు గురించి',

  collectingTitle: 'అభిప్రాయాలు సేకరిస్తున్నారు',

  publishedTitle: 'అభిప్రాయాలు ప్రచురించబడ్డాయి',
  publishedBody: 'ప్రతి అభ్యర్థి గురించి రాసిన అభిప్రాయాలను ఇప్పుడు అందరూ చదవవచ్చు.',

  writeTitle: 'మీ అభిప్రాయం రాయండి',
  writeIntro: 'నేరుగా, న్యాయంగా రాయండి. ఇది మీ ఊరి వారే చదువుతారు.',
  writingClosedTitle: 'అభిప్రాయాలు రాయడం ప్రస్తుతం మూసి ఉంది',
  writingClosedBody:
    'ఇప్పుడు కొత్త అభిప్రాయాలు పంపలేరు. కింద ఉన్న బోర్డును మాత్రం చదవవచ్చు.',
  chooseTopic: 'మీరు దేని గురించి రాయాలనుకుంటున్నారు?',
  chooseSarpanch: 'సర్పంచ్',
  chooseWard: 'వార్డు సభ్యులు',
  chooseGeneral: 'ఎన్నికల గురించి అభిప్రాయం',
  kindSarpanch: 'సర్పంచ్',
  kindWard: 'వార్డు సభ్యులు',
  kindWardMember: 'వార్డు సభ్యుడు',
  kindGeneral: 'ఎన్నికల గురించి అభిప్రాయం',

  wardPlaceholder: 'వార్డు ఎంచుకోండి…',
  villageFieldLabel: 'గ్రామం',
  chooseWardFirst: 'ముందు ఒక వార్డును ఎంచుకోండి.',
  nomineeLabel: 'అభ్యర్థి',
  nomineeHelp: 'మీరు ఏ అభ్యర్థి గురించి రాయాలనుకుంటున్నారో ఎంచుకోండి.',
  nomineePlaceholder: 'అభ్యర్థి ఎంచుకోండి…',
  noCandidatesForPost: 'ఇక్కడ ఇంకా అభ్యర్థుల పేర్లు చేర్చలేదు.',

  shareAboutPrefix: '',
  shareAboutSuffix: 'గురించి మీ అభిప్రాయాన్ని తెలియజేయండి',

  sarpanchLabel: 'సర్పంచ్',
  wardLabel: 'వార్డు',
  symbolLabel: 'గుర్తు',

  opinionLabel: 'మీ అభిప్రాయం',
  opinionPlaceholder: 'ఈ అభ్యర్థి గురించి మీ అభిప్రాయం రాయండి…',
  generalIntro: 'ఎన్నికల గురించి, ఊరి గురించి, లేదా మీరు చెప్పాలనుకున్న ఏదైనా విషయం గురించి రాయండి.',
  generalPlaceholder: 'మీరు చెప్పాలనుకున్నది రాయండి…',
  charsLeft: 'అక్షరాలు మిగిలాయి',

  nameLabel: 'మీ పేరు',
  namePlaceholder: 'ఉదా: రవి కుమార్',
  nameOptional: '(ఐచ్ఛికం)',
  villageLabel: 'మీ గ్రామం',
  villagePlaceholder: 'మీ గ్రామం ఎంచుకోండి…',
  villageOptional: '(ఐచ్ఛికం)',
  identityHint: 'ఖాళీగా వదిలేస్తే, అది లేకుండానే మీ అభిప్రాయం నమోదవుతుంది.',

  submit: 'పంపండి',
  submitting: 'పంపుతోంది…',

  thanksTitle: 'ధన్యవాదాలు',
  thanksBody: 'మీ అభిప్రాయం నమోదైంది.',
  thanksBodyHidden:
    'మీ అభిప్రాయం నమోదైంది. అభిప్రాయాలు ప్రచురించిన తర్వాత ఇది బోర్డులో కనిపిస్తుంది.',
  writeAnother: 'మరొకటి రాయండి',

  errChoosePost: 'దయచేసి ఒక వార్డు ఎంచుకోండి.',
  errChooseNominee: 'దయచేసి ఒక అభ్యర్థిని ఎంచుకోండి.',
  errBodyEmpty: 'దయచేసి మీ అభిప్రాయం రాయండి.',
  errBodyShort: 'ఇది చాలా చిన్నది — కొంచెం ఎక్కువ రాయండి.',
  errBodyLong: 'ఇది చాలా పొడవుగా ఉంది. 1200 అక్షరాల లోపు రాయండి.',
  errName: 'దయచేసి మీ పేరు రాయండి.',
  errVillage: 'దయచేసి మీ గ్రామం ఎంచుకోండి.',
  errRateLimited: 'మీరు చాలా వేగంగా పంపుతున్నారు. కొన్ని నిమిషాల తర్వాత ప్రయత్నించండి.',
  errGeneric: 'ఏదో తప్పు జరిగింది. దయచేసి మళ్ళీ ప్రయత్నించండి.',
  errClosed: 'అభిప్రాయాలు రాయడం ప్రస్తుతం మూసి ఉంది.',

  boardTitle: 'ప్రజలు ఏమి చెబుతున్నారు',
  boardIntro: 'ఇప్పటివరకు వచ్చిన అభిప్రాయాలు, విభాగం ప్రకారం.',
  tapToRead: 'ఏ విభాగంపై రాసిన అభిప్రాయాలను చదవాలంటే దానిపై నొక్కండి.',
  publicSoonTitle: 'అభిప్రాయాలు త్వరలో ప్రచురించబడతాయి',
  publicSoonBody:
    'అవి ఇప్పుడు సేకరిస్తున్నారు. బోర్డు తెరిచిన తర్వాత అందరూ చదవగలరు.',
  notPublicPopup: 'ప్రస్తుతం అభిప్రాయాలు బహిరంగంగా లేవు.',
  noOpinionsYet: 'ఈ అభ్యర్థి గురించి ఇంకా ఎవరూ రాయలేదు.',
  beFirst: 'మొదటిగా మీరు రాయండి.',
  noGeneralYet: 'ఇక్కడ ఇంకా ఎవరూ రాయలేదు.',
  nameNotGiven: 'పేరు తెలుపలేదు',
  opinionsCountOne: 'అభిప్రాయం',
  opinionsCountMany: 'అభిప్రాయాలు',

  countsTitle: 'వచ్చిన అభిప్రాయాలు',
  countOf: 'మొత్తం',
  submissionsSoFar: 'ఇప్పటివరకు నమోదైన అభిప్రాయాలు',
  revealOn: 'ప్రచురించబడింది',
  revealOff: 'ఇంకా ప్రచురించలేదు',
  releaseDateLabel: 'అభిప్రాయాలు ఈ తేదీన ప్రచురించబడతాయి',
  wardHeading: 'వార్డు',

  disclaimerTitle: 'గమనిక',
  disclaimer:
    'ఇది గ్రామస్తులు రాసిన వ్యక్తిగత అభిప్రాయాల బోర్డు. ఇది ప్రభుత్వ వెబ్‌సైట్ కాదు; రాష్ట్ర ఎన్నికల సంఘంతో గానీ గ్రామ పంచాయతీ కార్యాలయంతో గానీ దీనికి ఎటువంటి సంబంధం లేదు. ఇక్కడ ఉన్న ప్రతి అభిప్రాయం రాసిన వారి వ్యక్తిగత అభిప్రాయం మాత్రమే, మరియు ఇక్కడి సంఖ్య ఓట్ల లెక్క కాదు.',
  pollingLine: 'పోలింగ్:',
  countingLine: 'లెక్కింపు:',
  pollingDate: '2 డిసెంబర్ 2026, ఉదయం 7 నుండి మధ్యాహ్నం 1 వరకు',
  countingDate: '2 డిసెంబర్ 2026, మధ్యాహ్నం 2 నుండి',

  adminTitle: 'పరిపాలకుడు',
  adminLogin: 'ప్రవేశించండి',
  adminPassword: 'పాస్‌వర్డ్',
  adminWrongPassword: 'ఆ పాస్‌వర్డ్ సరిగ్గా లేదు.',
  adminLogout: 'లాగ్ అవుట్',
  adminBackToBoard: 'బోర్డు చూడండి',

  adminRevealHeading: 'ప్రచురణ నియంత్రణ',
  adminRevealOn: 'అభిప్రాయాలు బహిరంగంగా ఉన్నాయి',
  adminRevealOff: 'అభిప్రాయాలు ప్రైవేట్‌గా ఉన్నాయి',
  adminRevealToggleToPublic: 'అభిప్రాయాలు బహిరంగం చేయండి',
  adminRevealToggleToPrivate: 'అభిప్రాయాలు మళ్ళీ దాచండి',
  adminRevealWarning:
    'బహిరంగం చేసిన వెంటనే ప్రతి అభిప్రాయం అందరికీ కనిపిస్తుంది. తర్వాత కూడా ఒక్కొక్కటిగా దాచవచ్చు లేదా తొలగించవచ్చు.',
  adminVisible: 'కనిపిస్తున్నవి',
  adminHidden: 'దాచినవి',

  adminRevealScheduleHeading: 'ప్రచురణ షెడ్యూల్',
  adminRevealScheduleNote:
    'ప్రచురించాలనుకుంటున్న తేదీని, ఒక చిన్న సందేశాన్ని ఐచ్ఛికంగా నమోదు చేయండి. అభిప్రాయాలు ప్రైవేట్‌గా ఉన్నప్పుడు ఇవి బోర్డులో కనిపిస్తాయి. ప్రచురణ మాత్రం మీ చేతిలోనే ఉంటుంది — తేదీ పెట్టడం వల్ల బోర్డు దానంతట అది తెరవదు.',
  adminRevealDateLabel: 'ప్రచురణ తేదీ',
  adminRevealNoteTe: 'సందేశం (తెలుగు)',
  adminRevealNoteEn: 'సందేశం (ఇంగ్లీష్)',
  adminRevealNotePlaceholder: 'ఉదా: ఇంకా కొన్ని రోజుల్లో — రాయడం కొనసాగించండి!',

  adminWritingHeading: 'అభిప్రాయాలు రాయడం',
  adminWritingNote:
    'రాయడం మూసివేసినప్పుడు ఫారమ్ కనిపించదు, కొత్త అభిప్రాయాలు పంపలేరు. ఇప్పటికే బోర్డులో ఉన్న అభిప్రాయాలు అలాగే ఉంటాయి.',
  adminWritingOpen: 'రాయడం తెరిచి ఉంది',
  adminWritingClosed: 'రాయడం మూసి ఉంది',
  adminWritingClose: 'అభిప్రాయాలు ఆపండి',
  adminWritingReopen: 'మళ్ళీ అభిప్రాయాలు తీసుకోండి',

  adminIdentityHeading: 'రాసిన వారి వివరాలు',
  adminIdentityNote:
    'మొదట ఏ వివరాలు అడగబడవు — ఎవరూ గుర్తించబడరు. కావాలంటే ఏదైనా ఫీల్డ్ ఆన్ చేయండి. "ఐచ్ఛికం" అంటే ఖాళీగా వదిలినా సరిపోతుంది.',
  adminAskName: 'రాసిన వారి పేరు అడగాలా',
  adminAskVillage: 'రాసిన వారి గ్రామం అడగాలా',
  adminAskOff: 'అడగవద్దు',
  adminAskOptional: 'ఐచ్ఛికం',
  adminAskRequired: 'తప్పనిసరి',
  adminIdentityCurrent: 'ప్రస్తుతం అడుగుతున్నది:',

  adminNomineesHeading: 'అభ్యర్థులు',
  adminAddNominee: 'అభ్యర్థిని చేర్చండి',
  adminExpand: 'మార్చండి',
  adminCollapse: 'మూసివేయండి',
  adminNoCandidates: 'ఇంకా అభ్యర్థులను చేర్చలేదు. పైన ఉన్న ఫారమ్‌తో చేర్చండి.',

  adminOpinionsHeading: 'అభిప్రాయాలు',
  adminGeneralHeading: 'ఎన్నికల గురించి అభిప్రాయాలు',
  adminGroupSarpanch: 'సర్పంచ్ అభ్యర్థుల గురించి',
  adminGroupWard: 'వార్డు అభ్యర్థుల గురించి',
  adminHide: 'దాచండి',
  adminUnhide: 'చూపించండి',
  adminDelete: 'తొలగించండి',
  adminConfirmDelete: 'ఈ అభిప్రాయాన్ని శాశ్వతంగా తొలగించాలా? ఇది వెనక్కి తీసుకోలేరు.',
  adminDeleteNominee: 'తొలగించండి',
  adminConfirmDeleteNominee:
    'ఈ అభ్యర్థిని, వారి గురించి రాసిన అన్ని అభిప్రాయాలను తొలగించాలా? ఇది వెనక్కి తీసుకోలేరు.',
  adminSave: 'భద్రపరచండి',
  adminSaved: 'భద్రపరచబడింది',
  adminShowOnBoard: 'బహిరంగ బోర్డులో చూపించండి',
  adminOrderLabel: 'క్రమం',
  adminNameEn: 'పేరు (ఇంగ్లీష్)',
  adminNameTe: 'పేరు (తెలుగు)',
  adminSymbolEn: 'గుర్తు (ఇంగ్లీష్)',
  adminSymbolTe: 'గుర్తు (తెలుగు)',
  adminAbout: 'గురించి',
};

export const dictionaries: Record<Lang, Record<StringKey, string>> = { te, en };

/** Returns the string table for a language. */
export function t(lang: Lang): Record<StringKey, string> {
  return dictionaries[lang];
}

/** Picks the Telugu or English field off a DB row, falling back gracefully. */
export function pick(
  row: { name_te?: string | null; name_en?: string | null },
  lang: Lang,
): string {
  if (lang === 'te') return row.name_te?.trim() || row.name_en?.trim() || '';
  return row.name_en?.trim() || row.name_te?.trim() || '';
}

/** Picks the Telugu or English label off a post row. */
export function postLabel(
  post: { label_te: string; label_en: string },
  lang: Lang,
): string {
  return lang === 'te' ? post.label_te : post.label_en;
}

/** Label for an "ask" setting, for display in the admin panel. */
export function askLevelLabel(level: AskLevel, s: Record<StringKey, string>): string {
  if (level === 'required') return s.adminAskRequired;
  if (level === 'optional') return s.adminAskOptional;
  return s.adminAskOff;
}
