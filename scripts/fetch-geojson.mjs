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

function signedArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    area += x1 * y2 - x2 * y1;
  }
  return area / 2;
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

  return ring.filter((_, idx) => keep[idx] === 1);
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

function densifyRing(ring, maxStepDeg = 1.4) {
  if (!Array.isArray(ring) || ring.length < 4) return ring;
  const out = [];
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    if (out.length === 0 || out[out.length - 1][0] !== x1 || out[out.length - 1][1] !== y1) {
      out.push([x1, y1]);
    }
    const dx = x2 - x1;
    const dy = y2 - y1;
    const span = Math.max(Math.abs(dx), Math.abs(dy));
    if (span > maxStepDeg && Math.abs(dx) < 180) {
      const steps = Math.ceil(span / maxStepDeg);
      for (let s = 1; s < steps; s++) {
        const rx = Number((x1 + (dx * s) / steps).toFixed(3));
        const ry = Number((y1 + (dy * s) / steps).toFixed(3));
        const prev = out[out.length - 1];
        if (prev[0] !== rx || prev[1] !== ry) {
          out.push([rx, ry]);
        }
      }
    }
  }
  const first = out[0];
  const last = out[out.length - 1];
  if (first && (!last || first[0] !== last[0] || first[1] !== last[1])) {
    out.push([first[0], first[1]]);
  }
  return out.length >= 4 ? out : ring;
}

function normalizeRing(rawRing, wantClockwise) {
  const deduped = [];
  for (const pt of rawRing) {
    const rx = Number(pt[0].toFixed(3));
    const ry = Number(pt[1].toFixed(3));
    const prev = deduped[deduped.length - 1];
    if (!prev || prev[0] !== rx || prev[1] !== ry) {
      deduped.push([rx, ry]);
    }
  }
  if (deduped.length < 3) return null;
  const first = deduped[0];
  const last = deduped[deduped.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    deduped.push([first[0], first[1]]);
  }
  if (deduped.length < 4) return null;

  const area = signedArea(deduped);
  if (Math.abs(area) < 1e-7) return null;

  // d3-geo / three-conic-polygon-geometry expects clockwise outer rings (area < 0)
  // and counter-clockwise inner holes (area > 0)
  if ((wantClockwise && area > 0) || (!wantClockwise && area < 0)) {
    deduped.reverse();
  }
  return densifyRing(deduped, 1.4);
}

function simplifyGeometry(geometry, epsilon, minSpan, keepHoles = false) {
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

    const outer = normalizeRing(simplifyRing(outerRaw, epsilon), true);
    if (!outer) continue;

    const rings = [outer];
    if (keepHoles && poly.length > 1) {
      for (let h = 1; h < poly.length; h++) {
        const hSpan = ringSpan(poly[h]);
        if (hSpan.dx < minSpan && hSpan.dy < minSpan) continue;
        const hole = normalizeRing(simplifyRing(poly[h], epsilon), false);
        if (hole) rings.push(hole);
      }
    }
    cleanedPolys.push(rings);
  }

  if (cleanedPolys.length === 0 && largestOuter) {
    const fallback = normalizeRing(simplifyRing(largestOuter, epsilon * 0.4), true);
    if (fallback) cleanedPolys.push([fallback]);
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

  const indiaSoiGeometry = simplifyGeometry(indiaRaw.features[0].geometry, 0.025, 0.25, true);
  const byIso3 = new Map();

  for (const feature of worldRaw.features) {
    const props = feature.properties ?? {};
    const iso3 = resolveIso3(props);
    if (!iso3 || iso3 === 'ATA' || iso3 === 'KAS') continue;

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

    const simpGeom = simplifyGeometry(feature.geometry, 0.055, 0.25, false);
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

  let badWinding = 0;
  for (const f of normalizedFeatures) {
    for (const poly of f.geometry.coordinates) {
      if (signedArea(poly[0]) >= 0) badWinding++;
    }
  }
  if (badWinding > 0) {
    throw new Error(`Found ${badWinding} polygons with non-clockwise outer rings`);
  }

  const output = {
    type: 'FeatureCollection',
    features: normalizedFeatures,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(output) + '\n', 'utf8');

  const sizeKb = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
  console.log(`Saved ${normalizedFeatures.length} unique countries to public/data/countries.geojson (${sizeKb} KB, badWinding=${badWinding})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
