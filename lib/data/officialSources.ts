export interface OfficialLink {
  label: string;
  url: string;
  kind:
    | 'central_bank'
    | 'government'
    | 'head_of_state'
    | 'head_of_gov'
    | 'statistics'
    | 'data_portal'
    | 'treaty';
}

export interface CountryInstitutionalRecord {
  iso3: string;
  roleSummary: string;
  centralBankName: string;
  centralBankUrl: string;
  governmentUrl: string;
  headOfStateOfficeUrl?: string;
  headOfGovOfficeUrl?: string;
  wikipediaTitle: string;
  extraPortals: OfficialLink[];
}

export interface RegionalBlocRecord {
  id: string;
  name: string;
  shortName: string;
  headquarters: string;
  macroIso3?: string;
  primaryCurrency?: string;
  summary: string;
  memberIso3s: string[];
  memberCurrencies: string[];
  officialLinks: OfficialLink[];
}

export interface GlobalInstitutionRecord {
  id: string;
  name: string;
  shortName: string;
  headquarters: string;
  mandate: string;
  borderlessIntegration: string;
  officialLinks: OfficialLink[];
}

export interface MapOverlayZone {
  id: string;
  shortName: string;
  name: string;
  category: 'bloc' | 'currency_zone';
  currencyLabel: string;
  description: string;
  fillColor: string;
  strokeColor: string;
  swatchClass: string;
  focusLat: number;
  focusLng: number;
  focusAltitude: number;
  zoom2D: number;
  memberIso3s: string[];
}

export const MAJOR_POWER_ISO3S = [
  'IND',
  'USA',
  'EUU',
  'CHN',
  'GBR',
  'JPN',
  'DEU',
  'FRA',
  'BRA',
] as const;

