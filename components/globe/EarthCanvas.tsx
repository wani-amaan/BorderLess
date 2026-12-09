'use client';

import Globe, { type GlobeInstance } from 'globe.gl';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { CountryMetaItem, GeoFeature } from '@/lib/data/geoCurrency';
import type { ZoneHqMarker } from '@/components/globe/FlatMapFallback';

interface ArcDatum {
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
}

interface GlobeLabelItem {
  lat: number;
  lng: number;
  text: string;
  size: number;
  color: string;
  dotRadius: number;
  altitude: number;
}

export interface MapZoomCommand {
  seq: number;
  type: 'in' | 'out' | 'reset';
}

export interface ZoneCameraFocus {
  id: string;
  lat: number;
  lng: number;
  altitude: number;
}

interface EarthCanvasProps {
  features: GeoFeature[];
  fromIso3: string | null;
  toIso3: string | null;
  selectedIso3: string | null;
  fromCountry: CountryMetaItem | null;
  toCountry: CountryMetaItem | null;
  focusCountry: CountryMetaItem | null;
  zoneMemberIso3s?: string[];
  zoneFillColor?: string | null;
  zoneStrokeColor?: string | null;
  zoneFocus?: ZoneCameraFocus | null;
  zoneHq?: ZoneHqMarker | null;
  countriesMeta?: CountryMetaItem[];
  zoomCommand: MapZoomCommand | null;
  onSelectIso3: (iso3: string) => void;
}

interface PolygonGroup extends THREE.Group {
  __globeObjType?: string;
  __defaultCapMaterial?: THREE.MeshBasicMaterial;
  __data?: { data?: GeoFeature };
}

function detectSoftwareWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(renderer);
  } catch {
    return false;
  }
}

function computeFeatureLatLng(feature: GeoFeature): [number, number] | null {
  const outerRings: number[][][] =
    feature.geometry.type === 'Polygon'
      ? [(feature.geometry.coordinates as number[][][])[0] ?? []]
      : (feature.geometry.coordinates as number[][][][]).map((p) => p[0] ?? []);

  let bestRing: number[][] = [];
  let bestArea = -1;

  for (const ring of outerRings) {
    if (ring.length === 0) continue;
    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const [lng, lat] of ring) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    const spanLng = maxLng - minLng;
    const area = (spanLng > 180 ? 360 - spanLng : spanLng) * (maxLat - minLat);
    if (area > bestArea) {
      bestArea = area;
      bestRing = ring;
    }
  }

  if (bestRing.length === 0) return null;
  let sumLat = 0;
  let sumLng = 0;
  for (const [lng, lat] of bestRing) {
    sumLng += lng;
    sumLat += lat;
  }
  return [sumLat / bestRing.length, sumLng / bestRing.length];
}

function getPolygonColors(
  iso: string | undefined,
  selectedIso3: string | null,
  fromIso3: string | null,
  toIso3: string | null,
  zoneSet: Set<string>,
  zoneFillColor: string | null,
  zoneStrokeColor: string | null
): { cap: string; stroke: string } {
  if (iso && iso === selectedIso3) {
    return { cap: '#C26A1B', stroke: '#7C2D12' };
  }
  if (iso && iso === fromIso3) {
    return { cap: '#0F4C5C', stroke: '#082F3A' };
  }
  if (iso && iso === toIso3) {
    return { cap: '#15803D', stroke: '#0A4620' };
  }
  if (iso && zoneSet.has(iso) && zoneFillColor) {
    return { cap: zoneFillColor, stroke: zoneStrokeColor ?? '#1E293B' };
  }
  return { cap: '#FAF8F2', stroke: '#64748B' };
}

