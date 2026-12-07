import fs from 'node:fs';
import path from 'node:path';

const SOURCE_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson';

const OUT_PATH = path.resolve('public', 'data', 'countries.geojson');

function resolveIso3(props) {
  const candidates = [props.ISO_A3, props.ISO_A3_EH, props.ADM0_A3, props.GU_A3];
  for (const val of candidates) {
    if (typeof val === 'string' && /^[A-Z]{3}$/.test(val) && val !== '-99') {
      return val;
    }
  }
  return null;
}

function roundCoords(coords) {
  if (typeof coords[0] === 'number') {
    return [Number(coords[0].toFixed(3)), Number(coords[1].toFixed(3))];
  }
  return coords.map(roundCoords);
}

async function main() {
  console.log('Downloading Natural Earth 110m countries GeoJSON...');
  const res = await fetch(SOURCE_URL, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) {
    throw new Error(`Download failed with HTTP ${res.status}`);
  }
  const raw = await res.json();
  if (!Array.isArray(raw.features)) {
    throw new Error('Unexpected GeoJSON format: missing features array');
  }

  const normalizedFeatures = [];
  for (const feature of raw.features) {
    const props = feature.properties ?? {};
    const iso3 = resolveIso3(props);
    if (!iso3 || iso3 === 'ATA') continue; // Skip Antarctica or unmapped features

    const name = props.NAME_LONG || props.NAME || props.ADMIN || iso3;
    const lat = typeof props.LABEL_Y === 'number' ? Number(props.LABEL_Y.toFixed(3)) : null;
    const lng = typeof props.LABEL_X === 'number' ? Number(props.LABEL_X.toFixed(3)) : null;

    normalizedFeatures.push({
      type: 'Feature',
      properties: {
        ISO_A3: iso3,
        NAME: props.NAME || name,
        NAME_LONG: name,
        LABEL_Y: lat,
        LABEL_X: lng,
      },
      geometry: {
        type: feature.geometry.type,
        coordinates: roundCoords(feature.geometry.coordinates),
      },
    });
  }

  const output = {
    type: 'FeatureCollection',
    features: normalizedFeatures,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(output) + '\n', 'utf8');

  const sizeKb = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
  const fra = normalizedFeatures.find((f) => f.properties.ISO_A3 === 'FRA');
  const nor = normalizedFeatures.find((f) => f.properties.ISO_A3 === 'NOR');

  console.log(`Saved ${normalizedFeatures.length} countries to public/data/countries.geojson (${sizeKb} KB)`);
  console.log(`France ISO_A3: ${fra?.properties?.ISO_A3 ?? 'MISSING'}, Norway ISO_A3: ${nor?.properties?.ISO_A3 ?? 'MISSING'}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