export const COUNTRY_INSTITUTIONAL_REGISTRY: Record<string, CountryInstitutionalRecord> = {
  IND: {
    iso3: 'IND',
    roleSummary: 'Major Indo-Pacific economy, G20, BRICS+, and Quad member',
    centralBankName: 'Reserve Bank of India (RBI)',
    centralBankUrl: 'https://www.rbi.org.in/',
    governmentUrl: 'https://www.india.gov.in/',
    headOfStateOfficeUrl: 'https://presidentofindia.gov.in/',
    headOfGovOfficeUrl: 'https://www.pmindia.gov.in/',
    wikipediaTitle: 'India',
    extraPortals: [
      { label: 'Reserve Bank of India', url: 'https://www.rbi.org.in/', kind: 'central_bank' },
      { label: 'RBI Data Portal (DBIE)', url: 'https://data.rbi.org.in/', kind: 'data_portal' },
      { label: 'PM India', url: 'https://www.pmindia.gov.in/', kind: 'head_of_gov' },
      { label: 'Ministry of Finance', url: 'https://finmin.nic.in/', kind: 'government' },
      { label: 'MoSPI Statistics', url: 'https://www.mospi.gov.in/', kind: 'statistics' },
    ],
  },
  USA: {
    iso3: 'USA',
    roleSummary: 'Global reserve currency issuer (USD), G7, G20, and Quad member',
    centralBankName: 'Federal Reserve System',
    centralBankUrl: 'https://www.federalreserve.gov/',
    governmentUrl: 'https://www.usa.gov/',
    headOfStateOfficeUrl: 'https://www.whitehouse.gov/',
    headOfGovOfficeUrl: 'https://www.whitehouse.gov/',
    wikipediaTitle: 'United States',
    extraPortals: [
      { label: 'Federal Reserve', url: 'https://www.federalreserve.gov/', kind: 'central_bank' },
      { label: 'FRED Economic Data', url: 'https://fred.stlouisfed.org/', kind: 'data_portal' },
      { label: 'U.S. Treasury Fiscal Data', url: 'https://fiscaldata.treasury.gov/', kind: 'statistics' },
      { label: 'White House', url: 'https://www.whitehouse.gov/', kind: 'head_of_state' },
      { label: 'BEA Accounts', url: 'https://www.bea.gov/', kind: 'statistics' },
    ],
  },
  EUU: {
    iso3: 'EUU',
    roleSummary: 'European single market & Eurozone monetary anchor (EUR)',
    centralBankName: 'European Central Bank (ECB)',
    centralBankUrl: 'https://www.ecb.europa.eu/',
    governmentUrl: 'https://european-union.europa.eu/',
    headOfStateOfficeUrl: 'https://www.consilium.europa.eu/',
    headOfGovOfficeUrl: 'https://commission.europa.eu/',
    wikipediaTitle: 'European Union',
    extraPortals: [
      { label: 'European Central Bank', url: 'https://www.ecb.europa.eu/', kind: 'central_bank' },
      { label: 'ECB Data Portal', url: 'https://data.ecb.europa.eu/', kind: 'data_portal' },
      { label: 'Eurostat', url: 'https://ec.europa.eu/eurostat', kind: 'statistics' },
      { label: 'European Union Portal', url: 'https://european-union.europa.eu/', kind: 'government' },
    ],
  },
  CHN: {
    iso3: 'CHN',
    roleSummary: 'Major manufacturing & trade hub, G20 and BRICS+ member',
    centralBankName: "People's Bank of China (PBOC)",
    centralBankUrl: 'https://www.pbc.gov.cn/',
    governmentUrl: 'https://english.www.gov.cn/',
    wikipediaTitle: 'China',
    extraPortals: [
      { label: "People's Bank of China", url: 'https://www.pbc.gov.cn/', kind: 'central_bank' },
      { label: 'State Council Portal', url: 'https://english.www.gov.cn/', kind: 'government' },
      { label: 'National Bureau of Statistics', url: 'https://www.stats.gov.cn/english/', kind: 'statistics' },
    ],
  },
  GBR: {
    iso3: 'GBR',
    roleSummary: 'Sterling financial center (GBP), G7 & G20 member',
    centralBankName: 'Bank of England',
    centralBankUrl: 'https://www.bankofengland.co.uk/',
    governmentUrl: 'https://www.gov.uk/',
    headOfStateOfficeUrl: 'https://www.royal.uk/',
    headOfGovOfficeUrl: 'https://www.gov.uk/government/organisations/prime-ministers-office-10-downing-street',
    wikipediaTitle: 'United Kingdom',
    extraPortals: [
      { label: 'Bank of England', url: 'https://www.bankofengland.co.uk/', kind: 'central_bank' },
      { label: 'ONS Statistics', url: 'https://www.ons.gov.uk/', kind: 'statistics' },
      { label: 'GOV.UK', url: 'https://www.gov.uk/', kind: 'government' },
    ],
  },
  JPN: {
    iso3: 'JPN',
    roleSummary: 'East Asian FX & bond anchor (JPY), G7, G20 & Quad member',
    centralBankName: 'Bank of Japan (BoJ)',
    centralBankUrl: 'https://www.boj.or.jp/en/',
    governmentUrl: 'https://japan.kantei.go.jp/',
    headOfStateOfficeUrl: 'https://www.kunaicho.go.jp/eindex.html',
    headOfGovOfficeUrl: 'https://japan.kantei.go.jp/',
    wikipediaTitle: 'Japan',
    extraPortals: [
      { label: 'Bank of Japan', url: 'https://www.boj.or.jp/en/', kind: 'central_bank' },
      { label: 'e-Stat Japan', url: 'https://www.e-stat.go.jp/en', kind: 'statistics' },
      { label: 'Prime Minister Office', url: 'https://japan.kantei.go.jp/', kind: 'head_of_gov' },
    ],
  },
  DEU: {
    iso3: 'DEU',
    roleSummary: 'Largest EU national economy, Eurosystem core, G7 & G20 member',
    centralBankName: 'Deutsche Bundesbank',
    centralBankUrl: 'https://www.bundesbank.de/en',
    governmentUrl: 'https://www.bundesregierung.de/breg-en',
    headOfStateOfficeUrl: 'https://www.bundespraesident.de/EN/',
    headOfGovOfficeUrl: 'https://www.bundeskanzler.de/bk-en',
    wikipediaTitle: 'Germany',
    extraPortals: [
      { label: 'Deutsche Bundesbank', url: 'https://www.bundesbank.de/en', kind: 'central_bank' },
      { label: 'Destatis Statistics', url: 'https://www.destatis.de/EN/', kind: 'statistics' },
      { label: 'Federal Government', url: 'https://www.bundesregierung.de/breg-en', kind: 'government' },
    ],
  },
  FRA: {
    iso3: 'FRA',
    roleSummary: 'Eurozone core economy, UNSC permanent member, G7 & G20',
    centralBankName: 'Banque de France',
    centralBankUrl: 'https://www.banque-france.fr/en',
    governmentUrl: 'https://www.gouvernement.fr/en',
    headOfStateOfficeUrl: 'https://www.elysee.fr/en',
    wikipediaTitle: 'France',
    extraPortals: [
      { label: 'Banque de France', url: 'https://www.banque-france.fr/en', kind: 'central_bank' },
      { label: 'INSEE Statistics', url: 'https://www.insee.fr/en/', kind: 'statistics' },
      { label: 'Elysee Presidency', url: 'https://www.elysee.fr/en', kind: 'head_of_state' },
    ],
  },
  BRA: {
    iso3: 'BRA',
    roleSummary: 'Largest Latin American economy, G20 & BRICS+ member',
    centralBankName: 'Banco Central do Brasil',
    centralBankUrl: 'https://www.bcb.gov.br/en',
    governmentUrl: 'https://www.gov.br/',
    wikipediaTitle: 'Brazil',
    extraPortals: [
      { label: 'Banco Central do Brasil', url: 'https://www.bcb.gov.br/en', kind: 'central_bank' },
      { label: 'IBGE Statistics', url: 'https://www.ibge.gov.br/en/', kind: 'statistics' },
      { label: 'Gov.br Portal', url: 'https://www.gov.br/', kind: 'government' },
    ],
  },
  RUS: {
    iso3: 'RUS',
    roleSummary: 'Eurasian commodity economy, G20 & BRICS member',
    centralBankName: 'Bank of Russia',
    centralBankUrl: 'https://www.cbr.ru/eng/',
    governmentUrl: 'http://government.ru/en/',
    headOfStateOfficeUrl: 'http://en.kremlin.ru/',
    wikipediaTitle: 'Russia',
    extraPortals: [
      { label: 'Bank of Russia', url: 'https://www.cbr.ru/eng/', kind: 'central_bank' },
      { label: 'Government Portal', url: 'http://government.ru/en/', kind: 'government' },
    ],
  },
  ARE: {
    iso3: 'ARE',
    roleSummary: 'Gulf financial & trade hub (AED USD-pegged), BRICS+ member',
    centralBankName: 'Central Bank of the UAE',
    centralBankUrl: 'https://www.centralbank.ae/en/',
    governmentUrl: 'https://u.ae/en',
    wikipediaTitle: 'United Arab Emirates',
    extraPortals: [
      { label: 'Central Bank of UAE', url: 'https://www.centralbank.ae/en/', kind: 'central_bank' },
      { label: 'UAE Government Portal', url: 'https://u.ae/en', kind: 'government' },
    ],
  },
  SAU: {
    iso3: 'SAU',
    roleSummary: 'Energy & sovereign capital hub (SAR USD-pegged), G20 member',
    centralBankName: 'Saudi Central Bank (SAMA)',
    centralBankUrl: 'https://www.sama.gov.sa/en-us/',
    governmentUrl: 'https://www.my.gov.sa/',
    wikipediaTitle: 'Saudi Arabia',
    extraPortals: [
      { label: 'Saudi Central Bank', url: 'https://www.sama.gov.sa/en-us/', kind: 'central_bank' },
      { label: 'GASTAT Statistics', url: 'https://www.stats.gov.sa/en', kind: 'statistics' },
    ],
  },
  AUS: {
    iso3: 'AUS',
    roleSummary: 'Commodity & Asia-Pacific currency (AUD), G20 & Quad member',
    centralBankName: 'Reserve Bank of Australia (RBA)',
    centralBankUrl: 'https://www.rba.gov.au/',
    governmentUrl: 'https://www.australia.gov.au/',
    wikipediaTitle: 'Australia',
    extraPortals: [
      { label: 'Reserve Bank of Australia', url: 'https://www.rba.gov.au/', kind: 'central_bank' },
      { label: 'ABS Statistics', url: 'https://www.abs.gov.au/', kind: 'statistics' },
    ],
  },
  KOR: {
    iso3: 'KOR',
    roleSummary: 'Semiconductor & industrial exporter (KRW), G20 member',
    centralBankName: 'Bank of Korea',
    centralBankUrl: 'https://www.bok.or.kr/eng/',
    governmentUrl: 'https://www.korea.net/',
    wikipediaTitle: 'South Korea',
    extraPortals: [
      { label: 'Bank of Korea', url: 'https://www.bok.or.kr/eng/', kind: 'central_bank' },
      { label: 'KOSTAT Statistics', url: 'https://kostat.go.kr/ansk/', kind: 'statistics' },
    ],
  },
  CAN: {
    iso3: 'CAN',
    roleSummary: 'North American resource & G7/G20 economy (CAD)',
    centralBankName: 'Bank of Canada',
    centralBankUrl: 'https://www.bankofcanada.ca/',
    governmentUrl: 'https://www.canada.ca/en.html',
    wikipediaTitle: 'Canada',
    extraPortals: [
      { label: 'Bank of Canada', url: 'https://www.bankofcanada.ca/', kind: 'central_bank' },
      { label: 'Statistics Canada', url: 'https://www.statcan.gc.ca/', kind: 'statistics' },
    ],
  },
  IDN: {
    iso3: 'IDN',
    roleSummary: 'Largest ASEAN economy (IDR), G20 member',
    centralBankName: 'Bank Indonesia',
    centralBankUrl: 'https://www.bi.go.id/en/',
    governmentUrl: 'https://indonesia.go.id/',
    wikipediaTitle: 'Indonesia',
    extraPortals: [
      { label: 'Bank Indonesia', url: 'https://www.bi.go.id/en/', kind: 'central_bank' },
      { label: 'BPS Statistics', url: 'https://www.bps.go.id/en', kind: 'statistics' },
    ],
  },
  SGP: {
    iso3: 'SGP',
    roleSummary: 'ASEAN FX & clearing hub (SGD)',
    centralBankName: 'Monetary Authority of Singapore (MAS)',
    centralBankUrl: 'https://www.mas.gov.sg/',
    governmentUrl: 'https://www.gov.sg/',
    wikipediaTitle: 'Singapore',
    extraPortals: [
      { label: 'Monetary Authority of Singapore', url: 'https://www.mas.gov.sg/', kind: 'central_bank' },
      { label: 'SingStat', url: 'https://www.singstat.gov.sg/', kind: 'statistics' },
    ],
  },
  ZAF: {
    iso3: 'ZAF',
    roleSummary: 'African industrial & FX anchor (ZAR), G20 & BRICS member',
    centralBankName: 'South African Reserve Bank',
    centralBankUrl: 'https://www.resbank.co.za/',
    governmentUrl: 'https://www.gov.za/',
    wikipediaTitle: 'South Africa',
    extraPortals: [
      { label: 'SA Reserve Bank', url: 'https://www.resbank.co.za/', kind: 'central_bank' },
      { label: 'Stats SA', url: 'https://www.statssa.gov.za/', kind: 'statistics' },
    ],
  },
  AFG: {
    iso3: 'AFG',
    roleSummary: 'Central-South Asian economy (AFN)',
    centralBankName: 'Da Afghanistan Bank',
    centralBankUrl: 'https://www.dab.gov.af/',
    governmentUrl: 'https://en.wikipedia.org/wiki/Afghanistan',
    wikipediaTitle: 'Afghanistan',
    extraPortals: [
      { label: 'Da Afghanistan Bank', url: 'https://www.dab.gov.af/', kind: 'central_bank' },
    ],
  },
};

