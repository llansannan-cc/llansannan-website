// Welsh addresses for every page.
//
// English pages live at their normal address (/meetings/minutes/) and the Welsh
// copy lives under /cy/ with Welsh words in the address (/cy/cyfarfodydd/cofnodion/).
// This is a plain word-for-word table: each part of an address is swapped for its
// Welsh equivalent. A part with no entry is left as it is (and the build prints a
// warning), so adding a new page can never break anything - it just needs a line
// here to get a Welsh address.
//
// Used by the page layout (language switch + hreflang) and by
// scripts/build-languages.mjs (which writes the /cy/ pages, links and sitemap).

export const WELSH_SLUGS = {
  // The Council
  'the-council': 'y-cyngor',
  'what-we-do': 'beth-rydym-yn-ei-wneud',
  'what-we-spend': 'beth-rydym-yn-ei-wario',
  'financial-contribution': 'eich-cyfraniad-ariannol',
  'annual-return': 'ffurflen-flynyddol',
  'grants': 'grantiau',
  'clerk': 'clerc',
  'become-a-councillor': 'dod-yn-gynghorydd',
  'complaints': 'cwynion',
  // Councillors
  'councillors': 'cynghorwyr',
  'ward-map': 'map-wardiau',
  'ward-profiles': 'proffiliau-wardiau',
  'interests': 'datganiadau-diddordeb',
  'payments': 'taliadau',
  // Meetings
  'meetings': 'cyfarfodydd',
  'agendas': 'agendau',
  'minutes': 'cofnodion',
  'attending': 'mynychu-cyfarfodydd',
  'calendar': 'calendr',
  // Documents
  'documents': 'dogfennau',
  'standing-orders': 'rheolau-sefydlog',
  'financial-regulations': 'rheoliadau-ariannol',
  'code-of-conduct': 'cod-ymddygiad',
  'nolan-principles': 'egwyddorion-nolan',
  'biodiversity': 'bioamrywiaeth',
  'social-media': 'cyfryngau-cymdeithasol',
  'publication-scheme': 'cynllun-cyhoeddi',
  'archive': 'archif',
  // Llansannan
  'llansannan': 'llansannan',
  'local-services': 'gwasanaethau-lleol',
  'az': 'a-z',
  'business': 'busnesau-a-grwpiau',
  'history': 'hanes',
  'gallery': 'oriel',
  // Other
  'news': 'newyddion',
  'planning': 'cynllunio',
  'contact': 'cyswllt',
  'useful-links': 'dolenni-defnyddiol',
  'accessibility': 'hygyrchedd',
  'privacy': 'preifatrwydd',
  'terms': 'telerau',
  'search': 'chwilio',
  'sitemap': 'map-y-safle',
};

/** The parts of an address that have no Welsh entry (so the build can warn). */
export function unmappedParts(route) {
  return route.split('/').filter(Boolean).filter(seg => !(seg in WELSH_SLUGS));
}

/** '/the-council/clerk/' -> '/cy/y-cyngor/clerc/'   and   '/' -> '/cy/' */
export function cyPath(route) {
  const segs = route.split('/').filter(Boolean).map(seg => WELSH_SLUGS[seg] ?? seg);
  return `/cy/${segs.join('/')}${segs.length ? '/' : ''}`;
}
