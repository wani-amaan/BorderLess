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
  hqCoords: [number, number] | null;
  foundedYear: number;
  mandateFocus: string;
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
  headquarters: string;
  hqCoords: [number, number] | null;
  foundedYear: number;
  mandateFocus: string;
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

export const NATO_MEMBER_ISO3S = [
  'ALB', 'BEL', 'BGR', 'CAN', 'HRV', 'CZE', 'DNK', 'EST', 'FIN', 'FRA',
  'DEU', 'GRC', 'HUN', 'ISL', 'ITA', 'LVA', 'LTU', 'LUX', 'MNE', 'NLD',
  'MKD', 'NOR', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE', 'TUR',
  'GBR', 'USA',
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
    headquarters: 'Brussels, Belgium',
    hqCoords: [50.8503, 4.3517],
    foundedYear: 1993,
    mandateFocus: 'Single Market, Customs Union & Monetary Governance',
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
    hqCoords: [-6.2088, 106.8456],
    foundedYear: 1967,
    mandateFocus: 'Regional Trade Integration & QR Payment Connectivity',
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
    headquarters: 'Shanghai (NDB), China',
    hqCoords: [31.2304, 121.4737],
    foundedYear: 2009,
    mandateFocus: 'Multilateral Development Finance & Local-Currency Settlement',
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
    headquarters: 'Ottawa, Canada (Presidency)',
    hqCoords: [45.4215, -75.6972],
    foundedYear: 1975,
    mandateFocus: 'Advanced Economy FX Stability & Policy Coordination',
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
    headquarters: 'Johannesburg, South Africa (Presidency)',
    hqCoords: [-26.2041, 28.0473],
    foundedYear: 1999,
    mandateFocus: 'Global Financial Architecture & Macro Stewardship',
    summary:
      'Premier forum for global economic cooperation representing ~85% of world GDP, combining G7 and major emerging powers.',
    memberIso3s: [
      'IND', 'USA', 'CHN', 'DEU', 'JPN', 'GBR', 'FRA', 'BRA', 'ITA', 'CAN',
      'KOR', 'AUS', 'IDN', 'SAU', 'MEX', 'ZAF', 'TUR', 'ARG', 'RUS',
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
    headquarters: 'Tokyo / New Delhi / Washington / Canberra',
    hqCoords: [35.6762, 139.6503],
    foundedYear: 2007,
    mandateFocus: 'Critical Tech, Resilient Supply Chains & Maritime Security',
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
    hqCoords: [9.03, 38.74],
    foundedYear: 2002,
    mandateFocus: 'AfCFTA Continental Free Trade & Pan-African Payment System',
    summary:
      'Continental union of African member states advancing AfCFTA continental trade integration and regional monetary stability.',
    memberIso3s: AU_MEMBER_ISO3S,
    memberCurrencies: ['ZAR', 'NGN', 'EGP', 'ETB', 'KES', 'MAD', 'GHS', 'XOF'],
    officialLinks: [
      { label: 'African Union', url: 'https://au.int/', kind: 'government' },
      { label: 'African Development Bank', url: 'https://www.afdb.org/en', kind: 'data_portal' },
    ],
  },
  {
    id: 'NATO',
    name: 'North Atlantic Treaty Organization',
    shortName: 'NATO',
    headquarters: 'Brussels, Belgium',
    hqCoords: [50.8781, 4.4265],
    foundedYear: 1949,
    mandateFocus: 'Collective Transatlantic Defense & Strategic Security',
    summary:
      'Transatlantic collective security alliance of 32 North American and European nations established under the Washington Treaty.',
    memberIso3s: NATO_MEMBER_ISO3S,
    memberCurrencies: ['USD', 'EUR', 'GBP', 'CAD', 'NOK', 'PLN', 'TRY'],
    officialLinks: [
      { label: 'NATO Official Portal', url: 'https://www.nato.int/', kind: 'treaty' },
      { label: 'NATO Economics Data', url: 'https://www.nato.int/cps/en/natohq/topics_49198.htm', kind: 'statistics' },
    ],
  },
  {
    id: 'GCC_BLOC',
    name: 'Gulf Cooperation Council',
    shortName: 'GCC',
    headquarters: 'Riyadh, Saudi Arabia',
    hqCoords: [24.7136, 46.6753],
    foundedYear: 1981,
    mandateFocus: 'Gulf Customs Union, Energy Capital & Currency Stability',
    summary:
      'Six-nation Arabian Peninsula political and economic union operating a unified customs union and tightly anchored exchange regimes.',
    memberIso3s: GCC_ISO3S,
    memberCurrencies: ['SAR', 'AED', 'QAR', 'KWD', 'OMR', 'BHD'],
    officialLinks: [
      { label: 'GCC Secretariat', url: 'https://www.gcc-sg.org/en-us/', kind: 'government' },
      { label: 'GCC-Stat', url: 'https://gccstat.org/en/', kind: 'statistics' },
    ],
  },
  {
    id: 'MERCOSUR',
    name: 'Southern Common Market (Mercosur)',
    shortName: 'Mercosur',
    headquarters: 'Montevideo, Uruguay',
    hqCoords: [-34.9011, -56.1645],
    foundedYear: 1991,
    mandateFocus: 'South American Customs Union & Local Currency Settlement (SML)',
    summary:
      'South American trade bloc facilitating duty-free intra-regional commerce and local-currency cross-border settlement.',
    memberIso3s: ['ARG', 'BRA', 'PRY', 'URY', 'BOL'],
    memberCurrencies: ['BRL', 'ARS', 'UYU', 'PYG', 'BOB'],
    officialLinks: [
      { label: 'Mercosur Official Portal', url: 'https://www.mercosur.int/en/', kind: 'treaty' },
    ],
  },
  {
    id: 'SCO',
    name: 'Shanghai Cooperation Organisation',
    shortName: 'SCO',
    headquarters: 'Beijing, China',
    hqCoords: [39.9042, 116.4074],
    foundedYear: 2001,
    mandateFocus: 'Eurasian Connectivity, Trade Corridors & Security Cooperation',
    summary:
      'Eurasian political, economic, and security organization spanning East, South, and Central Asia.',
    memberIso3s: ['CHN', 'RUS', 'IND', 'PAK', 'KAZ', 'KGZ', 'TJK', 'UZB', 'IRN', 'BLR'],
    memberCurrencies: ['CNY', 'INR', 'RUB', 'PKR', 'KZT', 'UZS'],
    officialLinks: [
      { label: 'SCO Secretariat', url: 'https://eng.sectsco.org/', kind: 'government' },
    ],
  },
  {
    id: 'USMCA',
    name: 'US–Mexico–Canada Agreement',
    shortName: 'USMCA',
    headquarters: 'Washington, D.C. / Ottawa / Mexico City',
    hqCoords: [38.9072, -77.0369],
    foundedYear: 2020,
    mandateFocus: 'North American Free Trade, Rules of Origin & Digital Commerce',
    summary:
      'Trilateral North American free-trade framework uniting the United States, Canada, and Mexico (successor to NAFTA).',
    memberIso3s: ['USA', 'CAN', 'MEX'],
    memberCurrencies: ['USD', 'CAD', 'MXN'],
    officialLinks: [
      { label: 'USMCA Secretariat', url: 'https://can-mex-usa-sec.org/', kind: 'treaty' },
      { label: 'USTR USMCA Portal', url: 'https://ustr.gov/trade-agreements/free-trade-agreements/united-states-mexico-canada-agreement', kind: 'government' },
    ],
  },
  {
    id: 'ECOWAS',
    name: 'Economic Community of West African States',
    shortName: 'ECOWAS',
    headquarters: 'Abuja, Nigeria',
    hqCoords: [9.0765, 7.3986],
    foundedYear: 1975,
    mandateFocus: 'West African Common Market & Eco Monetary Convergence',
    summary:
      'West African regional economic union promoting cross-border trade, customs integration, and monetary convergence.',
    memberIso3s: ['BEN', 'CPV', 'CIV', 'GMB', 'GHA', 'GIN', 'GNB', 'LBR', 'NGA', 'SEN', 'SLE', 'TGO'],
    memberCurrencies: ['NGN', 'XOF', 'GHS', 'GMD', 'SLE', 'LRD', 'CVE'],
    officialLinks: [
      { label: 'ECOWAS Commission', url: 'https://ecowas.int/', kind: 'government' },
    ],
  },
  {
    id: 'EFTA',
    name: 'European Free Trade Association',
    shortName: 'EFTA',
    headquarters: 'Geneva, Switzerland',
    hqCoords: [46.2044, 6.1432],
    foundedYear: 1960,
    mandateFocus: 'Non-EU European Single Market Access & Global FTAs',
    summary:
      'Intergovernmental free-trade bloc of four non-EU European economies linked closely with the European single market.',
    memberIso3s: ['CHE', 'NOR', 'ISL', 'LIE'],
    memberCurrencies: ['CHF', 'NOK', 'ISK'],
    officialLinks: [
      { label: 'EFTA Secretariat', url: 'https://www.efta.int/', kind: 'treaty' },
    ],
  },
  {
    id: 'BIMSTEC',
    name: 'Bay of Bengal Initiative (BIMSTEC)',
    shortName: 'BIMSTEC',
    headquarters: 'Dhaka, Bangladesh',
    hqCoords: [23.8103, 90.4125],
    foundedYear: 1997,
    mandateFocus: 'South–Southeast Asia Maritime Trade & Energy Connectivity',
    summary:
      'Seven-nation Bay of Bengal economic grouping bridging South Asia and Southeast Asia across trade and transport corridors.',
    memberIso3s: ['BGD', 'BTN', 'IND', 'MMR', 'NPL', 'LKA', 'THA'],
    memberCurrencies: ['INR', 'BDT', 'THB', 'LKR', 'NPR', 'BTN'],
    officialLinks: [
      { label: 'BIMSTEC Secretariat', url: 'https://bimstec.org/', kind: 'government' },
    ],
  },
  {
    id: 'CPTPP',
    name: 'Comprehensive & Progressive Trans-Pacific Partnership',
    shortName: 'CPTPP',
    headquarters: 'Wellington, New Zealand (Depository)',
    hqCoords: [-41.2865, 174.7762],
    foundedYear: 2018,
    mandateFocus: 'Asia-Pacific & UK High-Standard Tariff Elimination',
    summary:
      'High-standard trans-oceanic free trade agreement linking 12 Asia-Pacific, Americas, and UK economies.',
    memberIso3s: ['AUS', 'BRN', 'CAN', 'CHL', 'JPN', 'MYS', 'MEX', 'NZL', 'PER', 'SGP', 'VNM', 'GBR'],
    memberCurrencies: ['JPY', 'GBP', 'CAD', 'AUD', 'SGD', 'MXN', 'NZD', 'MYR'],
    officialLinks: [
      { label: 'CPTPP Official Text (NZ MFAT)', url: 'https://www.mfat.govt.nz/en/trade/free-trade-agreements/free-trade-agreements-in-force/cptpp', kind: 'treaty' },
    ],
  },
  {
    id: 'CARICOM',
    name: 'Caribbean Community',
    shortName: 'CARICOM',
    headquarters: 'Georgetown, Guyana',
    hqCoords: [6.8013, -58.1551],
    foundedYear: 1973,
    mandateFocus: 'Caribbean Single Market (CSME) & Financial Resilience',
    summary:
      'Regional integration community uniting Caribbean sovereign states around a single market and shared institutional governance.',
    memberIso3s: ['ATG', 'BHS', 'BRB', 'BLZ', 'DMA', 'GRD', 'GUY', 'HTI', 'JAM', 'KNA', 'LCA', 'VCT', 'SUR', 'TTO'],
    memberCurrencies: ['TTD', 'JMD', 'BBD', 'GYD', 'XCD', 'BSD'],
    officialLinks: [
      { label: 'CARICOM Secretariat', url: 'https://caricom.org/', kind: 'government' },
    ],
  },
];