export const EU_MEMBER_ISO3S = [
  'AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'CZE', 'DNK', 'EST', 'FIN',
  'FRA', 'DEU', 'GRC', 'HUN', 'IRL', 'ITA', 'LVA', 'LTU', 'LUX',
  'MLT', 'NLD', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE',
];

export const AU_MEMBER_ISO3S = [
  'DZA', 'AGO', 'BEN', 'BWA', 'BFA', 'BDI', 'CPV', 'CMR', 'CAF',
  'TCD', 'COM', 'COG', 'COD', 'CIV', 'DJI', 'EGY', 'GNQ', 'ERI',
  'SWZ', 'ETH', 'GAB', 'GMB', 'GHA', 'GIN', 'GNB', 'KEN', 'LSO',
  'LBR', 'LBY', 'MDG', 'MWI', 'MLI', 'MRT', 'MUS', 'MAR', 'MOZ',
  'NAM', 'NER', 'NGA', 'RWA', 'STP', 'SEN', 'SYC', 'SLE', 'SOM',
  'ZAF', 'SSD', 'SDN', 'TZA', 'TGO', 'TUN', 'UGA', 'ZMB', 'ZWE',
];

export const EUROZONE_ISO3S = [
  'AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'EST', 'FIN', 'FRA', 'DEU', 'GRC',
  'IRL', 'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NLD', 'PRT', 'SVK', 'SVN', 'ESP',
];

