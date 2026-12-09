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

export interface HqCoords {
  city: string;
  label: string;
  lat: number;
  lng: number;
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
  hqCoords: HqCoords | null;
  foundedYear: number;
  mandateFocus: string;
  macroIso3?: string;
  primaryCurrency?: string;
  summary: string;
  memberIso3s: string[];
  memberCurrencies: string[];
  officialLinks: OfficialLink[];
}

export interface CurrencyZoneRecord {
  id: string;
  name: string;
  shortName: string;
  headquarters: string;
  hqCoords: HqCoords | null;
  foundedYear: number;
  mandateFocus: string;
  currencyLabel: string;
  keyCurrencies: string[];
  description: string;
  fillColor: string;
  strokeColor: string;
  swatchClass: string;
  focusLat: number;
  focusLng: number;
  focusAltitude: number;
  zoom2D: number;
  memberIso3s: string[];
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
  hqCoords: HqCoords | null;
  foundedYear: number;
  mandateFocus: string;
  currencyLabel: string;
  keyCurrencies: string[];
  officialUrl: string | null;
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

export const OECD_MEMBER_ISO3S = [
  'AUS', 'AUT', 'BEL', 'CAN', 'CHL', 'COL', 'CRI', 'CZE', 'DNK', 'EST',
  'FIN', 'FRA', 'DEU', 'GRC', 'HUN', 'ISL', 'IRL', 'ISR', 'ITA', 'JPN',
  'KOR', 'LVA', 'LTU', 'LUX', 'MEX', 'NLD', 'NZL', 'NOR', 'POL', 'PRT',
  'SVK', 'SVN', 'ESP', 'SWE', 'CHE', 'TUR', 'GBR', 'USA',
];

export const NATO_MEMBER_ISO3S = [
  'ALB', 'BEL', 'BGR', 'CAN', 'HRV', 'CZE', 'DNK', 'EST', 'FIN', 'FRA',
  'DEU', 'GRC', 'HUN', 'ISL', 'ITA', 'LVA', 'LTU', 'LUX', 'MNE', 'NLD',
  'MKD', 'NOR', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE', 'TUR',
  'GBR', 'USA',
];

export const OPEC_MEMBER_ISO3S = [
  'DZA', 'COG', 'GNQ', 'GAB', 'IRN', 'IRQ', 'KWT', 'LBY', 'NGA', 'SAU', 'ARE', 'VEN',
];

export const MERCOSUR_MEMBER_ISO3S = ['ARG', 'BRA', 'PRY', 'URY', 'BOL'];

export const USMCA_MEMBER_ISO3S = ['USA', 'CAN', 'MEX'];

export const SCO_MEMBER_ISO3S = [
  'CHN', 'RUS', 'IND', 'PAK', 'KAZ', 'KGZ', 'TJK', 'UZB', 'IRN', 'BLR',
];

export const RCEP_MEMBER_ISO3S = [
  'AUS', 'BRN', 'KHM', 'CHN', 'IDN', 'JPN', 'KOR', 'LAO',
  'MYS', 'MMR', 'NZL', 'PHL', 'SGP', 'THA', 'VNM',
];

export const SAARC_MEMBER_ISO3S = [
  'AFG', 'BGD', 'BTN', 'IND', 'MDV', 'NPL', 'PAK', 'LKA',
];

export const ECOWAS_MEMBER_ISO3S = [
  'BEN', 'CPV', 'CIV', 'GMB', 'GHA', 'GIN', 'GNB', 'LBR', 'NGA', 'SEN', 'SLE', 'TGO',
];

export const EFTA_MEMBER_ISO3S = ['ISL', 'LIE', 'NOR', 'CHE'];

export const EUROZONE_ISO3S = [
  'AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'EST', 'FIN', 'FRA', 'DEU', 'GRC',
  'IRL', 'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NLD', 'PRT', 'SVK', 'SVN', 'ESP',
];

export const CFA_FRANC_ISO3S = [
  'BEN', 'BFA', 'CIV', 'GNB', 'MLI', 'NER', 'SEN', 'TGO',
  'CMR', 'CAF', 'TCD', 'COG', 'GNQ', 'GAB',
];

export const GCC_ISO3S = ['ARE', 'BHR', 'KWT', 'OMN', 'QAT', 'SAU'];

export const USD_ZONE_ISO3S = ['USA', 'ECU', 'SLV', 'PAN', 'TLS', 'MHL', 'FSM', 'PLW'];

export const ECCU_ISO3S = ['ATG', 'DMA', 'GRD', 'KNA', 'LCA', 'VCT'];

export const CMA_ZAR_ISO3S = ['ZAF', 'NAM', 'LSO', 'SWZ'];

export const CHF_UNION_ISO3S = ['CHE', 'LIE'];

export const INR_PEG_ISO3S = ['IND', 'BTN', 'NPL'];

export const REGIONAL_BLOCS: RegionalBlocRecord[] = [
  {
    id: 'EU',
    name: 'European Union',
    shortName: 'EU',
    headquarters: 'Brussels, Belgium & Frankfurt',
    hqCoords: {
      city: 'Brussels',
      label: 'EU HQ (Brussels, Belgium)',
      lat: 50.8503,
      lng: 4.3517,
    },
    foundedYear: 1993,
    mandateFocus: 'Single Market & Monetary Union',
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
    hqCoords: {
      city: 'Jakarta',
      label: 'ASEAN Secretariat (Jakarta)',
      lat: -6.2088,
      lng: 106.8456,
    },
    foundedYear: 1967,
    mandateFocus: 'Southeast Asian Trade & Payments',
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
    headquarters: 'Shanghai (New Development Bank HQ)',
    hqCoords: {
      city: 'Shanghai',
      label: 'NDB / BRICS+ HQ (Shanghai)',
      lat: 31.2304,
      lng: 121.4737,
    },
    foundedYear: 2009,
    mandateFocus: 'Emerging Market Finance & Trade',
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
    headquarters: 'Rotating Presidency (No fixed HQ)',
    hqCoords: null,
    foundedYear: 1975,
    mandateFocus: 'Advanced Industrialized Economies',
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
    headquarters: 'Rotating Presidency (No fixed HQ)',
    hqCoords: null,
    foundedYear: 1999,
    mandateFocus: 'Global Macro & Financial Governance',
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
    headquarters: 'Indo-Pacific Dialogue (No fixed HQ)',
    hqCoords: null,
    foundedYear: 2007,
    mandateFocus: 'Indo-Pacific Security & Supply Chains',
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
    hqCoords: {
      city: 'Addis Ababa',
      label: 'African Union HQ (Addis Ababa)',
      lat: 9.032,
      lng: 38.7469,
    },
    foundedYear: 2002,
    mandateFocus: 'AfCFTA Continental Integration',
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
    id: 'OECD',
    name: 'OECD Economic Forum',
    shortName: 'OECD',
    headquarters: 'Paris, France',
    hqCoords: {
      city: 'Paris',
      label: 'OECD HQ (Paris, France)',
      lat: 48.8566,
      lng: 2.3522,
    },
    foundedYear: 1961,
    mandateFocus: 'Global Economic Standards & Tax Policy',
    summary:
      '38-member intergovernmental economic organization benchmarking CPI, GDP productivity, and fiscal transparency.',
    memberIso3s: OECD_MEMBER_ISO3S,
    memberCurrencies: ['USD', 'EUR', 'JPY', 'GBP', 'CAD', 'AUD', 'CHF', 'KRW'],
    officialLinks: [
      { label: 'OECD Official Portal', url: 'https://www.oecd.org/', kind: 'government' },
      { label: 'OECD Data Explorer', url: 'https://data-explorer.oecd.org/', kind: 'data_portal' },
    ],
  },
  {
    id: 'NATO',
    name: 'North Atlantic Treaty Organization',
    shortName: 'NATO',
    headquarters: 'Brussels, Belgium',
    hqCoords: {
      city: 'Brussels',
      label: 'NATO HQ (Brussels, Belgium)',
      lat: 50.878,
      lng: 4.426,
    },
    foundedYear: 1949,
    mandateFocus: 'Euro-Atlantic Collective Defense',
    summary:
      '32-nation transatlantic political and defense alliance across North America and Europe.',
    memberIso3s: NATO_MEMBER_ISO3S,
    memberCurrencies: ['USD', 'EUR', 'GBP', 'CAD', 'TRY', 'PLN', 'NOK', 'SEK'],
    officialLinks: [
      { label: 'NATO Official Portal', url: 'https://www.nato.int/', kind: 'treaty' },
    ],
  },
  {
    id: 'OPEC',
    name: 'OPEC Petroleum Producers',
    shortName: 'OPEC',
    headquarters: 'Vienna, Austria',
    hqCoords: {
      city: 'Vienna',
      label: 'OPEC Secretariat (Vienna)',
      lat: 48.2082,
      lng: 16.3738,
    },
    foundedYear: 1960,
    mandateFocus: 'Global Energy Supply Coordination',
    summary:
      'Intergovernmental oil-exporting organization coordinating petroleum production quotas and energy market stability.',
    memberIso3s: OPEC_MEMBER_ISO3S,
    memberCurrencies: ['SAR', 'AED', 'KWD', 'NGN', 'DZD', 'LYD', 'IQD'],
    officialLinks: [
      { label: 'OPEC Secretariat', url: 'https://www.opec.org/', kind: 'data_portal' },
    ],
  },
  {
    id: 'MERCOSUR',
    name: 'Mercosur (Southern Common Market)',
    shortName: 'Mercosur',
    headquarters: 'Montevideo, Uruguay',
    hqCoords: {
      city: 'Montevideo',
      label: 'Mercosur HQ (Montevideo)',
      lat: -34.9011,
      lng: -56.1645,
    },
    foundedYear: 1991,
    mandateFocus: 'South American Customs Union',
    summary:
      'South American trade and customs bloc uniting Brazil, Argentina, Uruguay, Paraguay, and Bolivia.',
    memberIso3s: MERCOSUR_MEMBER_ISO3S,
    memberCurrencies: ['BRL', 'ARS', 'UYU', 'PYG', 'BOB'],
    officialLinks: [
      { label: 'Mercosur Official', url: 'https://www.mercosur.int/en/', kind: 'treaty' },
    ],
  },
  {
    id: 'USMCA',
    name: 'USMCA North American Pact',
    shortName: 'USMCA',
    headquarters: 'Trilateral Secretariat (No fixed HQ)',
    hqCoords: null,
    foundedYear: 2020,
    mandateFocus: 'North American Free Trade Zone',
    summary:
      'Free trade pact governing goods, autos, digital trade, and investment across the United States, Canada, and Mexico.',
    memberIso3s: USMCA_MEMBER_ISO3S,
    memberCurrencies: ['USD', 'CAD', 'MXN'],
    officialLinks: [
      { label: 'USMCA Secretariat', url: 'https://can-mex-usa-sec.org/', kind: 'treaty' },
    ],
  },
  {
    id: 'SCO',
    name: 'Shanghai Cooperation Organisation',
    shortName: 'SCO',
    headquarters: 'Beijing, China',
    hqCoords: {
      city: 'Beijing',
      label: 'SCO Secretariat (Beijing)',
      lat: 39.9042,
      lng: 116.4074,
    },
    foundedYear: 2001,
    mandateFocus: 'Eurasian Security & Trade Corridor',
    summary:
      'Ten-member Eurasian intergovernmental organization coordinating regional security, energy transit, and local-currency trade.',
    memberIso3s: SCO_MEMBER_ISO3S,
    memberCurrencies: ['CNY', 'RUB', 'INR', 'PKR', 'KZT', 'UZS', 'IRR'],
    officialLinks: [
      { label: 'SCO Secretariat', url: 'https://eng.sectsco.org/', kind: 'government' },
    ],
  },
  {
    id: 'RCEP',
    name: 'Regional Comprehensive Economic Partnership',
    shortName: 'RCEP',
    headquarters: 'Jakarta, Indonesia',
    hqCoords: {
      city: 'Jakarta',
      label: 'RCEP / ASEAN Secretariat (Jakarta)',
      lat: -6.2088,
      lng: 106.8456,
    },
    foundedYear: 2020,
    mandateFocus: 'Asia-Pacific Mega Free Trade Area',
    summary:
      'World’s largest free trade agreement by GDP and population spanning ASEAN, China, Japan, South Korea, Australia, and New Zealand.',
    memberIso3s: RCEP_MEMBER_ISO3S,
    memberCurrencies: ['CNY', 'JPY', 'KRW', 'AUD', 'SGD', 'IDR', 'THB', 'MYR'],
    officialLinks: [
      { label: 'RCEP Portal (ASEAN)', url: 'https://rcepsec.org/', kind: 'treaty' },
    ],
  },
  {
    id: 'SAARC',
    name: 'South Asian Association for Regional Cooperation',
    shortName: 'SAARC',
    headquarters: 'Kathmandu, Nepal',
    hqCoords: {
      city: 'Kathmandu',
      label: 'SAARC Secretariat (Kathmandu)',
      lat: 27.7172,
      lng: 85.324,
    },
    foundedYear: 1985,
    mandateFocus: 'South Asian Regional Cooperation',
    summary:
      'Eight-nation South Asian diplomatic and development organization headquartered in Kathmandu.',
    memberIso3s: SAARC_MEMBER_ISO3S,
    memberCurrencies: ['INR', 'PKR', 'BDT', 'LKR', 'NPR', 'AFN', 'BTN', 'MVR'],
    officialLinks: [
      { label: 'SAARC Secretariat', url: 'https://www.saarc-sec.org/', kind: 'government' },
    ],
  },
  {
    id: 'ECOWAS',
    name: 'Economic Community of West African States',
    shortName: 'ECOWAS',
    headquarters: 'Abuja, Nigeria',
    hqCoords: {
      city: 'Abuja',
      label: 'ECOWAS Commission (Abuja)',
      lat: 9.0765,
      lng: 7.3986,
    },
    foundedYear: 1975,
    mandateFocus: 'West African Common Market',
    summary:
      'West African economic union coordinating cross-border customs, infrastructure, and monetary convergence.',
    memberIso3s: ECOWAS_MEMBER_ISO3S,
    memberCurrencies: ['NGN', 'GHS', 'XOF', 'GMD', 'GNF', 'SLL', 'CVE'],
    officialLinks: [
      { label: 'ECOWAS Commission', url: 'https://www.ecowas.int/', kind: 'government' },
    ],
  },
  {
    id: 'EFTA',
    name: 'European Free Trade Association',
    shortName: 'EFTA',
    headquarters: 'Geneva, Switzerland',
    hqCoords: {
      city: 'Geneva',
      label: 'EFTA HQ (Geneva, Switzerland)',
      lat: 46.2044,
      lng: 6.1432,
    },
    foundedYear: 1960,
    mandateFocus: 'Non-EU European Free Trade Area',
    summary:
      'Four-nation European free trade association comprising Switzerland, Norway, Iceland, and Liechtenstein.',
    memberIso3s: EFTA_MEMBER_ISO3S,
    memberCurrencies: ['CHF', 'NOK', 'ISK'],
    officialLinks: [
      { label: 'EFTA Official Portal', url: 'https://www.efta.int/', kind: 'treaty' },
    ],
  },
];

export const CURRENCY_ZONE_RECORDS: CurrencyZoneRecord[] = [
  {
    id: 'EUROZONE',
    shortName: 'Eurozone',
    name: 'Eurozone Monetary Union (EUR)',
    headquarters: 'Frankfurt, Germany (ECB)',
    hqCoords: {
      city: 'Frankfurt',
      label: 'ECB HQ (Frankfurt, Germany)',
      lat: 50.1109,
      lng: 8.6821,
    },
    foundedYear: 1999,
    mandateFocus: 'Single Currency Monetary Union',
    currencyLabel: 'EUR (21 states)',
    keyCurrencies: ['EUR'],
    description:
      'European Union member states sharing the Euro under European Central Bank monetary policy (including Bulgaria from 2026).',
    fillColor: '#2563EB',
    strokeColor: '#1E3A8A',
    swatchClass: 'bg-blue-600',
    focusLat: 48,
    focusLng: 11,
    focusAltitude: 1.45,
    zoom2D: 2.65,
    memberIso3s: EUROZONE_ISO3S,
    officialLinks: [
      { label: 'European Central Bank', url: 'https://www.ecb.europa.eu/', kind: 'central_bank' },
      { label: 'ECB Data Portal', url: 'https://data.ecb.europa.eu/', kind: 'data_portal' },
    ],
  },
  {
    id: 'CFA',
    shortName: 'CFA Franc',
    name: 'CFA Franc Zones (XOF / XAF)',
    headquarters: 'Dakar (BCEAO) & Yaounde (BEAC)',
    hqCoords: {
      city: 'Dakar',
      label: 'BCEAO HQ (Dakar, Senegal)',
      lat: 14.7167,
      lng: -17.4677,
    },
    foundedYear: 1945,
    mandateFocus: 'EUR-Pegged African Currency Unions',
    currencyLabel: 'XOF & XAF (14 states)',
    keyCurrencies: ['XOF', 'XAF'],
    description:
      'West African (BCEAO XOF) & Central African (BEAC XAF) monetary unions operating fixed EUR convertibility.',
    fillColor: '#0D9488',
    strokeColor: '#115E59',
    swatchClass: 'bg-teal-600',
    focusLat: 9,
    focusLng: 6,
    focusAltitude: 1.65,
    zoom2D: 2.35,
    memberIso3s: CFA_FRANC_ISO3S,
    officialLinks: [
      { label: 'BCEAO (West Africa)', url: 'https://www.bceao.int/', kind: 'central_bank' },
      { label: 'BEAC (Central Africa)', url: 'https://www.beac.int/', kind: 'central_bank' },
    ],
  },
  {
    id: 'GCC',
    shortName: 'GCC Peg',
    name: 'GCC Monetary & USD-Peg Zone',
    headquarters: 'Riyadh, Saudi Arabia',
    hqCoords: {
      city: 'Riyadh',
      label: 'GCC Secretariat (Riyadh)',
      lat: 24.7136,
      lng: 46.6753,
    },
    foundedYear: 1981,
    mandateFocus: 'Gulf USD-Anchored FX Regimes',
    currencyLabel: 'SAR, AED, QAR, OMR, BHD, KWD',
    keyCurrencies: ['SAR', 'AED', 'QAR', 'OMR', 'BHD', 'KWD'],
    description:
      'Gulf Cooperation Council states operating USD-pegged (and basket-anchored KWD) exchange rate regimes.',
    fillColor: '#D97706',
    strokeColor: '#78350F',
    swatchClass: 'bg-amber-600',
    focusLat: 24,
    focusLng: 47,
    focusAltitude: 1.45,
    zoom2D: 2.9,
    memberIso3s: GCC_ISO3S,
    officialLinks: [
      { label: 'GCC Secretariat', url: 'https://www.gcc-sg.org/en-us/', kind: 'government' },
      { label: 'Saudi Central Bank', url: 'https://www.sama.gov.sa/en-us/', kind: 'central_bank' },
    ],
  },
  {
    id: 'USD_ZONE',
    shortName: 'USD Zone',
    name: 'US Dollarized Sovereign Zone',
    headquarters: 'Washington, D.C. (Federal Reserve)',
    hqCoords: {
      city: 'Washington, D.C.',
      label: 'Federal Reserve HQ (Washington, D.C.)',
      lat: 38.8951,
      lng: -77.0364,
    },
    foundedYear: 1792,
    mandateFocus: 'Official Sovereign Dollarization',
    currencyLabel: 'USD (8 sovereign states)',
    keyCurrencies: ['USD'],
    description:
      'Sovereign nations using the United States Dollar (USD) as their sole or official legal tender.',
    fillColor: '#0F766E',
    strokeColor: '#134E4A',
    swatchClass: 'bg-teal-700',
    focusLat: 24,
    focusLng: -84,
    focusAltitude: 2.05,
    zoom2D: 1.55,
    memberIso3s: USD_ZONE_ISO3S,
    officialLinks: [
      { label: 'Federal Reserve System', url: 'https://www.federalreserve.gov/', kind: 'central_bank' },
    ],
  },
  {
    id: 'ECCU',
    shortName: 'ECCU (XCD)',
    name: 'Eastern Caribbean Currency Union',
    headquarters: 'Basseterre, Saint Kitts & Nevis',
    hqCoords: {
      city: 'Basseterre',
      label: 'ECCB HQ (Basseterre)',
      lat: 17.3026,
      lng: -62.7177,
    },
    foundedYear: 1983,
    mandateFocus: 'USD-Pegged Caribbean Monetary Union',
    currencyLabel: 'XCD (2.70 per USD)',
    keyCurrencies: ['XCD'],
    description:
      'Six sovereign Caribbean nations sharing the Eastern Caribbean Dollar (XCD) issued by the ECCB.',
    fillColor: '#0891B2',
    strokeColor: '#164E63',
    swatchClass: 'bg-cyan-600',
    focusLat: 15,
    focusLng: -61,
    focusAltitude: 1.25,
    zoom2D: 3.4,
    memberIso3s: ECCU_ISO3S,
    officialLinks: [
      { label: 'Eastern Caribbean Central Bank', url: 'https://www.eccb-centralbank.org/', kind: 'central_bank' },
    ],
  },
  {
    id: 'CMA_ZAR',
    shortName: 'CMA (ZAR)',
    name: 'Common Monetary Area (ZAR Peg)',
    headquarters: 'Pretoria, South Africa (SARB)',
    hqCoords: {
      city: 'Pretoria',
      label: 'SARB HQ (Pretoria, South Africa)',
      lat: -25.7479,
      lng: 28.2293,
    },
    foundedYear: 1986,
    mandateFocus: 'Southern African Rand Parity Union',
    currencyLabel: 'ZAR, NAD, LSL, SZL (1:1 parity)',
    keyCurrencies: ['ZAR', 'NAD', 'LSL', 'SZL'],
    description:
      'Southern African monetary area linking South Africa, Namibia, Lesotho, and Eswatini at 1:1 parity with the Rand.',
    fillColor: '#7C3AED',
    strokeColor: '#4C1D95',
    swatchClass: 'bg-violet-600',
    focusLat: -25,
    focusLng: 24,
    focusAltitude: 1.45,
    zoom2D: 2.8,
    memberIso3s: CMA_ZAR_ISO3S,
    officialLinks: [
      { label: 'South African Reserve Bank', url: 'https://www.resbank.co.za/', kind: 'central_bank' },
    ],
  },
  {
    id: 'CHF_UNION',
    shortName: 'CHF Union',
    name: 'Swiss Franc Monetary Area',
    headquarters: 'Zurich, Switzerland (SNB)',
    hqCoords: {
      city: 'Zurich',
      label: 'SNB HQ (Zurich, Switzerland)',
      lat: 47.3769,
      lng: 8.5417,
    },
    foundedYear: 1924,
    mandateFocus: 'Alpine Safe-Haven Currency Union',
    currencyLabel: 'CHF (Switzerland & Liechtenstein)',
    keyCurrencies: ['CHF'],
    description:
      'Customs and monetary union sharing the Swiss Franc (CHF) under Swiss National Bank stewardship.',
    fillColor: '#E11D48',
    strokeColor: '#881337',
    swatchClass: 'bg-rose-600',
    focusLat: 47,
    focusLng: 8.5,
    focusAltitude: 1.25,
    zoom2D: 4.2,
    memberIso3s: CHF_UNION_ISO3S,
    officialLinks: [
      { label: 'Swiss National Bank', url: 'https://www.snb.ch/en/', kind: 'central_bank' },
    ],
  },
  {
    id: 'INR_PEG',
    shortName: 'INR Area',
    name: 'INR Pegged & Cross-Border Area',
    headquarters: 'Mumbai, India (RBI)',
    hqCoords: {
      city: 'Mumbai',
      label: 'RBI HQ (Mumbai, India)',
      lat: 18.9322,
      lng: 72.8325,
    },
    foundedYear: 1935,
    mandateFocus: 'South Asian Fixed INR Pegs & UPI',
    currencyLabel: 'INR, BTN (1:1), NPR (1.60)',
    keyCurrencies: ['INR', 'BTN', 'NPR'],
    description:
      'Indian Rupee currency anchor supporting fixed sovereign pegs for Bhutan (BTN) and Nepal (NPR) plus UPI settlement.',
    fillColor: '#EA580C',
    strokeColor: '#9A3412',
    swatchClass: 'bg-orange-600',
    focusLat: 23,
    focusLng: 80,
    focusAltitude: 1.55,
    zoom2D: 2.6,
    memberIso3s: INR_PEG_ISO3S,
    officialLinks: [
      { label: 'Reserve Bank of India', url: 'https://www.rbi.org.in/', kind: 'central_bank' },
    ],
  },
];

const BLOC_STYLE_META: Record<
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
  EU: { fillColor: '#3B82F6', strokeColor: '#1E40AF', swatchClass: 'bg-blue-500', focusLat: 50, focusLng: 13, focusAltitude: 1.45, zoom2D: 2.6, currencyLabel: 'EUR & EU Currencies' },
  ASEAN: { fillColor: '#14B8A6', strokeColor: '#0F766E', swatchClass: 'bg-teal-500', focusLat: 10, focusLng: 108, focusAltitude: 1.55, zoom2D: 2.5, currencyLabel: 'IDR, SGD, MYR, THB, VND, PHP' },
  BRICS: { fillColor: '#F59E0B', strokeColor: '#92400E', swatchClass: 'bg-amber-500', focusLat: 18, focusLng: 55, focusAltitude: 2.25, zoom2D: 1.15, currencyLabel: 'INR, CNY, BRL, RUB, ZAR, AED, EGP, IDR' },
  G7: { fillColor: '#6366F1', strokeColor: '#3730A3', swatchClass: 'bg-indigo-500', focusLat: 45, focusLng: -30, focusAltitude: 2.2, zoom2D: 1.25, currencyLabel: 'USD, EUR, GBP, JPY, CAD' },
  G20: { fillColor: '#0EA5E9', strokeColor: '#0369A1', swatchClass: 'bg-sky-500', focusLat: 20, focusLng: 20, focusAltitude: 2.35, zoom2D: 1.0, currencyLabel: '19 Sovereign Reserve & Emerging FX' },
  QUAD: { fillColor: '#A855F7', strokeColor: '#6B21A8', swatchClass: 'bg-purple-500', focusLat: 12, focusLng: 135, focusAltitude: 2.25, zoom2D: 1.15, currencyLabel: 'INR, USD, JPY, AUD' },
  AU: { fillColor: '#22C55E', strokeColor: '#166534', swatchClass: 'bg-green-500', focusLat: 3, focusLng: 20, focusAltitude: 1.85, zoom2D: 1.9, currencyLabel: 'ZAR, NGN, EGP, KES, MAD, XOF' },
  OECD: { fillColor: '#0284C7', strokeColor: '#075985', swatchClass: 'bg-sky-600', focusLat: 40, focusLng: -20, focusAltitude: 2.25, zoom2D: 1.1, currencyLabel: 'USD, EUR, JPY, GBP, CHF, KRW' },
  NATO: { fillColor: '#1D4ED8', strokeColor: '#1E3A8A', swatchClass: 'bg-blue-700', focusLat: 50, focusLng: -25, focusAltitude: 2.05, zoom2D: 1.35, currencyLabel: 'USD, EUR, GBP, CAD, TRY, PLN' },
  OPEC: { fillColor: '#CA8A04', strokeColor: '#713F12', swatchClass: 'bg-yellow-600', focusLat: 16, focusLng: 20, focusAltitude: 2.05, zoom2D: 1.45, currencyLabel: 'SAR, AED, KWD, NGN, DZD' },
  MERCOSUR: { fillColor: '#16A34A', strokeColor: '#14532D', swatchClass: 'bg-green-600', focusLat: -22, focusLng: -58, focusAltitude: 1.65, zoom2D: 2.1, currencyLabel: 'BRL, ARS, UYU, PYG, BOB' },
  USMCA: { fillColor: '#0F766E', strokeColor: '#115E59', swatchClass: 'bg-teal-700', focusLat: 42, focusLng: -100, focusAltitude: 1.85, zoom2D: 1.75, currencyLabel: 'USD, CAD, MXN' },
  SCO: { fillColor: '#DC2626', strokeColor: '#7F1D1D', swatchClass: 'bg-red-600', focusLat: 40, focusLng: 78, focusAltitude: 2.05, zoom2D: 1.4, currencyLabel: 'CNY, RUB, INR, PKR, KZT' },
  RCEP: { fillColor: '#0D9488', strokeColor: '#134E4A', swatchClass: 'bg-teal-600', focusLat: 12, focusLng: 118, focusAltitude: 1.95, zoom2D: 1.55, currencyLabel: 'CNY, JPY, KRW, AUD, SGD, IDR' },
  SAARC: { fillColor: '#EA580C', strokeColor: '#9A3412', swatchClass: 'bg-orange-600', focusLat: 23, focusLng: 79, focusAltitude: 1.5, zoom2D: 2.5, currencyLabel: 'INR, PKR, BDT, LKR, NPR' },
  ECOWAS: { fillColor: '#059669', strokeColor: '#064E3B', swatchClass: 'bg-emerald-600', focusLat: 11, focusLng: -4, focusAltitude: 1.45, zoom2D: 2.8, currencyLabel: 'NGN, GHS, XOF, GMD' },
  EFTA: { fillColor: '#4F46E5', strokeColor: '#312E81', swatchClass: 'bg-indigo-600', focusLat: 56, focusLng: 8, focusAltitude: 1.45, zoom2D: 2.6, currencyLabel: 'CHF, NOK, ISK' },
};