function blocRecord(id: string): RegionalBlocRecord {
  const found = REGIONAL_BLOCS.find((b) => b.id === id);
  if (!found) {
    throw new Error(`Missing RegionalBlocRecord: ${id}`);
  }
  return found;
}

const BLOC_STYLE_MAP: Record<
  string,
  {
    fillColor: string;
    strokeColor: string;
    swatchClass: string;
    focusLat: number;
    focusLng: number;
    focusAltitude: number;
    zoom2D: number;
    currencyLabel: string;
  }
> = {
  EU: {
    fillColor: '#3B82F6',
    strokeColor: '#1E40AF',
    swatchClass: 'bg-blue-500',
    focusLat: 50,
    focusLng: 13,
    focusAltitude: 1.45,
    zoom2D: 2.6,
    currencyLabel: 'EUR & EU Currencies',
  },
  ASEAN: {
    fillColor: '#14B8A6',
    strokeColor: '#0F766E',
    swatchClass: 'bg-teal-500',
    focusLat: 10,
    focusLng: 108,
    focusAltitude: 1.55,
    zoom2D: 2.5,
    currencyLabel: 'IDR, SGD, MYR, THB, VND, PHP',
  },
  BRICS: {
    fillColor: '#F59E0B',
    strokeColor: '#92400E',
    swatchClass: 'bg-amber-500',
    focusLat: 18,
    focusLng: 55,
    focusAltitude: 2.25,
    zoom2D: 1.15,
    currencyLabel: 'INR, CNY, BRL, RUB, ZAR, AED, EGP, IDR',
  },
  G7: {
    fillColor: '#6366F1',
    strokeColor: '#3730A3',
    swatchClass: 'bg-indigo-500',
    focusLat: 45,
    focusLng: -30,
    focusAltitude: 2.2,
    zoom2D: 1.25,
    currencyLabel: 'USD, EUR, GBP, JPY, CAD',
  },
  G20: {
    fillColor: '#0EA5E9',
    strokeColor: '#0369A1',
    swatchClass: 'bg-sky-500',
    focusLat: 20,
    focusLng: 20,
    focusAltitude: 2.35,
    zoom2D: 1.0,
    currencyLabel: '19 Sovereign Reserve & Emerging FX',
  },
  QUAD: {
    fillColor: '#A855F7',
    strokeColor: '#6B21A8',
    swatchClass: 'bg-purple-500',
    focusLat: 12,
    focusLng: 135,
    focusAltitude: 2.25,
    zoom2D: 1.15,
    currencyLabel: 'INR, USD, JPY, AUD',
  },
  AU: {
    fillColor: '#22C55E',
    strokeColor: '#166534',
    swatchClass: 'bg-green-500',
    focusLat: 3,
    focusLng: 20,
    focusAltitude: 1.85,
    zoom2D: 1.9,
    currencyLabel: 'ZAR, NGN, EGP, KES, MAD, XOF',
  },
  NATO: {
    fillColor: '#1D4ED8',
    strokeColor: '#1E3A8A',
    swatchClass: 'bg-blue-700',
    focusLat: 50,
    focusLng: -20,
    focusAltitude: 2.1,
    zoom2D: 1.35,
    currencyLabel: 'USD, EUR, GBP, CAD, NOK, PLN, TRY',
  },
  GCC_BLOC: {
    fillColor: '#D97706',
    strokeColor: '#78350F',
    swatchClass: 'bg-amber-600',
    focusLat: 24,
    focusLng: 47,
    focusAltitude: 1.4,
    zoom2D: 3.1,
    currencyLabel: 'SAR, AED, QAR, KWD, OMR, BHD',
  },
  MERCOSUR: {
    fillColor: '#10B981',
    strokeColor: '#065F46',
    swatchClass: 'bg-emerald-500',
    focusLat: -24,
    focusLng: -58,
    focusAltitude: 1.75,
    zoom2D: 2.2,
    currencyLabel: 'BRL, ARS, UYU, PYG, BOB',
  },
  SCO: {
    fillColor: '#E11D48',
    strokeColor: '#881337',
    swatchClass: 'bg-rose-600',
    focusLat: 42,
    focusLng: 78,
    focusAltitude: 2.05,
    zoom2D: 1.45,
    currencyLabel: 'CNY, INR, RUB, PKR, KZT, UZS',
  },
  USMCA: {
    fillColor: '#0284C7',
    strokeColor: '#075985',
    swatchClass: 'bg-sky-600',
    focusLat: 42,
    focusLng: -98,
    focusAltitude: 1.8,
    zoom2D: 2.0,
    currencyLabel: 'USD, CAD, MXN',
  },
  ECOWAS: {
    fillColor: '#16A34A',
    strokeColor: '#14532D',
    swatchClass: 'bg-green-600',
    focusLat: 11,
    focusLng: -4,
    focusAltitude: 1.45,
    zoom2D: 2.8,
    currencyLabel: 'NGN, XOF, GHS, GMD, SLE',
  },
  EFTA: {
    fillColor: '#4F46E5',
    strokeColor: '#312E81',
    swatchClass: 'bg-indigo-600',
    focusLat: 57,
    focusLng: 4,
    focusAltitude: 1.45,
    zoom2D: 2.7,
    currencyLabel: 'CHF, NOK, ISK',
  },
  BIMSTEC: {
    fillColor: '#0891B2',
    strokeColor: '#164E63',
    swatchClass: 'bg-cyan-600',
    focusLat: 20,
    focusLng: 87,
    focusAltitude: 1.5,
    zoom2D: 2.6,
    currencyLabel: 'INR, BDT, THB, LKR, NPR, BTN',
  },
  CPTPP: {
    fillColor: '#7C3AED',
    strokeColor: '#4C1D95',
    swatchClass: 'bg-violet-600',
    focusLat: 10,
    focusLng: 155,
    focusAltitude: 2.35,
    zoom2D: 1.0,
    currencyLabel: 'JPY, GBP, CAD, AUD, SGD, MXN, NZD',
  },
  CARICOM: {
    fillColor: '#0D9488',
    strokeColor: '#134E4A',
    swatchClass: 'bg-teal-600',
    focusLat: 14,
    focusLng: -66,
    focusAltitude: 1.4,
    zoom2D: 3.1,
    currencyLabel: 'TTD, JMD, BBD, GYD, XCD, BSD',
  },
};