export const CFA_FRANC_ISO3S = [
  'BEN', 'BFA', 'CIV', 'GNB', 'MLI', 'NER', 'SEN', 'TGO',
  'CMR', 'CAF', 'TCD', 'COG', 'GNQ', 'GAB',
];

export const GCC_ISO3S = ['ARE', 'BHR', 'KWT', 'OMN', 'QAT', 'SAU'];

export const REGIONAL_BLOCS: RegionalBlocRecord[] = [
  {
    id: 'EU',
    name: 'European Union',
    shortName: 'EU',
    headquarters: 'Brussels & Frankfurt',
    macroIso3: 'EUU',
    primaryCurrency: 'EUR',
    summary:
      'Supranational single market of 27 European states anchored by the European Central Bank and Eurostat.',
    memberIso3s: EU_MEMBER_ISO3S,
    memberCurrencies: ['EUR', 'PLN', 'SEK', 'DKK', 'CZK', 'HUF', 'RON'],
    officialLinks: [
      { label: 'European Union Portal', url: 'https://european-union.europa.eu/', kind: 'government' },
      { label: 'European Central Bank', url: 'https://www.ecb.europa.eu/', kind: 'central_bank' },
      { label: 'ECB Data Portal', url: 'https://data.ecb.europa.eu/', kind: 'data_portal' },
      { label: 'Eurostat', url: 'https://ec.europa.eu/eurostat', kind: 'statistics' },
    ],
  },
  {
    id: 'ASEAN',
    name: 'Association of Southeast Asian Nations',
    shortName: 'ASEAN',
    headquarters: 'Jakarta, Indonesia',
    summary:
      'Ten-nation Southeast Asian economic and diplomatic community driving regional trade and payment connectivity.',
    memberIso3s: ['IDN', 'SGP', 'MYS', 'THA', 'VNM', 'PHL', 'BRN', 'KHM', 'LAO', 'MMR'],
    memberCurrencies: ['IDR', 'SGD', 'MYR', 'THB', 'VND', 'PHP'],
    officialLinks: [
      { label: 'ASEAN Secretariat', url: 'https://asean.org/', kind: 'government' },
      { label: 'ASEANstats Data Portal', url: 'https://data.aseanstats.org/', kind: 'statistics' },
    ],
  },
  {
    id: 'BRICS',
    name: 'BRICS+ Grouping',
    shortName: 'BRICS+',
    headquarters: 'Rotating Presidency (NDB Shanghai)',
    summary:
      'Major emerging-market grouping focused on multilateral development finance, local-currency settlement, and South-South trade.',
    memberIso3s: ['IND', 'CHN', 'BRA', 'RUS', 'ZAF', 'ARE', 'EGY', 'ETH', 'IRN', 'IDN'],
    memberCurrencies: ['INR', 'CNY', 'BRL', 'RUB', 'ZAR', 'AED', 'EGP', 'IDR'],
    officialLinks: [
      { label: 'New Development Bank (NDB)', url: 'https://www.ndb.int/', kind: 'central_bank' },
      { label: 'InfoBRICS Portal', url: 'https://infobrics.org/', kind: 'government' },
    ],
  },
  {
    id: 'G7',
    name: 'Group of Seven',
    shortName: 'G7',
    headquarters: 'Rotating Presidency',
    summary:
      'Forum of major advanced industrialized democracies coordinating macroeconomic stability, FX policy, and financial regulation.',
    memberIso3s: ['USA', 'GBR', 'FRA', 'DEU', 'ITA', 'CAN', 'JPN'],
    memberCurrencies: ['USD', 'GBP', 'EUR', 'CAD', 'JPY'],
    officialLinks: [
      { label: 'IMF World Economic Outlook', url: 'https://www.imf.org/en/Publications/WEO', kind: 'data_portal' },
      { label: 'OECD Data Explorer', url: 'https://data-explorer.oecd.org/', kind: 'statistics' },
    ],
  },
  {
    id: 'G20',
    name: 'Group of Twenty',
    shortName: 'G20',
    headquarters: 'Rotating Presidency',
    summary:
      'Premier forum for global economic cooperation representing ~85% of world GDP, combining G7 and major emerging powers.',
    memberIso3s: [
      'IND',
      'USA',
      'CHN',
      'DEU',
      'JPN',
      'GBR',
      'FRA',
      'BRA',
      'ITA',
      'CAN',
      'KOR',
      'AUS',
      'IDN',
      'SAU',
      'MEX',
      'ZAF',
      'TUR',
      'ARG',
      'RUS',
    ],
    memberCurrencies: ['USD', 'INR', 'EUR', 'CNY', 'JPY', 'GBP', 'BRL', 'KRW', 'AUD', 'IDR', 'SAR'],
    officialLinks: [
      { label: 'G20 Official Portal', url: 'https://www.g20.org/', kind: 'government' },
      { label: 'BIS Central Bank Stats', url: 'https://data.bis.org/', kind: 'data_portal' },
    ],
  },
  {
    id: 'QUAD',
    name: 'The Quad (Indo-Pacific)',
    shortName: 'Quad',
    headquarters: 'Indo-Pacific Diplomatic Grouping',
    summary:
      'Strategic and economic partnership linking India, the United States, Japan, and Australia across technology, supply chains, and maritime security.',
    memberIso3s: ['IND', 'USA', 'JPN', 'AUS'],
    memberCurrencies: ['INR', 'USD', 'JPY', 'AUD'],
    officialLinks: [
      { label: 'India MEA', url: 'https://www.mea.gov.in/', kind: 'government' },
      { label: 'U.S. Dept. of State', url: 'https://www.state.gov/', kind: 'government' },
      { label: 'Japan MOFA', url: 'https://www.mofa.go.jp/mofaj/', kind: 'government' },
      { label: 'Australia DFAT', url: 'https://www.dfat.gov.au/', kind: 'government' },
    ],
  },
  {
    id: 'AU',
    name: 'African Union',
    shortName: 'AU',
    headquarters: 'Addis Ababa, Ethiopia',
    summary:
      'Continental union of African member states advancing AfCFTA continental trade integration and regional monetary stability.',
    memberIso3s: AU_MEMBER_ISO3S,
    memberCurrencies: ['ZAR', 'NGN', 'EGP', 'ETB', 'KES', 'MAD', 'GHS', 'XOF'],
    officialLinks: [
      { label: 'African Union', url: 'https://au.int/', kind: 'government' },
      { label: 'African Development Bank', url: 'https://www.afdb.org/en', kind: 'data_portal' },
    ],
  },
];

