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
  const onSelectRef = useRef(onSelectIso3);
  const hoveredIso3Ref = useRef<string | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragDistanceRef = useRef<number>(0);

  useEffect(() => {
    onSelectRef.current = onSelectIso3;
  }, [onSelectIso3]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const oceanMaterial = new THREE.MeshPhongMaterial({
      color: new THREE.Color('#091426'),
      emissive: new THREE.Color('#050b16'),
      specular: new THREE.Color('#1e293b'),
      shininess: 10,
    });

    const globe = new Globe(el, { animateIn: true })
      .backgroundColor('rgba(0,0,0,0)')
      .globeMaterial(oceanMaterial)
      .showAtmosphere(true)
      .atmosphereColor('#0ea5e9')
      .atmosphereAltitude(0.16)
      .showGraticules(true)
      .polygonStrokeColor(() => 'rgba(148, 163, 184, 0.35)')
      .polygonSideColor(() => 'rgba(15, 23, 42, 0.55)')
      .polygonLabel((obj: object) => {
        const f = obj as GeoFeature;
        return `<div style="padding:4px 8px;background:#0f172a;border:1px solid rgba(34,211,238,0.35);border-radius:6px;font-size:12px;color:#f1f5f9;"><strong>${f.properties.NAME}</strong> (${f.properties.ISO_A3})</div>`;
      })
      .onPolygonHover((hoverObj: object | null) => {
        const f = hoverObj as GeoFeature | null;
        hoveredIso3Ref.current = f?.properties?.ISO_A3 ?? null;
        el.style.cursor = f ? 'pointer' : 'grab';
        globe.polygonAltitude(globe.polygonAltitude());
      })
      .onPolygonClick((clickedObj: object) => {
        if (dragDistanceRef.current > 6) return;
        const f = clickedObj as GeoFeature;
        if (f?.properties?.ISO_A3) {
          onSelectRef.current(f.properties.ISO_A3);
        }
      });

    globe.controls().enableDamping = true;
    globe.controls().dampingFactor = 0.08;
    globe.controls().minDistance = 155;
    globe.controls().maxDistance = 420;
    globe.pointOfView({ lat: 22, lng: 25, altitude: 2.15 }, 0);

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
    if (!globe) return;

    globe
      .polygonsData(features)
      .polygonCapColor((obj: object) => {
        const iso = (obj as GeoFeature).properties.ISO_A3;
        if (iso === selectedIso3) return 'rgba(245, 158, 11, 0.82)';
        if (iso === fromIso3) return 'rgba(34, 211, 238, 0.78)';
        if (iso === toIso3) return 'rgba(52, 211, 153, 0.78)';
        if (iso === hoveredIso3Ref.current) return 'rgba(56, 189, 248, 0.55)';
        return 'rgba(30, 41, 59, 0.85)';
      })
      .polygonAltitude((obj: object) => {
        const iso = (obj as GeoFeature).properties.ISO_A3;
        if (iso === selectedIso3 || iso === fromIso3 || iso === toIso3) return 0.025;
        if (iso === hoveredIso3Ref.current) return 0.015;
        return 0.008;
      });
  }, [features, fromIso3, toIso3, selectedIso3]);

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
      .arcColor(() => ['#22d3ee', '#34d399'])
      .arcDashLength(0.45)
      .arcDashGap(0.22)
      .arcDashAnimateTime(1800)
      .arcStroke(0.75);
  }, [fromCountry, toCountry]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe || !focusCountry) return;
    globe.pointOfView(
      { lat: focusCountry.lat, lng: focusCountry.lng, altitude: 1.95 },
      700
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