export const MAP_OVERLAY_ZONES: MapOverlayZone[] = [
  ...REGIONAL_BLOCS.map((b): MapOverlayZone => {
    const meta = BLOC_STYLE_META[b.id] ?? {
      fillColor: '#0F4C5C',
      strokeColor: '#082F3A',
      swatchClass: 'bg-primary',
      focusLat: 20,
      focusLng: 20,
      focusAltitude: 2.1,
      zoom2D: 1.25,
      currencyLabel: b.memberCurrencies.join(', '),
    };
    return {
      id: b.id,
      shortName: b.shortName,
      name: `${b.name}`,
      category: 'bloc',
      headquarters: b.headquarters,
      hqCoords: b.hqCoords,
      foundedYear: b.foundedYear,
      mandateFocus: b.mandateFocus,
      currencyLabel: meta.currencyLabel,
      keyCurrencies: b.memberCurrencies,
      officialUrl: b.officialLinks[0]?.url ?? null,
      description: b.summary,
      fillColor: meta.fillColor,
      strokeColor: meta.strokeColor,
      swatchClass: meta.swatchClass,
      focusLat: meta.focusLat,
      focusLng: meta.focusLng,
      focusAltitude: meta.focusAltitude,
      zoom2D: meta.zoom2D,
      memberIso3s: b.memberIso3s,
    };
  }),
  ...CURRENCY_ZONE_RECORDS.map((cz): MapOverlayZone => ({
    id: cz.id,
    shortName: cz.shortName,
    name: cz.name,
    category: 'currency_zone',
    headquarters: cz.headquarters,
    hqCoords: cz.hqCoords,
    foundedYear: cz.foundedYear,
    mandateFocus: cz.mandateFocus,
    currencyLabel: cz.currencyLabel,
    keyCurrencies: cz.keyCurrencies,
    officialUrl: cz.officialLinks[0]?.url ?? null,
    description: cz.description,
    fillColor: cz.fillColor,
    strokeColor: cz.strokeColor,
    swatchClass: cz.swatchClass,
    focusLat: cz.focusLat,
    focusLng: cz.focusLng,
    focusAltitude: cz.focusAltitude,
    zoom2D: cz.zoom2D,
    memberIso3s: cz.memberIso3s,
  })),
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