function blocMembers(id: string): string[] {
  return REGIONAL_BLOCS.find((b) => b.id === id)?.memberIso3s ?? [];
}

export const MAP_OVERLAY_ZONES: MapOverlayZone[] = [
  {
    id: 'EU',
    shortName: 'EU',
    name: 'European Union (27)',
    category: 'bloc',
    currencyLabel: 'EUR & EU Currencies',
    description: 'All 27 European Union member states across the single market.',
    fillColor: '#3B82F6',
    strokeColor: '#1E40AF',
    swatchClass: 'bg-blue-500',
    focusLat: 50,
    focusLng: 13,
    focusAltitude: 1.45,
    zoom2D: 2.6,
    memberIso3s: blocMembers('EU'),
  },
  {
    id: 'ASEAN',
    shortName: 'ASEAN',
    name: 'ASEAN (10)',
    category: 'bloc',
    currencyLabel: 'IDR, SGD, MYR, THB, VND, PHP',
    description: 'Ten Southeast Asian member nations in the ASEAN economic community.',
    fillColor: '#14B8A6',
    strokeColor: '#0F766E',
    swatchClass: 'bg-teal-500',
    focusLat: 10,
    focusLng: 108,
    focusAltitude: 1.55,
    zoom2D: 2.5,
    memberIso3s: blocMembers('ASEAN'),
  },
  {
    id: 'BRICS',
    shortName: 'BRICS+',
    name: 'BRICS+ Grouping',
    category: 'bloc',
    currencyLabel: 'INR, CNY, BRL, RUB, ZAR, AED, EGP, IDR',
    description: 'Expanded emerging-market grouping across Eurasia, Africa, and South America.',
    fillColor: '#F59E0B',
    strokeColor: '#92400E',
    swatchClass: 'bg-amber-500',
    focusLat: 18,
    focusLng: 55,
    focusAltitude: 2.25,
    zoom2D: 1.15,
    memberIso3s: blocMembers('BRICS'),
  },
  {
    id: 'G7',
    shortName: 'G7',
    name: 'Group of Seven',
    category: 'bloc',
    currencyLabel: 'USD, EUR, GBP, JPY, CAD',
    description: 'Seven major advanced industrial democracies.',
    fillColor: '#6366F1',
    strokeColor: '#3730A3',
    swatchClass: 'bg-indigo-500',
    focusLat: 45,
    focusLng: -30,
    focusAltitude: 2.2,
    zoom2D: 1.25,
    memberIso3s: blocMembers('G7'),
  },
  {
    id: 'G20',
    shortName: 'G20',
    name: 'Group of Twenty',
    category: 'bloc',
    currencyLabel: '19 Sovereign Reserve & Emerging FX',
    description: 'Sovereign members of the G20 representing ~85% of global output.',
    fillColor: '#0EA5E9',
    strokeColor: '#0369A1',
    swatchClass: 'bg-sky-500',
    focusLat: 20,
    focusLng: 20,
    focusAltitude: 2.35,
    zoom2D: 1.0,
    memberIso3s: blocMembers('G20'),
  },
  {
    id: 'QUAD',
    shortName: 'Quad',
    name: 'The Quad (Indo-Pacific)',
    category: 'bloc',
    currencyLabel: 'INR, USD, JPY, AUD',
    description: 'Indo-Pacific strategic dialogue linking India, United States, Japan, and Australia.',
    fillColor: '#A855F7',
    strokeColor: '#6B21A8',
    swatchClass: 'bg-purple-500',
    focusLat: 12,
    focusLng: 135,
    focusAltitude: 2.25,
    zoom2D: 1.15,
    memberIso3s: blocMembers('QUAD'),
  },
  {
    id: 'AU',
    shortName: 'AU',
    name: 'African Union (54)',
    category: 'bloc',
    currencyLabel: 'ZAR, NGN, EGP, KES, MAD, XOF',
    description: 'African Union member states participating in AfCFTA continental integration.',
    fillColor: '#22C55E',
    strokeColor: '#166534',
    swatchClass: 'bg-green-500',
    focusLat: 3,
    focusLng: 20,
    focusAltitude: 1.85,
    zoom2D: 1.9,
    memberIso3s: blocMembers('AU'),
  },
  {
    id: 'EUROZONE',
    shortName: 'Eurozone',
    name: 'Eurozone Monetary Union (EUR)',
    category: 'currency_zone',
    currencyLabel: 'EUR (21 states)',
    description: 'EU states sharing the Euro under European Central Bank monetary policy (including Bulgaria from 2026).',
    fillColor: '#2563EB',
    strokeColor: '#1E3A8A',
    swatchClass: 'bg-blue-600',
    focusLat: 48,
    focusLng: 11,
    focusAltitude: 1.45,
    zoom2D: 2.65,
    memberIso3s: EUROZONE_ISO3S,
  },
  {
    id: 'CFA',
    shortName: 'CFA Franc',
    name: 'CFA Franc Zones (XOF / XAF)',
    category: 'currency_zone',
    currencyLabel: 'XOF & XAF (14 states)',
    description: 'West African (BCEAO XOF) & Central African (BEAC XAF) monetary unions pegged to EUR.',
    fillColor: '#0D9488',
    strokeColor: '#115E59',
    swatchClass: 'bg-teal-600',
    focusLat: 9,
    focusLng: 6,
    focusAltitude: 1.65,
    zoom2D: 2.35,
    memberIso3s: CFA_FRANC_ISO3S,
  },
  {
    id: 'GCC',
    shortName: 'GCC Peg',
    name: 'GCC Monetary & USD-Peg Zone',
    category: 'currency_zone',
    currencyLabel: 'SAR, AED, QAR, OMR, BHD, KWD',
    description: 'Gulf Cooperation Council states operating USD-anchored (and basket-anchored KWD) exchange regimes.',
    fillColor: '#D97706',
    strokeColor: '#78350F',
    swatchClass: 'bg-amber-600',
    focusLat: 24,
    focusLng: 47,
    focusAltitude: 1.45,
    zoom2D: 2.9,
    memberIso3s: GCC_ISO3S,
  },
];

