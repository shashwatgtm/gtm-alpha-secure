                                              // Avoid loading the full notes when scoring.

// Shared by EPIC scoring, the challenge parser, MCP choices and regional notes.
// Recognizing a market does not establish that it has sourced country guidance.
export const COUNTRY_SEEDS                                 = [
  ["india","IN",["India","Bharat","Indian market"]],
  ["southeast-asia","SG",["Singapore"]],
  ["southeast-asia","ID",["Indonesia"]],
  ["southeast-asia","MY",["Malaysia"]],
  ["southeast-asia","PH",["Philippines","the Philippines"]],
  ["middle-east","AE",["United Arab Emirates","UAE"]],
  ["middle-east","SA",["Saudi Arabia","Kingdom of Saudi Arabia","KSA","Saudi"]],
  ["middle-east","QA",["Qatar"]],
  ["middle-east","BH",["Bahrain"]],
  ["middle-east","OM",["Oman"]],
  ["middle-east","KW",["Kuwait"]],
  ["middle-east","EG",["Egypt"]],
  ["middle-east","MA",["Morocco"]],
  ["middle-east","NG",["Nigeria"]],
  ["middle-east","KE",["Kenya"]],
  ["uk","GB",["United Kingdom","UK","Britain","Great Britain","England","Scotland","Wales","Northern Ireland"]],
  ["western-europe","AT",["Austria","Österreich"]],
  ["western-europe","BE",["Belgium","Belgique","België"]],
  ["western-europe","FR",["France"]],
  ["western-europe","DE",["Germany","Deutschland","German market"]],
  ["western-europe","LU",["Luxembourg"]],
  ["western-europe","NL",["Netherlands","Nederland","Holland"]],
  ["western-europe","CH",["Switzerland","Schweiz","Suisse","Svizzera"]],
  ["western-europe","ES",["Spain","España"]],
  ["western-europe","IT",["Italy","Italia"]],
  ["western-europe","PT",["Portugal"]],
  ["western-europe","GR",["Greece","Hellenic Republic"]],
  ["western-europe","FI",["Finland","Suomi"]],
  ["western-europe","SE",["Sweden","Sverige"]],
  ["western-europe","NO",["Norway","Norge"]],
  ["north-america","US",["United States","United States of America","USA","US"]],
  ["middle-east","TN",["Tunisia"]],
  ["middle-east","DZ",["Algeria"]],
];

// Owner scope 5 Nov 2026: these countries are outside the six regions. They stay recognisable as places so lists, denials
// and past markets parse as before, but they never select a region or notes. Canada (QA3, owner decision of 25 Dec 2026) is
// listed here only so the notes reader gives it no United States note; for scores and choices it is read as the United States
// and Canada region (see COVERED_WITHOUT_NOTES below).
// QA review m1 (25 Dec 2026): Canadian provinces, territories and major cities, read like Toronto, so "Ontario and Texas" or
// "Vancouver" gives the United States and Canada region. Names shared with a United States place are left out (for
// example London, Hamilton, Victoria, Windsor, Waterloo).
export const CANADA_PLACES         =['Toronto','Ontario','Quebec','Québec','British Columbia','Alberta','Manitoba','Saskatchewan',
 'Nova Scotia','New Brunswick','Newfoundland and Labrador','Newfoundland','Prince Edward Island','Yukon','Northwest Territories','Nunavut',
 'Vancouver','Montreal','Montréal','Calgary','Ottawa','Edmonton','Winnipeg','Quebec City','Québec City','Halifax','Mississauga'];
export const OUT_OF_SCOPE                                      =[
 ['north-america','CA',['Canada','Canadian'],CANADA_PLACES],
 ['north-america','MX',['Mexico','México'],['Mexico City','Ciudad de México','Monterrey','Guadalajara']],
 ['southeast-asia','TH',['Thailand'],['Bangkok']],['southeast-asia','VN',['Vietnam','Viet Nam'],['Hanoi','Ho Chi Minh City']],
 ['southeast-asia','BN',['Brunei','Brunei Darussalam'],['Bandar Seri Begawan']],['southeast-asia','KH',['Cambodia'],['Phnom Penh']],
 ['southeast-asia','LA',['Laos','Lao PDR'],['Vientiane']],['southeast-asia','MM',['Myanmar'],['Yangon','Naypyidaw']],
 ['southeast-asia','TL',['Timor Leste','Timor-Leste','East Timor'],['Dili']],
 ['western-europe','LI',['Liechtenstein'],['Vaduz']],['western-europe','MC',['Monaco'],[]]
];
// Other countries a seller commonly names. Only unambiguous names are listed; they never select a region.
export const OUTSIDE                    =[
 ['CN',['China']],['JP',['Japan']],['KR',['South Korea']],['AU',['Australia']],['NZ',['New Zealand']],['BR',['Brazil']],['AR',['Argentina']],['CO',['Colombia']],
 ['GH',['Ghana']],['ET',['Ethiopia']],['TZ',['Tanzania']],['UG',['Uganda']],['RW',['Rwanda']],
 ['RU',['Russia']],['CL',['Chile']],['PE',['Peru']],['ZA',['South Africa']],['IL',['Israel']],['IE',['Ireland']],['DK',['Denmark']],['PL',['Poland']],
 ['CZ',['Czechia','Czech Republic']],['HU',['Hungary']],['RO',['Romania']],['IS',['Iceland']],['EE',['Estonia']],['LV',['Latvia']],['LT',['Lithuania']],
 ['PK',['Pakistan']],['BD',['Bangladesh']],['LK',['Sri Lanka']],['NP',['Nepal']],['HK',['Hong Kong']],['TW',['Taiwan']],['UA',['Ukraine']]
];

