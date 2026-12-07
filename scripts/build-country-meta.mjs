import fs from 'node:fs';
import path from 'node:path';

const geo = JSON.parse(fs.readFileSync(path.resolve('public/data/countries.geojson'), 'utf8'));
const res = await fetch('https://cdn.jsdelivr.net/npm/world-countries@5/countries.json', {
  signal: AbortSignal.timeout(15000),
});
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const wc = await res.json();
const byIso3 = new Map(wc.map((c) => [c.cca3, c]));

const meta = geo.features.map((f) => {
  const iso3 = f.properties.ISO_A3;
  const match = byIso3.get(iso3);
  const currencies = Object.entries(match?.currencies ?? {});
  const currencyCode = currencies[0]?.[0] ?? null;
  const currencyName = currencies[0]?.[1]?.name ?? null;
  const lat = f.properties.LABEL_Y ?? match?.latlng?.[0] ?? 0;
  const lng = f.properties.LABEL_X ?? match?.latlng?.[1] ?? 0;
  return {
    iso3,
    cca2: match?.cca2 ?? null,
    name: match?.name?.common ?? f.properties.NAME,
    currency_code: currencyCode,
    currency_name: currencyName,
    lat,
    lng,
  };
}).sort((a, b) => a.name.localeCompare(b.name));

fs.writeFileSync(
  path.resolve('public/data/country-meta.json'),
  JSON.stringify(meta) + '\n',
  'utf8'
);
console.log(`Generated public/data/country-meta.json (${meta.length} countries, ${(fs.statSync(path.resolve('public/data/country-meta.json')).size / 1024).toFixed(1)} KB)`);