export function getMapOverlayZone(id: string | null | undefined): MapOverlayZone | undefined {
  if (!id) return undefined;
  const upper = id.toUpperCase();
  return MAP_OVERLAY_ZONES.find((z) => z.id === upper);
}

export const GLOBAL_INSTITUTIONS: GlobalInstitutionRecord[] = [
  {
    id: 'UN',
    name: 'United Nations',
    shortName: 'UN',
    headquarters: 'New York, USA',
    mandate:
      'Primary intergovernmental organization for international law, peace & security, sovereign recognition (ISO/UN M49), and UNdata statistical benchmarks.',
    borderlessIntegration:
      'Country & territorial coding standards + UN statistical cross-reference portals.',
    officialLinks: [
      { label: 'United Nations', url: 'https://www.un.org/', kind: 'government' },
      { label: 'UNdata Statistics', url: 'https://data.un.org/', kind: 'data_portal' },
      { label: 'UN Security Council', url: 'https://main.un.org/securitycouncil/', kind: 'treaty' },
      { label: 'UN Comtrade', url: 'https://comtradeplus.un.org/', kind: 'statistics' },
    ],
  },
  {
    id: 'ICJ',
    name: 'International Court of Justice',
    shortName: 'ICJ',
    headquarters: 'The Hague, Netherlands',
    mandate:
      'Principal judicial organ of the United Nations adjudicating interstate legal disputes and advisory opinions under international law.',
    borderlessIntegration:
      'Direct access to UN Charter jurisdiction, pending interstate cases, and Statute rulings.',
    officialLinks: [
      { label: 'ICJ Official Site', url: 'https://www.icj-cij.org/', kind: 'treaty' },
      { label: 'Pending Cases', url: 'https://www.icj-cij.org/pending-cases', kind: 'data_portal' },
      { label: 'ICJ Statute', url: 'https://www.icj-cij.org/statute', kind: 'treaty' },
    ],
  },
  {
    id: 'IMF',
    name: 'International Monetary Fund',
    shortName: 'IMF',
    headquarters: 'Washington, D.C., USA',
    mandate:
      'Monitors global exchange-rate stability, balance of payments, sovereign inflation, and World Economic Outlook macroeconomic accounts across 190 members.',
    borderlessIntegration:
      'Live secondary macro fallback via IMF DataMapper API (NGDPD, NGDPDPC, PCPIPCH, LP) when World Bank indicators omit recent years.',
    officialLinks: [
      { label: 'IMF Official Site', url: 'https://www.imf.org/', kind: 'central_bank' },
      { label: 'IMF DataMapper', url: 'https://www.imf.org/external/datamapper/', kind: 'data_portal' },
      { label: 'World Economic Outlook', url: 'https://www.imf.org/en/Publications/WEO', kind: 'statistics' },
    ],
  },
  {
    id: 'WORLDBANK',
    name: 'World Bank Group',
    shortName: 'World Bank',
    headquarters: 'Washington, D.C., USA',
    mandate:
      'Global development finance institution publishing authoritative historical series on GDP, GDP per capita, CPI inflation, and population.',
    borderlessIntegration:
      'Primary live source for 10-year country & EU macro series in Country Drawer, Compare Countries, and Powers & Blocs.',
    officialLinks: [
      { label: 'World Bank Group', url: 'https://www.worldbank.org/', kind: 'government' },
      { label: 'World Bank Open Data', url: 'https://data.worldbank.org/', kind: 'data_portal' },
    ],
  },
  {
    id: 'BIS',
    name: 'Bank for International Settlements',
    shortName: 'BIS',
    headquarters: 'Basel, Switzerland',
    mandate:
      'Central bank for central banks overseeing global FX market turnover surveys, Basel liquidity rules, and cross-border banking statistics.',
    borderlessIntegration:
      'Reference hub linking directly to central bank policy portals (RBI, Fed, ECB, BoE, BoJ, PBOC).',
    officialLinks: [
      { label: 'BIS Official Site', url: 'https://www.bis.org/', kind: 'central_bank' },
      { label: 'BIS Data Portal', url: 'https://data.bis.org/', kind: 'data_portal' },
    ],
  },
  {
    id: 'WTO',
    name: 'World Trade Organization',
    shortName: 'WTO',
    headquarters: 'Geneva, Switzerland',
    mandate:
      'Governs multilateral trade agreements, tariff schedules, and cross-border merchandise/services trade statistics.',
    borderlessIntegration:
      'Direct reference portal for bilateral trade flows behind FX & macro corridors.',
    officialLinks: [
      { label: 'WTO Official Site', url: 'https://www.wto.org/', kind: 'treaty' },
      { label: 'WTO Stats Portal', url: 'https://stats.wto.org/', kind: 'statistics' },
    ],
  },
];

export function getOfficialCountryRecord(
  iso3: string
): CountryInstitutionalRecord | undefined {
  return COUNTRY_INSTITUTIONAL_REGISTRY[iso3.toUpperCase()];
}
