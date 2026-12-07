import fs from 'node:fs';
import path from 'node:path';

const WORLD_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson';
const INDIA_SOI_URL =
  'https://raw.githubusercontent.com/datameet/maps/master/Country/india-soi.geojson';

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

function perpDist(pt, lineStart, lineEnd) {
  const [x, y] = pt;
  const [x1, y1] = lineStart;
  const [x2, y2] = lineEnd;
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) return Math.hypot(x - x1, y - y1);
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

function simplifyRing(ring, epsilon) {
  if (!Array.isArray(ring) || ring.length <= 4) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = 1;
  keep[ring.length - 1] = 1;

  const stack = [[0, ring.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop();
    let maxDist = 0;
    let maxIdx = -1;
    for (let i = start + 1; i < end; i++) {
      const d = perpDist(ring[i], ring[start], ring[end]);
      if (d > maxDist) {
        maxDist = d;
        maxIdx = i;
      }
    }
    if (maxDist > epsilon && maxIdx !== -1) {
      keep[maxIdx] = 1;
      stack.push([start, maxIdx], [maxIdx, end]);
    }
  }

  const simplified = ring.filter((_, idx) => keep[idx] === 1);
  return simplified.length >= 4 ? simplified : [];
}

function ringSpan(ring) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { dx: maxX - minX, dy: maxY - minY, areaProxy: (maxX - minX) * (maxY - minY) };
}

function closeAndRound(outer) {
  const first = outer[0];
  const last = outer[outer.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    outer.push([first[0], first[1]]);
  }
  return [roundCoords(outer)];
}

function simplifyGeometry(geometry, epsilon, minSpan) {
  const polys =
    geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;

  const cleanedPolys = [];
  let largestOuter = null;
  let largestArea = -1;

  for (const poly of polys) {
    const outerRaw = poly[0];
    if (!outerRaw) continue;
    const span = ringSpan(outerRaw);
    if (span.areaProxy > largestArea) {
      largestArea = span.areaProxy;
      largestOuter = outerRaw;
    }
    if (span.dx < minSpan && span.dy < minSpan) continue;

    const outer = simplifyRing(outerRaw, epsilon);
    if (outer.length < 4) continue;
    cleanedPolys.push(closeAndRound(outer));
  }

  if (cleanedPolys.length === 0 && largestOuter) {
    const fallback = simplifyRing(largestOuter, epsilon * 0.4);
    if (fallback.length >= 4) {
      cleanedPolys.push(closeAndRound(fallback));
    }
  }

  return {
    type: 'MultiPolygon',
    coordinates: cleanedPolys,
  };
}

async function main() {
  console.log('Downloading Natural Earth 50m countries + Survey of India official boundary...');
  const [worldRes, indiaRes] = await Promise.all([
    fetch(WORLD_URL, { signal: AbortSignal.timeout(45000) }),
    fetch(INDIA_SOI_URL, { signal: AbortSignal.timeout(45000) }),
  ]);

  if (!worldRes.ok) throw new Error(`World GeoJSON failed: HTTP ${worldRes.status}`);
  if (!indiaRes.ok) throw new Error(`India SOI GeoJSON failed: HTTP ${indiaRes.status}`);

  const worldRaw = await worldRes.json();
  const indiaRaw = await indiaRes.json();

  if (!Array.isArray(worldRaw.features) || !Array.isArray(indiaRaw.features) || !indiaRaw.features[0]) {
    throw new Error('Unexpected GeoJSON payload format');
  }

  const indiaSoiGeometry = simplifyGeometry(indiaRaw.features[0].geometry, 0.028, 0.25);
  const byIso3 = new Map();

  for (const feature of worldRaw.features) {
    const props = feature.properties ?? {};
    const iso3 = resolveIso3(props);
    if (!iso3 || iso3 === 'ATA') continue;

    if (iso3 === 'IND') {
      byIso3.set('IND', {
        type: 'Feature',
        properties: {
          ISO_A3: 'IND',
          NAME: 'India',
          NAME_LONG: 'India',
          LABEL_Y: 22.5,
          LABEL_X: 79.0,
        },
        geometry: indiaSoiGeometry,
      });
      continue;
    }

    const simpGeom = simplifyGeometry(feature.geometry, 0.075, 0.25);
    if (simpGeom.coordinates.length === 0) continue;

    const existing = byIso3.get(iso3);
    if (existing) {
      existing.geometry.coordinates.push(...simpGeom.coordinates);
      continue;
    }

    const name = props.NAME_LONG || props.NAME || props.ADMIN || iso3;
    const lat = typeof props.LABEL_Y === 'number' ? Number(props.LABEL_Y.toFixed(3)) : null;
    const lng = typeof props.LABEL_X === 'number' ? Number(props.LABEL_X.toFixed(3)) : null;

    byIso3.set(iso3, {
      type: 'Feature',
      properties: {
        ISO_A3: iso3,
        NAME: props.NAME || name,
        NAME_LONG: name,
        LABEL_Y: lat,
        LABEL_X: lng,
      },
      geometry: simpGeom,
    });
  }

  const normalizedFeatures = Array.from(byIso3.values());
  const output = {
    type: 'FeatureCollection',
    features: normalizedFeatures,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(output) + '\n', 'utf8');

  const sizeKb = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
  let maxIndLat = -Infinity;
  for (const poly of indiaSoiGeometry.coordinates) {
    for (const [, y] of poly[0]) {
      if (y > maxIndLat) maxIndLat = y;
    }
  }
  console.log(`Saved ${normalizedFeatures.length} unique countries to public/data/countries.geojson (${sizeKb} KB)`);
  console.log(`IND polygons: ${indiaSoiGeometry.coordinates.length}, northernmost lat: ${maxIndLat.toFixed(2)}N`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});