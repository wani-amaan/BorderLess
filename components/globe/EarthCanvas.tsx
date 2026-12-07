'use client';

import Globe, { type GlobeInstance } from 'globe.gl';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { CountryMetaItem, GeoFeature } from '@/lib/data/geoCurrency';

interface ArcDatum {
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
}

interface EarthCanvasProps {
  features: GeoFeature[];
  fromIso3: string | null;
  toIso3: string | null;
  selectedIso3: string | null;
  fromCountry: CountryMetaItem | null;
  toCountry: CountryMetaItem | null;
  focusCountry: CountryMetaItem | null;
  onSelectIso3: (iso3: string) => void;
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

export default function EarthCanvas({
  features,
  fromIso3,
  toIso3,
  selectedIso3,
  fromCountry,
  toCountry,
  focusCountry,
  onSelectIso3,
}: EarthCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const globeRef = useRef<GlobeInstance | null>(null);
  const isSoftwareRef = useRef<boolean>(false);
  const onSelectRef = useRef(onSelectIso3);
  const stateRef = useRef<{
    fromIso3: string | null;
    toIso3: string | null;
    selectedIso3: string | null;
  }>({
    fromIso3,
    toIso3,
    selectedIso3,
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
      color: new THREE.Color('#86B1CA'),
      emissive: new THREE.Color('#4B7D9B'),
    });

    const globe = new Globe(el, {
      animateIn: false,
      rendererConfig: {
        antialias: !isSoftware,
        powerPreference: 'high-performance',
      },
    })
      .backgroundColor('rgba(0,0,0,0)')
      .globeMaterial(oceanMaterial)
      .showAtmosphere(!isSoftware)
      .atmosphereColor('#C2DCEB')
      .atmosphereAltitude(0.07)
      .showGraticules(!isSoftware)
      .polygonsTransitionDuration(0)
      .polygonCapCurvatureResolution(8)
      .polygonSideColor(() => '')
      .polygonAltitude((obj: object) => {
        const iso = (obj as GeoFeature).properties.ISO_A3;
        return iso === 'IND' ? 0.0045 : 0.0038;
      })
      .polygonStrokeColor((obj: object) => {
        const iso = (obj as GeoFeature).properties.ISO_A3;
        const { selectedIso3: sel, fromIso3: fr, toIso3: to } = stateRef.current;
        if (iso === sel || iso === fr || iso === to) {
          return '#0F172A';
        }
        return '#475569';
      })
      .polygonCapColor((obj: object) => {
        const iso = (obj as GeoFeature).properties.ISO_A3;
        const { selectedIso3: sel, fromIso3: fr, toIso3: to } = stateRef.current;
        if (iso === sel) return '#C26A1B';
        if (iso === fr) return '#0F4C5C';
        if (iso === to) return '#15803D';
        return '#F2EFE8';
      })
      .polygonLabel((obj: object) => {
        const f = obj as GeoFeature;
        return `<div style="padding:5px 9px;background:#ffffff;border:1px solid #d2ccc0;border-radius:6px;font-size:11px;color:#111827;box-shadow:0 4px 12px rgba(17,24,39,0.1);"><strong>${f.properties.NAME}</strong> <span style="color:#5c6470;font-family:monospace;">(${f.properties.ISO_A3})</span></div>`;
      })
      .onPolygonHover((hoverObj: object | null) => {
        el.style.cursor = hoverObj ? 'pointer' : 'grab';
      })
      .onPolygonClick((clickedObj: object) => {
        if (dragDistanceRef.current > 6) return;
        const f = clickedObj as GeoFeature;
        if (f?.properties?.ISO_A3) {
          onSelectRef.current(f.properties.ISO_A3);
        }
      });

    globe.controls().enableDamping = !isSoftware;
    globe.controls().dampingFactor = 0.08;
    globe.controls().rotateSpeed = 0.75;
    globe.controls().zoomSpeed = 0.8;
    globe.controls().minDistance = 155;
    globe.controls().maxDistance = 420;
    globe.pointOfView({ lat: 22, lng: 78, altitude: 2.05 }, 0);

    const renderer = globe.renderer();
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
    const globe = globeRef.current;
    if (!globe || features.length === 0) return;
    globe
      .polygonCapColor(globe.polygonCapColor())
      .polygonStrokeColor(globe.polygonStrokeColor());
  }, [features.length, fromIso3, toIso3, selectedIso3]);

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
      .arcColor(() => ['#b45309', '#15803d'])
      .arcDashLength(0.45)
      .arcDashGap(0.22)
      .arcDashAnimateTime(isSoftwareRef.current ? 0 : 1800)
      .arcStroke(0.65);
  }, [fromCountry, toCountry]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !focusCountry) return;
    const reduced =
      isSoftwareRef.current ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    globe.pointOfView(
      { lat: focusCountry.lat, lng: focusCountry.lng, altitude: 1.95 },
      reduced ? 0 : 450
    );
  }, [focusCountry]);

  return (
    <div
      ref={containerRef}
      data-testid="earth-3d-canvas"
      className="h-full w-full select-none"
    />
  );
}