export default function EarthCanvas({
  features,
  fromIso3,
  toIso3,
  selectedIso3,
  fromCountry,
  toCountry,
  focusCountry,
  zoneMemberIso3s = [],
  zoneFillColor = null,
  zoneStrokeColor = null,
  zoneFocus = null,
  zoneHq = null,
  countriesMeta = [],
  zoomCommand,
  onSelectIso3,
}: EarthCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const globeRef = useRef<GlobeInstance | null>(null);
  const isSoftwareRef = useRef<boolean>(false);
  const onSelectRef = useRef(onSelectIso3);
  const lastFocusIsoRef = useRef<string | null>(null);
  const lastZoneFocusIdRef = useRef<string | null>(null);

  const zoneSet = useMemo(() => new Set(zoneMemberIso3s), [zoneMemberIso3s]);

  const stateRef = useRef<{
    fromIso3: string | null;
    toIso3: string | null;
    selectedIso3: string | null;
    zoneSet: Set<string>;
    zoneFillColor: string | null;
    zoneStrokeColor: string | null;
  }>({
    fromIso3,
    toIso3,
    selectedIso3,
    zoneSet,
    zoneFillColor,
    zoneStrokeColor,
  });

  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragDistanceRef = useRef<number>(0);

  useEffect(() => {
    onSelectRef.current = onSelectIso3;
  }, [onSelectIso3]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const isSoftware = detectSoftwareWebGL();
    isSoftwareRef.current = isSoftware;

    const oceanMaterial = new THREE.MeshLambertMaterial({
      color: new THREE.Color('#A7CEE3'),
      emissive: new THREE.Color('#6A9BB8'),
    });

    const globe = new Globe(el, {
      animateIn: false,
      rendererConfig: {
        antialias: !isSoftware,
        alpha: true,
        powerPreference: 'high-performance',
      },
    })
      .backgroundColor('rgba(0,0,0,0)')
      .globeMaterial(oceanMaterial)
      .showAtmosphere(!isSoftware)
      .atmosphereColor('#93C5DF')
      .atmosphereAltitude(0.1)
      .showGraticules(false)
      .polygonsTransitionDuration(0)
      .polygonCapCurvatureResolution(isSoftware ? 4 : 2.5)
      .polygonSideColor(() => '')
      .polygonAltitude((obj: object) => {
        const iso = (obj as GeoFeature).properties.ISO_A3;
        return iso === 'IND' ? 0.022 : 0.018;
      })
      .polygonStrokeColor((obj: object) => {
        const iso = (obj as GeoFeature).properties.ISO_A3;
        const {
          selectedIso3: sel,
          fromIso3: fr,
          toIso3: to,
          zoneSet: zs,
          zoneFillColor: zf,
          zoneStrokeColor: zst,
        } = stateRef.current;
        return getPolygonColors(iso, sel, fr, to, zs, zf, zst).stroke;
      })
      .polygonCapColor((obj: object) => {
        const iso = (obj as GeoFeature).properties.ISO_A3;
        const {
          selectedIso3: sel,
          fromIso3: fr,
          toIso3: to,
          zoneSet: zs,
          zoneFillColor: zf,
          zoneStrokeColor: zst,
        } = stateRef.current;
        return getPolygonColors(iso, sel, fr, to, zs, zf, zst).cap;
      })
      .polygonLabel((obj: object) => {
        const f = obj as GeoFeature;
        return `<div style="padding:5px 9px;background:#ffffff;border:1px solid #d2ccc0;border-radius:6px;font-size:11px;color:#111827;box-shadow:0 4px 12px rgba(17,24,39,0.12);"><strong>${f.properties.NAME}</strong> <span style="color:#5c6470;font-family:monospace;">(${f.properties.ISO_A3})</span></div>`;
      })
      .onPolygonHover((hoverObj: object | null) => {
        el.style.cursor = hoverObj ? 'pointer' : 'grab';
      })
      .onPolygonClick((clickedObj: object) => {
        if (dragDistanceRef.current > 8) return;
        const f = clickedObj as GeoFeature;
        if (f?.properties?.ISO_A3) {
          onSelectRef.current(f.properties.ISO_A3);
        }
      });

    const controls = globe.controls();
    controls.enableDamping = !isSoftware;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;
    controls.minDistance = 145;
    controls.maxDistance = 420;
    globe.pointOfView({ lat: 22, lng: 78, altitude: 2.05 }, 0);

    const renderer = globe.renderer();
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(
      isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    );

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
      dragDistanceRef.current = 0;
    };
    const handlePointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPosRef.current.x;
      const dy = e.clientY - pointerDownPosRef.current.y;
      dragDistanceRef.current = Math.hypot(dx, dy);
    };

    el.addEventListener('pointerdown', handlePointerDown, { passive: true });
    el.addEventListener('pointerup', handlePointerUp, { passive: true });

    const resize = () => {
      if (!el) return;
      globe.width(el.clientWidth || 560).height(el.clientHeight || 420);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(el);

    globeRef.current = globe;

    return () => {
      ro.disconnect();
      el.removeEventListener('pointerdown', handlePointerDown);
      el.removeEventListener('pointerup', handlePointerUp);
      globe._destructor();
      el.innerHTML = '';
      globeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || features.length === 0) return;
    globe.polygonsData(features);
  }, [features]);

  useEffect(() => {
    stateRef.current.fromIso3 = fromIso3;
    stateRef.current.toIso3 = toIso3;
    stateRef.current.selectedIso3 = selectedIso3;
    stateRef.current.zoneSet = zoneSet;
    stateRef.current.zoneFillColor = zoneFillColor;
    stateRef.current.zoneStrokeColor = zoneStrokeColor;

    const globe = globeRef.current;
    if (!globe) return;

    globe.scene().traverse((obj) => {
      const polyGroup = obj as PolygonGroup;
      if (polyGroup.__globeObjType !== 'polygon') return;
      const iso = polyGroup.__data?.data?.properties?.ISO_A3;
      const { cap, stroke } = getPolygonColors(
        iso,
        selectedIso3,
        fromIso3,
        toIso3,
        zoneSet,
        zoneFillColor,
        zoneStrokeColor
      );

      if (polyGroup.__defaultCapMaterial) {
        polyGroup.__defaultCapMaterial.color.set(cap);
      }
      const strokeObj = polyGroup.children[1] as THREE.LineSegments | undefined;
      if (strokeObj?.material && 'color' in strokeObj.material) {
        (strokeObj.material as THREE.LineBasicMaterial).color.set(stroke);
      }
    });
  }, [
    features,
    fromIso3,
    toIso3,
    selectedIso3,
    zoneSet,
    zoneFillColor,
    zoneStrokeColor,
  ]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const metaByIso = new Map<string, CountryMetaItem>();
    for (const m of countriesMeta) {
      metaByIso.set(m.iso3, m);
    }
    const featureByIso = new Map<string, GeoFeature>();
    for (const f of features) {
      if (!featureByIso.has(f.properties.ISO_A3)) {
        featureByIso.set(f.properties.ISO_A3, f);
      }
    }

    const labelItems: GlobeLabelItem[] = [];
    const seen = new Set<string>();
    for (const iso of zoneMemberIso3s) {
      if (seen.has(iso)) continue;
      seen.add(iso);
      const meta = metaByIso.get(iso);
      const feat = featureByIso.get(iso);
      const coords = meta
        ? ([meta.lat, meta.lng] as [number, number])
        : feat
        ? computeFeatureLatLng(feat)
        : null;
      if (!coords) continue;
      labelItems.push({
        lat: coords[0],
        lng: coords[1],
        text: meta?.name ?? feat?.properties.NAME ?? iso,
        size: zoneMemberIso3s.length > 24 ? 0.5 : 0.65,
        color: '#0F172A',
        dotRadius: 0.16,
        altitude: 0.032,
      });
    }

    if (zoneHq) {
      labelItems.push({
        lat: zoneHq.lat,
        lng: zoneHq.lng,
        text: `HQ: ${zoneHq.label}`,
        size: 0.82,
        color: '#9A3412',
        dotRadius: 0.35,
        altitude: 0.064,
      });
    }

    globe
      .labelsData(labelItems)
      .labelLat((d: object) => (d as GlobeLabelItem).lat)
      .labelLng((d: object) => (d as GlobeLabelItem).lng)
      .labelText((d: object) => (d as GlobeLabelItem).text)
      .labelSize((d: object) => (d as GlobeLabelItem).size)
      .labelColor((d: object) => (d as GlobeLabelItem).color)
      .labelDotRadius((d: object) => (d as GlobeLabelItem).dotRadius)
      .labelAltitude((d: object) => (d as GlobeLabelItem).altitude)
      .labelResolution(2);

    globe
      .pointsData(zoneHq ? [zoneHq] : [])
      .pointLat((d: object) => (d as ZoneHqMarker).lat)
      .pointLng((d: object) => (d as ZoneHqMarker).lng)
      .pointColor(() => '#D97706')
      .pointAltitude(0.055)
      .pointRadius(0.55)
      .pointLabel((d: object) => {
        const hq = d as ZoneHqMarker;
        return `<div style="padding:5px 9px;background:#fffbeb;border:1px solid #d97706;border-radius:6px;font-size:11px;color:#78350f;box-shadow:0 4px 12px rgba(17,24,39,0.12);"><strong>HQ: ${hq.label}</strong></div>`;
      });

    globe
      .ringsData(zoneHq ? [zoneHq] : [])
      .ringLat((d: object) => (d as ZoneHqMarker).lat)
      .ringLng((d: object) => (d as ZoneHqMarker).lng)
      .ringColor(() => '#D97706')
      .ringMaxRadius(4.2)
      .ringPropagationSpeed(isSoftwareRef.current ? 0 : 1.6)
      .ringRepeatPeriod(isSoftwareRef.current ? 0 : 1200);
  }, [features, zoneMemberIso3s, zoneHq, countriesMeta]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const arcs: ArcDatum[] =
      fromCountry &&
      toCountry &&
      fromCountry.iso3 !== toCountry.iso3
        ? [
            {
              startLat: fromCountry.lat,
              startLng: fromCountry.lng,
              endLat: toCountry.lat,
              endLng: toCountry.lng,
            },
          ]
        : [];

    globe
      .arcsData(arcs)
      .arcStartLat('startLat')
      .arcStartLng('startLng')
      .arcEndLat('endLat')
      .arcEndLng('endLng')
      .arcColor(() => ['#0F4C5C', '#15803D'])
      .arcAltitudeAutoScale(0.32)
      .arcDashLength(0.45)
      .arcDashGap(0.22)
      .arcDashAnimateTime(isSoftwareRef.current ? 0 : 1800)
      .arcStroke(0.55);
  }, [fromCountry, toCountry]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !zoneFocus) {
      lastZoneFocusIdRef.current = null;
      return;
    }
    if (lastZoneFocusIdRef.current === zoneFocus.id) return;
    lastZoneFocusIdRef.current = zoneFocus.id;

    const reduced =
      isSoftwareRef.current ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    globe.pointOfView(
      {
        lat: zoneFocus.lat,
        lng: zoneFocus.lng,
        altitude: zoneFocus.altitude,
      },
      reduced ? 0 : 500
    );
  }, [zoneFocus]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !focusCountry) {
      lastFocusIsoRef.current = null;
      return;
    }
    if (lastFocusIsoRef.current === focusCountry.iso3) return;
    lastFocusIsoRef.current = focusCountry.iso3;

    const reduced =
      isSoftwareRef.current ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    const currentPov = globe.pointOfView();
    const preservedAlt =
      typeof currentPov?.altitude === 'number'
        ? Math.min(Math.max(currentPov.altitude, 1.25), 2.15)
        : 2.0;

    globe.pointOfView(
      { lat: focusCountry.lat, lng: focusCountry.lng, altitude: preservedAlt },
      reduced ? 0 : 450
    );
  }, [focusCountry]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !zoomCommand) return;

    const reduced =
      isSoftwareRef.current ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const ms = reduced ? 0 : 280;

    const pov = globe.pointOfView();
    const lat = typeof pov?.lat === 'number' ? pov.lat : 22;
    const lng = typeof pov?.lng === 'number' ? pov.lng : 78;
    const alt = typeof pov?.altitude === 'number' ? pov.altitude : 2.05;

    if (zoomCommand.type === 'in') {
      globe.pointOfView({ lat, lng, altitude: Math.max(1.0, alt * 0.78) }, ms);
    } else if (zoomCommand.type === 'out') {
      globe.pointOfView({ lat, lng, altitude: Math.min(3.2, alt * 1.28) }, ms);
    } else {
      const targetLat = focusCountry?.lat ?? zoneFocus?.lat ?? 22;
      const targetLng = focusCountry?.lng ?? zoneFocus?.lng ?? 78;
      const targetAlt = zoneFocus && !focusCountry ? zoneFocus.altitude : 2.05;
      globe.pointOfView({ lat: targetLat, lng: targetLng, altitude: targetAlt }, ms);
    }
  }, [zoomCommand, focusCountry, zoneFocus]);

  return (
    <div
      ref={containerRef}
      data-testid="earth-3d-canvas"
      className="h-full w-full select-none"
    />
  );
}