const BLOC_OVERLAY_ZONES: MapOverlayZone[] = REGIONAL_BLOCS.map((bloc) => {
  const style = BLOC_STYLE_MAP[bloc.id];
  return {
    id: bloc.id,
    shortName: bloc.shortName,
    name: bloc.name,
    category: 'bloc',
    headquarters: bloc.headquarters,
    hqCoords: bloc.hqCoords,
    foundedYear: bloc.foundedYear,
    mandateFocus: bloc.mandateFocus,
    currencyLabel: style.currencyLabel,
    description: bloc.summary,
    fillColor: style.fillColor,
    strokeColor: style.strokeColor,
    swatchClass: style.swatchClass,
    focusLat: style.focusLat,
    focusLng: style.focusLng,
    focusAltitude: style.focusAltitude,
    zoom2D: style.zoom2D,
    memberIso3s: bloc.memberIso3s,
  };
});

export const CURRENCY_ZONE_DEFINITIONS: MapOverlayZone[] = [
  {
    id: 'EUROZONE',
    shortName: 'Eurozone',
    name: 'Eurozone Monetary Union (EUR)',
    category: 'currency_zone',
    headquarters: 'ECB Frankfurt, Germany',
    hqCoords: [50.1109, 8.6821],
    foundedYear: 1999,
    mandateFocus: 'Single Euro Monetary Policy & Target2 Settlement',
    currencyLabel: 'EUR (21 states)',
    description:
      'EU states sharing the Euro under European Central Bank monetary policy (including Bulgaria from 2026).',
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
    id: 'USD_ZONE',
    shortName: 'USD Area',
    name: 'US Dollar & Dollarized Zone (USD)',
    category: 'currency_zone',
    headquarters: 'Federal Reserve, Washington D.C.',
    hqCoords: [38.8927, -77.0459],
    foundedYear: 1913,
    mandateFocus: 'Primary Global Reserve & Official Dollarization',
    currencyLabel: 'USD (Official / Dollarized)',
    description:
      'Sovereign economies using the U.S. Dollar as official legal tender across North America, Latin America, Asia-Pacific, and Southern Africa.',
    fillColor: '#0F4C5C',
    strokeColor: '#082F3A',
    swatchClass: 'bg-cyan-800',
    focusLat: 18,
    focusLng: -84,
    focusAltitude: 2.05,
    zoom2D: 1.55,
    memberIso3s: ['USA', 'ECU', 'SLV', 'PAN', 'TLS', 'ZWE', 'PLW', 'FSM', 'MHL'],
  },
  {
    id: 'CFA',
    shortName: 'CFA Franc',
    name: 'CFA Franc Zones (XOF / XAF)',
    category: 'currency_zone',
    headquarters: 'BCEAO Dakar & BEAC Yaounde',
    hqCoords: [14.7167, -17.4677],
    foundedYear: 1945,
    mandateFocus: 'West (XOF) & Central (XAF) African Euro-Pegged Unions',
    currencyLabel: 'XOF & XAF (14 states)',
    description:
      'West African (BCEAO XOF) & Central African (BEAC XAF) monetary unions pegged to the Euro.',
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
    headquarters: 'Gulf Monetary Council, Riyadh',
    hqCoords: [24.7136, 46.6753],
    foundedYear: 1981,
    mandateFocus: 'Hydrocarbon Trade USD-Peg & KWD Basket Anchor',
    currencyLabel: 'SAR, AED, QAR, OMR, BHD, KWD',
    description:
      'Gulf Cooperation Council states operating USD-anchored (and basket-anchored KWD) exchange regimes.',
    fillColor: '#D97706',
    strokeColor: '#78350F',
    swatchClass: 'bg-amber-600',
    focusLat: 24,
    focusLng: 47,
    focusAltitude: 1.45,
    zoom2D: 2.9,
    memberIso3s: GCC_ISO3S,
  },
  {
    id: 'STERLING',
    shortName: 'Sterling (GBP)',
    name: 'British Pound Sterling Area (GBP)',
    category: 'currency_zone',
    headquarters: 'Bank of England, London',
    hqCoords: [51.5142, -0.0886],
    foundedYear: 1694,
    mandateFocus: 'Sterling Monetary Policy & Crown/Territory 1:1 Notes',
    currencyLabel: 'GBP & 1:1 Sterling Notes',
    description:
      'United Kingdom and Crown/Overseas jurisdictions anchored 1:1 to the Pound Sterling issued under Bank of England oversight.',
    fillColor: '#4338CA',
    strokeColor: '#1E1B4B',
    swatchClass: 'bg-indigo-700',
    focusLat: 53,
    focusLng: -2,
    focusAltitude: 1.35,
    zoom2D: 3.3,
    memberIso3s: ['GBR', 'JEY', 'GGY', 'IMN', 'GIB', 'FLK', 'SHN'],
  },
  {
    id: 'CMA_ZAR',
    shortName: 'Rand CMA',
    name: 'Common Monetary Area (ZAR)',
    category: 'currency_zone',
    headquarters: 'SA Reserve Bank, Pretoria',
    hqCoords: [-25.7479, 28.2293],
    foundedYear: 1986,
    mandateFocus: '1:1 Rand Parity (ZAR / LSL / NAD / SZL)',
    currencyLabel: 'ZAR, LSL, NAD, SZL (1:1 parity)',
    description:
      'Southern African monetary union linking South Africa, Lesotho, Namibia, and Eswatini at strict 1:1 parity.',
    fillColor: '#15803D',
    strokeColor: '#052E16',
    swatchClass: 'bg-green-700',
    focusLat: -25,
    focusLng: 23,
    focusAltitude: 1.5,
    zoom2D: 2.8,
    memberIso3s: ['ZAF', 'LSO', 'NAM', 'SWZ'],
  },
  {
    id: 'ECCU_XCD',
    shortName: 'ECCU (XCD)',
    name: 'Eastern Caribbean Currency Union (XCD)',
    category: 'currency_zone',
    headquarters: 'ECCB Basseterre, St. Kitts',
    hqCoords: [17.3026, -62.7177],
    foundedYear: 1983,
    mandateFocus: 'Shared Caribbean Central Bank & USD Peg (2.70 XCD)',
    currencyLabel: 'XCD (Eastern Caribbean Dollar)',
    description:
      'Six sovereign Caribbean nations sharing the Eastern Caribbean Dollar under the Eastern Caribbean Central Bank.',
    fillColor: '#0284C7',
    strokeColor: '#0C4A6E',
    swatchClass: 'bg-sky-600',
    focusLat: 15,
    focusLng: -61,
    focusAltitude: 1.35,
    zoom2D: 3.6,
    memberIso3s: ['ATG', 'DMA', 'GRD', 'KNA', 'LCA', 'VCT'],
  },
  {
    id: 'CHF_AREA',
    shortName: 'Swiss Franc',
    name: 'Swiss Franc Monetary Area (CHF)',
    category: 'currency_zone',
    headquarters: 'Swiss National Bank, Bern',
    hqCoords: [46.948, 7.4474],
    foundedYear: 1907,
    mandateFocus: 'Alpine Customs & Safe-Haven Currency Union',
    currencyLabel: 'CHF (Switzerland & Liechtenstein)',
    description:
      'Monetary and customs treaty area uniting Switzerland and Liechtenstein under Swiss National Bank policy.',
    fillColor: '#DC2626',
    strokeColor: '#7F1D1D',
    swatchClass: 'bg-red-600',
    focusLat: 46.9,
    focusLng: 8.5,
    focusAltitude: 1.25,
    zoom2D: 4.0,
    memberIso3s: ['CHE', 'LIE'],
  },
];

export const MAP_OVERLAY_ZONES: MapOverlayZone[] = [
  ...BLOC_OVERLAY_ZONES,
  ...CURRENCY_ZONE_DEFINITIONS,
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

export const REGIONAL_BLOC_IDS = REGIONAL_BLOCS.map((b) => b.id);
export const BLOC_EU_CHECK = blocRecord('EU');