// Broad regions carry no implied country. The notes ask for a specific market.
export const BROAD_MARKETS                         = [
  ['middle-east', ['Middle East', 'Gulf', 'GCC', 'MENA', 'MEA', 'North Africa', 'Africa', 'East Africa', 'West Africa', 'Middle East and Africa']],
  ['western-europe', ['Western Europe', 'Benelux', 'DACH', 'Nordics', 'Nordic']],
  ['southeast-asia', ['Southeast Asia', 'South East Asia', 'ASEAN']],
  ['north-america', ['North America']]
];
export const OUTSIDE_MARKETS = [
  'Central Europe', 'Eastern Europe', 'Central and Eastern Europe', 'CEE', 'Central Asia',
  'Latin America', 'LATAM', 'South America', 'Central America', 'Americas', 'ANZ',
  'Sub Saharan Africa', 'Southern Africa', 'Central Africa'
];

const codes                          = {
  india: 'india', 'southeast-asia': 'southeast_asia', 'middle-east': 'middle_east_africa',
  'north-america': 'united_states', uk: 'united_kingdom', 'western-europe': 'western_europe'
};
const names = new Map               ();
function add(code       , values         ) {
  for (const value of values) names.set(value.toLowerCase().replaceAll('-', ' '), code);
}
for (const [region, , values] of COUNTRY_SEEDS) add(codes[region], values);
for (const [region, values] of BROAD_MARKETS) add(codes[region], values);
for (const [, , values, cities] of OUT_OF_SCOPE) add('other', [...values, ...cities]);
for (const [, values] of OUTSIDE) add('other', values);
add('other', [...OUTSIDE_MARKETS, 'Korea']);
// QA3 (25 Dec 2026): the owner's buyer regions list "United States and Canada". Canada is read as that one region for scores
// and choices. It has no sourced country notes yet, and a United States note is never presented as a Canadian one.
export const COVERED_WITHOUT_NOTES           = ['CA'];
add('united_states', ['Canada', 'Canadian', ...CANADA_PLACES]);
// Legacy score aliases are broader than the named countries eligible for notes.
add('western_europe', ['Europe', 'European Union', 'EU', 'EEA']);
add('southeast_asia', ['Asia', 'Asia Pacific', 'APAC', 'SEA']);
add('united_states', ['America']);
add('middle_east_africa', ['Emirates', 'Abu Dhabi', 'Dubai']);
add('unknown', ['South Asia']);

// Match the full place first. South Africa is not Africa, and Northern Ireland
// is not Ireland. Collect every served market before considering outside ones.
const alternatives = [...names.keys()].sort((a,b) => b.length - a.length).join('|');
const places = new RegExp('(?<![\\p{L}\\p{N}])(' + alternatives + ')(?![\\p{L}\\p{N}])', 'giu');
export function normalizePlaces(input       )        {
  return input.replace(/\bU\.S\.(?:A\.)?/g, 'US').replace(/\bU\.K\./gi, 'UK').replace(/[_\s-]+/g, ' ');
}

// A structured choice must be a complete name, never a free text substring.
export function marketChoice(input       )             {
  const code = names.get(normalizePlaces(input).trim().toLowerCase());
  return code && code !== 'unknown' ? code : null;
}

export function placeMatches(text       ) {
  return text.matchAll(places);
}

export function marketCode(text       )             {
  const served = new Set        ();
  let outside = false;
  for (const match of placeMatches(normalizePlaces(text))) {
    const code = names.get(match[0].toLowerCase());
    if (code === 'other') outside = true;
    else if (code && code !== 'unknown') served.add(code);
  }
  if (!served.size) return outside ? 'other' : null;
  if (served.size === 1) return [...served][0];
  return [...served].every(r => ['united_states','united_kingdom','western_europe'].includes(r))
    ? 'us_uk_western_europe' : 'global';
}
