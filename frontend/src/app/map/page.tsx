"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  Layers as LayersIcon,
  MapPin,
  Eye,
  EyeOff,
  ChevronDown,
  Search,
  ZoomIn,
  ZoomOut,
  Home,
  Maximize2,
  Minimize2,
  Map as MapIcon,
  Mountain,
  Satellite,
  Navigation,
  Box,
  Circle,
  Route,
  X,
  Info,
  ChevronRight,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import Navbar from "@/components/sections/Navbar";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3001";

const MapContainer = dynamic(
  () => import("react-leaflet").then((m) => m.MapContainer),
  { ssr: false },
);
const TileLayer = dynamic(
  () => import("react-leaflet").then((m) => m.TileLayer),
  { ssr: false },
);
const GeoJSON = dynamic(() => import("react-leaflet").then((m) => m.GeoJSON), {
  ssr: false,
});
const CircleMarker = dynamic(
  () => import("react-leaflet").then((m) => m.CircleMarker),
  { ssr: false },
);
const Popup = dynamic(() => import("react-leaflet").then((m) => m.Popup), {
  ssr: false,
});
const ScaleControl = dynamic(
  () => import("react-leaflet").then((m) => m.ScaleControl),
  { ssr: false },
);
const MapInner = dynamic(
  () =>
    import("react-leaflet").then((m) => {
      function Inner({ mapRef }: { mapRef: React.MutableRefObject<any> }) {
        const map = m.useMap();
        mapRef.current = map;
        return null;
      }
      return { default: Inner };
    }),
  { ssr: false },
);

const BASEMAPS: Record<
  string,
  {
    url: string;
    attribution: string;
    maxZoom?: number;
    labels?: string;
    label: string;
    labelFr: string;
    iconName: string;
  }
> = {
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Esri",
    maxZoom: 19,
    label: "Satellite",
    labelFr: "Satellite",
    iconName: "satellite",
  },
  hybrid: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Esri, DigitalGlobe",
    maxZoom: 19,
    labels:
      "https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}.png",
    label: "Satellite + Labels",
    labelFr: "Satellite + Étiquettes",
    iconName: "hybrid",
  },
  streets: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    label: "Streets",
    labelFr: "Rues",
    iconName: "streets",
  },
  terrain: {
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: "OpenTopoMap",
    maxZoom: 17,
    label: "Terrain",
    labelFr: "Terrain",
    iconName: "terrain",
  },
};

function BasemapIcon({ name }: { name: string }) {
  if (name === "satellite" || name === "hybrid")
    return <Satellite className="w-3.5 h-3.5" />;
  if (name === "terrain") return <Mountain className="w-3.5 h-3.5" />;
  return <MapIcon className="w-3.5 h-3.5" />;
}

function GeomIcon({ type, size = 12 }: { type: string; size?: number }) {
  const t = (type || "").toUpperCase();
  const cls = `flex-shrink-0`;
  if (t.includes("POINT"))
    return <MapPin className={cls} style={{ width: size, height: size }} />;
  if (t.includes("LINE"))
    return <Route className={cls} style={{ width: size, height: size }} />;
  if (t.includes("POLYGON"))
    return <Box className={cls} style={{ width: size, height: size }} />;
  return <Circle className={cls} style={{ width: size, height: size }} />;
}

function MapSkeleton() {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center"
      style={{ background: "#0a1628" }}
    >
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(56,189,248,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.4) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />
      <div className="relative flex flex-col items-center gap-5 z-10">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-2 border-sky-400/30 animate-ping" />
          <div
            className="absolute inset-2 rounded-full border-2 border-sky-400/50 animate-ping"
            style={{ animationDelay: "0.3s" }}
          />
          <div
            className="absolute inset-4 rounded-full flex items-center justify-center"
            style={{ background: "rgba(56,189,248,0.8)" }}
          >
            <Navigation className="w-4 h-4 text-white" />
          </div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <p className="text-white/80 text-sm font-medium tracking-wide">
            Chargement de la carte
          </p>
          <p className="text-sky-400/60 text-xs">
            Système Aquifère Sénégalo-Mauritanien
          </p>
        </div>
        <div
          className="w-48 h-1 rounded-full overflow-hidden"
          style={{ background: "rgba(255,255,255,0.08)" }}
        >
          <div
            className="h-full w-1/2 rounded-full"
            style={{
              background: "rgba(56,189,248,0.7)",
              animation: "smas-shimmer 1.5s ease-in-out infinite",
            }}
          />
        </div>
      </div>
      <style>{`@keyframes smas-shimmer { 0%{transform:translateX(-200%)} 100%{transform:translateX(400%)} }`}</style>
    </div>
  );
}

function LayerItem({
  layer,
  visible,
  onToggle,
  onSelect,
  selected,
}: {
  layer: any;
  visible: boolean;
  onToggle: () => void;
  onSelect: () => void;
  selected: boolean;
}) {
  const { locale } = useI18n();
  const name = locale === "fr" && layer.nameFr ? layer.nameFr : layer.name;
  const PALETTE = [
    "#e74c3c",
    "#3498db",
    "#2ecc71",
    "#f39c12",
    "#9b59b6",
    "#1abc9c",
    "#e67e22",
    "#34495e",
    "#e91e63",
    "#00bcd4",
  ];

  const categoryLegend = useMemo(() => {
    if (!layer.categorize || !layer.categorizeField || !layer.geoData)
      return [];
    try {
      const geo =
        typeof layer.geoData === "string"
          ? JSON.parse(layer.geoData)
          : layer.geoData;
      const unique: string[] = [];
      (geo?.features || []).forEach((f: any) => {
        const v = String(f?.properties?.[layer.categorizeField] ?? "N/A");
        if (!unique.includes(v)) unique.push(v);
      });
      return unique.map((v, i) => ({
        value: v,
        color: PALETTE[i % PALETTE.length],
      }));
    } catch {
      return [];
    }
  }, [layer]);

  return (
    <div
      className={`rounded-xl border transition-all duration-200 overflow-hidden ${selected ? "border-sky-500/40" : "border-white/8 hover:border-white/15"}`}
      style={{
        background: selected
          ? "rgba(56,189,248,0.08)"
          : "rgba(255,255,255,0.04)",
      }}
    >
      <div
        className="flex items-center gap-3 p-3 cursor-pointer"
        onClick={onSelect}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className="relative flex-shrink-0 rounded-full transition-all duration-300"
          style={{
            width: 34,
            height: 20,
            background: visible ? "#38bdf8" : "rgba(255,255,255,0.12)",
          }}
          aria-label="Toggle layer"
        >
          <span
            className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-300"
            style={{
              transform: visible ? "translateX(14px)" : "translateX(0)",
            }}
          />
        </button>
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center text-white flex-shrink-0"
          style={{ background: layer.color || "#38bdf8" }}
        >
          <GeomIcon type={layer.layerType || "VECTOR"} size={12} />
        </div>
        <span
          className="text-sm flex-1 truncate transition-colors duration-200"
          style={{
            color: visible ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)",
            fontWeight: visible ? 500 : 400,
          }}
        >
          {name}
        </span>
        <ChevronDown
          className="w-3.5 h-3.5 transition-transform duration-200"
          style={{
            color: selected ? "#38bdf8" : "rgba(255,255,255,0.25)",
            transform: selected ? "rotate(180deg)" : "rotate(0deg)",
          }}
        />
      </div>
      {selected && categoryLegend.length > 0 && (
        <div className="px-3 pb-3 border-t border-white/8 pt-2">
          <p
            className="text-[10px] font-bold uppercase tracking-widest mb-2"
            style={{ color: "rgba(255,255,255,0.3)" }}
          >
            {layer.categorizeField}
          </p>
          <div className="flex flex-col gap-1.5">
            {categoryLegend.map(({ value, color }) => (
              <div key={value} className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                  style={{ background: color }}
                />
                <span
                  className="text-xs truncate"
                  style={{ color: "rgba(255,255,255,0.55)" }}
                >
                  {value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CtrlBtn({
  onClick,
  title,
  active,
  children,
}: {
  onClick: () => void;
  title: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-200"
      style={{
        background: active ? "rgba(56,189,248,0.2)" : "rgba(10,22,40,0.9)",
        backdropFilter: "blur(20px)",
        border: `1px solid ${active ? "rgba(56,189,248,0.4)" : "rgba(255,255,255,0.1)"}`,
        boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
        color: active ? "#38bdf8" : "rgba(255,255,255,0.55)",
      }}
    >
      {children}
    </button>
  );
}

export default function MapPage() {
  const { locale } = useI18n();
  const [layers, setLayers] = useState<any[]>([]);
  const [points, setPoints] = useState<any[]>([]);
  const [visible, setVisible] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [panelOpen, setPanelOpen] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [basemap, setBasemap] = useState<string>("satellite");
  const [basemapOpen, setBasemapOpen] = useState(false);
  const [search, setSearch] = useState("");
  const mapRef = useRef<any>(null);

  const DEFAULT_CENTER: [number, number] = [19.5, -14.5];
  const DEFAULT_ZOOM = 5.5;

  useEffect(() => {
    async function load() {
      try {
        const [layerRes, pointRes] = await Promise.all([
          fetch(`${BACKEND}/api/map/layers`),
          fetch(`${BACKEND}/api/map/points`),
        ]);
        if (!layerRes.ok) throw new Error(`Layers: ${layerRes.status}`);
        const layerData = await layerRes.json();
        const pointData = pointRes.ok ? await pointRes.json() : { points: [] };
        const fetchedLayers = layerData.layers || [];
        const fetchedPoints = pointData.points || [];
        setLayers(fetchedLayers);
        setPoints(fetchedPoints);
        setVisible(
          new Set<string>(
            fetchedLayers
              .filter((l: any) => l.isVisible || l.isDefault)
              .map((l: any) => l.id),
          ),
        );
      } catch (e: any) {
        setError(e.message || "Failed to load map data");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const toggleLayer = useCallback((id: string) => {
    setVisible((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const filtered = layers.filter(
    (l) =>
      !search ||
      (l.name + (l.nameFr || "")).toLowerCase().includes(search.toLowerCase()),
  );

  const cfg = BASEMAPS[basemap];

  const parseGeoData = (layer: any) => {
    if (!layer.geoData) return null;
    try {
      return typeof layer.geoData === "string"
        ? JSON.parse(layer.geoData)
        : layer.geoData;
    } catch {
      return null;
    }
  };

  const handleZoomIn = useCallback(() => mapRef.current?.zoomIn(), []);
  const handleZoomOut = useCallback(() => mapRef.current?.zoomOut(), []);
  const handleHome = useCallback(
    () => mapRef.current?.setView(DEFAULT_CENTER, DEFAULT_ZOOM),
    [],
  );

  const PALETTE = [
    "#e74c3c",
    "#3498db",
    "#2ecc71",
    "#f39c12",
    "#9b59b6",
    "#1abc9c",
    "#e67e22",
    "#34495e",
    "#e91e63",
    "#00bcd4",
    "#8bc34a",
    "#ff5722",
    "#607d8b",
    "#795548",
    "#ffc107",
  ];

  return (
    <div
      className={`flex flex-col ${fullscreen ? "fixed inset-0 z-50" : "min-h-screen"}`}
    >
      {!fullscreen && <Navbar />}
      <div
        className="relative flex-1 flex overflow-hidden"
        style={{
          height: fullscreen ? "100vh" : "calc(100vh - 64px)",
          marginTop: fullscreen ? 0 : 64,
          background: "#0a1628",
        }}
      >
        {/* MAP */}
        <div className="absolute inset-0">
          {loading ? (
            <MapSkeleton />
          ) : error ? (
            <div
              className="flex flex-col items-center justify-center h-full text-center p-8"
              style={{ background: "#0a1628" }}
            >
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                style={{
                  background: "rgba(239,68,68,0.1)",
                  border: "1px solid rgba(239,68,68,0.2)",
                }}
              >
                <Info className="w-7 h-7 text-red-400" />
              </div>
              <p className="text-white font-semibold mb-1">
                Erreur de chargement
              </p>
              <p className="text-white/40 text-sm max-w-xs">{error}</p>
              <p className="text-white/25 text-xs mt-3">Backend: {BACKEND}</p>
            </div>
          ) : (
            <MapContainer
              center={DEFAULT_CENTER}
              zoom={DEFAULT_ZOOM}
              className="h-full w-full z-0"
              zoomControl={false}
            >
              <MapInner mapRef={mapRef} />
              <ScaleControl position="bottomleft" imperial={false} />
              <TileLayer
                url={cfg.url}
                attribution={cfg.attribution}
                maxZoom={cfg.maxZoom}
              />
              {cfg.labels && (
                <TileLayer url={cfg.labels} attribution="" zIndex={1000} />
              )}

              {layers.map((layer) => {
                if (!visible.has(layer.id)) return null;
                const geo = parseGeoData(layer);
                if (!geo) return null;
                const fillC = layer.fillColor || layer.color || "#38bdf8";
                const borderC = layer.borderColor || layer.color || "#38bdf8";
                let categoryColors: Record<string, string> = {};
                if (
                  layer.categorize &&
                  layer.categorizeField &&
                  geo?.features
                ) {
                  const uniqueVals: string[] = [];
                  geo.features.forEach((f: any) => {
                    const v = String(
                      f?.properties?.[layer.categorizeField] ?? "N/A",
                    );
                    if (!uniqueVals.includes(v)) uniqueVals.push(v);
                  });
                  uniqueVals.forEach((v, i) => {
                    categoryColors[v] = PALETTE[i % PALETTE.length];
                  });
                }
                const onEachFeature = (feature: any, leafletLayer: any) => {
                  const props = feature?.properties || {};
                  const propRows = Object.entries(props)
                    .filter(([, v]) => v != null && v !== "")
                    .map(
                      ([k, v]) =>
                        `<tr><td style="padding:4px 10px 4px 0;color:#64748b;font-weight:600;font-size:10px;text-transform:uppercase;letter-spacing:0.05em;white-space:nowrap">${k}</td><td style="padding:4px 0;font-size:12px;color:#e2e8f0">${v}</td></tr>`,
                    )
                    .join("");
                  if (propRows) {
                    leafletLayer.bindPopup(
                      `<div style="max-width:260px;font-family:system-ui,sans-serif;background:#0f172a;border-radius:12px;overflow:hidden">
                        ${layer.labelField && props[layer.labelField] ? `<div style="padding:10px 14px 8px;border-bottom:1px solid rgba(255,255,255,0.08)"><div style="font-weight:700;font-size:13px;color:#f8fafc">${props[layer.labelField]}</div></div>` : ""}
                        <div style="padding:8px 14px 12px"><table style="border-collapse:collapse;width:100%">${propRows}</table></div>
                      </div>`,
                      { maxWidth: 280 },
                    );
                  }
                  if (
                    layer.showLabels &&
                    layer.labelField &&
                    props[layer.labelField] != null
                  ) {
                    leafletLayer.bindTooltip(String(props[layer.labelField]), {
                      permanent: true,
                      direction: "center",
                      className: "map-label-tooltip",
                      offset: [0, 0],
                    });
                  }
                };
                const styleFn = (feature: any) => {
                  if (layer.categorize && layer.categorizeField) {
                    const val = String(
                      feature?.properties?.[layer.categorizeField] ?? "N/A",
                    );
                    const catColor = categoryColors[val] || fillC;
                    return {
                      color: catColor,
                      fillColor: catColor,
                      weight: layer.weight ?? 1.5,
                      opacity:
                        (layer.borderOpacity ?? 1) * (layer.opacity ?? 0.8),
                      fillOpacity: layer.fillOpacity ?? 0.45,
                    };
                  }
                  return {
                    color: borderC,
                    fillColor: fillC,
                    weight: layer.weight ?? 1.5,
                    opacity:
                      (layer.borderOpacity ?? 1) * (layer.opacity ?? 0.8),
                    fillOpacity: layer.fillOpacity ?? 0.35,
                  };
                };
                const pointToLayer = (feature: any, latlng: any) => {
                  const L = (window as any).L;
                  const catColor =
                    layer.categorize && layer.categorizeField
                      ? categoryColors[
                          String(
                            feature?.properties?.[layer.categorizeField] ??
                              "N/A",
                          )
                        ] || fillC
                      : fillC;
                  return L.circleMarker(latlng, {
                    radius: 7,
                    color: borderC,
                    fillColor: catColor,
                    weight: layer.weight ?? 1.5,
                    opacity: layer.borderOpacity ?? 1,
                    fillOpacity: layer.fillOpacity ?? 0.85,
                  });
                };
                return (
                  <GeoJSON
                    key={`${layer.id}-${layer.updatedAt}`}
                    data={geo}
                    style={styleFn}
                    onEachFeature={onEachFeature}
                    pointToLayer={pointToLayer}
                  />
                );
              })}

              {points
                .filter((p) => p.isActive)
                .map((pt) => (
                  <CircleMarker
                    key={pt.id}
                    center={[pt.latitude, pt.longitude]}
                    radius={pt.size || 8}
                    pathOptions={{
                      color: pt.color || "#38bdf8",
                      fillColor: pt.color || "#38bdf8",
                      fillOpacity: 0.9,
                      weight: 2,
                    }}
                  >
                    <Popup>
                      <div
                        style={{
                          fontFamily: "system-ui,sans-serif",
                          background: "#0f172a",
                          borderRadius: 12,
                          padding: "10px 14px",
                          minWidth: 140,
                        }}
                      >
                        <p
                          style={{
                            fontWeight: 700,
                            fontSize: 13,
                            color: "#f8fafc",
                            margin: 0,
                          }}
                        >
                          {locale === "fr" && pt.nameFr ? pt.nameFr : pt.name}
                        </p>
                        {pt.category && (
                          <p
                            style={{
                              fontSize: 11,
                              color: "#38bdf8",
                              margin: "3px 0 0",
                            }}
                          >
                            {pt.category}
                          </p>
                        )}
                        {(pt.popupContent || pt.description) && (
                          <p
                            style={{
                              fontSize: 12,
                              color: "#94a3b8",
                              margin: "6px 0 0",
                              lineHeight: 1.5,
                            }}
                          >
                            {locale === "fr" && pt.popupContentFr
                              ? pt.popupContentFr
                              : pt.popupContent || pt.description}
                          </p>
                        )}
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
            </MapContainer>
          )}
        </div>

        {/* FLOATING MAP CONTROLS */}
        {!loading && !error && (
          <div className="absolute bottom-8 right-5 z-[1000] flex flex-col gap-2 items-end">
            {/* Basemap picker */}
            <div className="relative">
              {basemapOpen && (
                <>
                  <div
                    className="fixed inset-0 z-[999]"
                    onClick={() => setBasemapOpen(false)}
                  />
                  <div
                    className="absolute bottom-full mb-2 right-0 z-[1001] w-52 rounded-2xl overflow-hidden"
                    style={{
                      background: "rgba(10,22,40,0.97)",
                      backdropFilter: "blur(24px)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
                    }}
                  >
                    <div className="px-4 py-3 border-b border-white/8">
                      <p
                        className="text-[10px] font-bold uppercase tracking-widest"
                        style={{ color: "rgba(255,255,255,0.35)" }}
                      >
                        Fond de carte
                      </p>
                    </div>
                    <div className="p-2">
                      {Object.entries(BASEMAPS).map(([id, bm]) => (
                        <button
                          key={id}
                          onClick={() => {
                            setBasemap(id);
                            setBasemapOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150"
                          style={{
                            color:
                              basemap === id
                                ? "#38bdf8"
                                : "rgba(255,255,255,0.55)",
                            background:
                              basemap === id
                                ? "rgba(56,189,248,0.12)"
                                : "transparent",
                          }}
                        >
                          <span
                            style={{
                              color:
                                basemap === id
                                  ? "#38bdf8"
                                  : "rgba(255,255,255,0.3)",
                            }}
                          >
                            <BasemapIcon name={bm.iconName} />
                          </span>
                          <span className="font-medium">
                            {locale === "fr" ? bm.labelFr : bm.label}
                          </span>
                          {basemap === id && (
                            <span className="ml-auto w-1.5 h-1.5 rounded-full bg-sky-400" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              <CtrlBtn
                onClick={() => setBasemapOpen((o) => !o)}
                title="Fond de carte"
                active={basemapOpen}
              >
                <MapIcon className="w-4 h-4" />
              </CtrlBtn>
            </div>

            {/* Zoom cluster */}
            <div
              className="flex flex-col rounded-2xl overflow-hidden"
              style={{
                background: "rgba(10,22,40,0.9)",
                backdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.1)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
              }}
            >
              {[
                {
                  handler: handleZoomIn,
                  icon: <ZoomIn className="w-4 h-4" />,
                  title: "Zoom +",
                },
                {
                  handler: handleZoomOut,
                  icon: <ZoomOut className="w-4 h-4" />,
                  title: "Zoom -",
                },
                {
                  handler: handleHome,
                  icon: <Home className="w-4 h-4" />,
                  title: "Réinitialiser",
                },
              ].map((btn, i) => (
                <div key={i}>
                  {i > 0 && (
                    <div
                      className="h-px mx-2"
                      style={{ background: "rgba(255,255,255,0.08)" }}
                    />
                  )}
                  <button
                    onClick={btn.handler}
                    title={btn.title}
                    className="w-10 h-10 flex items-center justify-center transition-all duration-150 hover:bg-white/8"
                    style={{ color: "rgba(255,255,255,0.55)" }}
                    onMouseOver={(e) =>
                      (e.currentTarget.style.color = "rgba(255,255,255,0.9)")
                    }
                    onMouseOut={(e) =>
                      (e.currentTarget.style.color = "rgba(255,255,255,0.55)")
                    }
                  >
                    {btn.icon}
                  </button>
                </div>
              ))}
            </div>

            <CtrlBtn
              onClick={() => setFullscreen((f) => !f)}
              title={fullscreen ? "Quitter" : "Plein écran"}
            >
              {fullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </CtrlBtn>
          </div>
        )}

        {/* PANEL TOGGLE (when closed) */}
        {!panelOpen && (
          <button
            onClick={() => setPanelOpen(true)}
            className="absolute top-4 left-4 z-[1000] flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium transition-all duration-200 hover:brightness-110"
            style={{
              background: "rgba(10,22,40,0.9)",
              backdropFilter: "blur(20px)",
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
              color: "rgba(255,255,255,0.8)",
            }}
          >
            <LayersIcon className="w-4 h-4 text-sky-400" />
            <span>Couches</span>
            {visible.size > 0 && (
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                style={{ background: "#38bdf8" }}
              >
                {visible.size}
              </span>
            )}
            <ChevronRight
              className="w-3.5 h-3.5"
              style={{ color: "rgba(255,255,255,0.3)" }}
            />
          </button>
        )}

        {/* SIDE PANEL */}
        <div
          className={`relative z-[1000] flex flex-col transition-all duration-300 ${panelOpen ? "w-80" : "w-0 overflow-hidden"}`}
          style={{
            background: "rgba(9,18,36,0.97)",
            backdropFilter: "blur(24px)",
            borderRight: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          {panelOpen && (
            <div className="flex flex-col h-full" style={{ minWidth: 320 }}>
              {/* Header */}
              <div
                className="flex items-center justify-between px-5 py-4"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{
                      background: "rgba(56,189,248,0.12)",
                      border: "1px solid rgba(56,189,248,0.22)",
                    }}
                  >
                    <LayersIcon className="w-4 h-4 text-sky-400" />
                  </div>
                  <div>
                    <h2
                      className="text-sm font-semibold leading-none mb-0.5"
                      style={{ color: "rgba(255,255,255,0.9)" }}
                    >
                      Couches cartographiques
                    </h2>
                    <p
                      className="text-[11px] leading-none"
                      style={{ color: "rgba(255,255,255,0.3)" }}
                    >
                      SMAS — {layers.length} couche
                      {layers.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setPanelOpen(false)}
                  className="w-7 h-7 rounded-xl flex items-center justify-center transition-all duration-150"
                  style={{ color: "rgba(255,255,255,0.3)" }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.color = "rgba(255,255,255,0.9)";
                    e.currentTarget.style.background = "rgba(255,255,255,0.08)";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.color = "rgba(255,255,255,0.3)";
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Stats */}
              <div
                className="grid grid-cols-3"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
              >
                {[
                  { label: "Visibles", value: visible.size, color: "#38bdf8" },
                  {
                    label: "Total",
                    value: layers.length,
                    color: "rgba(255,255,255,0.6)",
                  },
                  {
                    label: "Points",
                    value: points.filter((p) => p.isActive).length,
                    color: "#34d399",
                  },
                ].map((s, i) => (
                  <div
                    key={s.label}
                    className="flex flex-col items-center py-3 gap-0.5"
                    style={{
                      borderRight:
                        i < 2 ? "1px solid rgba(255,255,255,0.08)" : "none",
                    }}
                  >
                    <span
                      className="text-lg font-bold tabular-nums"
                      style={{ color: s.color }}
                    >
                      {s.value}
                    </span>
                    <span
                      className="text-[10px] uppercase tracking-widest"
                      style={{ color: "rgba(255,255,255,0.3)" }}
                    >
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Search */}
              <div
                className="px-4 py-3"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
              >
                <div className="relative">
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none"
                    style={{ color: "rgba(255,255,255,0.25)" }}
                  />
                  <input
                    type="text"
                    placeholder="Rechercher une couche…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full text-sm rounded-xl outline-none transition-all duration-150"
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      color: "rgba(255,255,255,0.9)",
                      padding: "8px 12px 8px 36px",
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor =
                        "rgba(56,189,248,0.5)";
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor =
                        "rgba(255,255,255,0.1)";
                    }}
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2"
                      style={{ color: "rgba(255,255,255,0.3)" }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 mt-2.5">
                  <button
                    onClick={() => setVisible(new Set(layers.map((l) => l.id)))}
                    className="flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-lg transition-all duration-150"
                    style={{ color: "rgba(56,189,248,0.8)" }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background = "rgba(56,189,248,0.1)";
                      e.currentTarget.style.color = "#38bdf8";
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.color = "rgba(56,189,248,0.8)";
                    }}
                  >
                    <Eye className="w-3 h-3" />
                    Tout afficher
                  </button>
                  <div
                    className="w-px h-3"
                    style={{ background: "rgba(255,255,255,0.1)" }}
                  />
                  <button
                    onClick={() => setVisible(new Set())}
                    className="flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg transition-all duration-150"
                    style={{ color: "rgba(255,255,255,0.35)" }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background =
                        "rgba(255,255,255,0.05)";
                      e.currentTarget.style.color = "rgba(255,255,255,0.6)";
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.color = "rgba(255,255,255,0.35)";
                    }}
                  >
                    <EyeOff className="w-3 h-3" />
                    Masquer tout
                  </button>
                </div>
              </div>

              {/* Layer list */}
              <div
                className="flex-1 overflow-y-auto p-3 space-y-1.5"
                style={{
                  scrollbarWidth: "thin",
                  scrollbarColor: "rgba(255,255,255,0.1) transparent",
                }}
              >
                {!loading && filtered.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-16 gap-3">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center"
                      style={{
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <LayersIcon
                        className="w-6 h-6"
                        style={{ color: "rgba(255,255,255,0.15)" }}
                      />
                    </div>
                    <div className="text-center">
                      <p
                        className="text-sm font-medium"
                        style={{ color: "rgba(255,255,255,0.4)" }}
                      >
                        {search ? "Aucun résultat" : "Aucune couche"}
                      </p>
                      <p
                        className="text-xs mt-1"
                        style={{ color: "rgba(255,255,255,0.2)" }}
                      >
                        {search
                          ? "Essayez un autre terme"
                          : "Ajoutez des couches via le panneau admin"}
                      </p>
                    </div>
                  </div>
                )}
                {filtered.map((layer) => (
                  <LayerItem
                    key={layer.id}
                    layer={layer}
                    visible={visible.has(layer.id)}
                    onToggle={() => toggleLayer(layer.id)}
                    onSelect={() =>
                      setSelected((s) => (s === layer.id ? null : layer.id))
                    }
                    selected={selected === layer.id}
                  />
                ))}
              </div>

              {/* Footer */}
              <div
                className="px-4 py-3"
                style={{
                  borderTop: "1px solid rgba(255,255,255,0.06)",
                  background: "rgba(255,255,255,0.02)",
                }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: "rgba(56,189,248,0.12)" }}
                  >
                    <Info className="w-3 h-3 text-sky-400" />
                  </div>
                  <p
                    className="text-[11px] leading-relaxed"
                    style={{ color: "rgba(255,255,255,0.28)" }}
                  >
                    Aquifère Sénégalo-Mauritanien — 350 000 km², 4 pays
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .leaflet-popup-content-wrapper {
          background: transparent !important;
          border: none !important;
          box-shadow: 0 20px 60px rgba(0,0,0,0.6) !important;
          border-radius: 12px !important;
          padding: 0 !important;
        }
        .leaflet-popup-content { margin: 0 !important; }
        .leaflet-popup-tip-container { display: none !important; }
        .leaflet-popup-close-button {
          color: rgba(255,255,255,0.4) !important;
          top: 8px !important; right: 10px !important; font-size: 18px !important;
        }
        .leaflet-popup-close-button:hover { color: white !important; }
        .map-label-tooltip {
          background: rgba(9,18,36,0.9) !important;
          border: 1px solid rgba(255,255,255,0.12) !important;
          color: rgba(255,255,255,0.85) !important;
          font-size: 10px !important; font-weight: 600 !important;
          letter-spacing: 0.02em !important; padding: 3px 7px !important;
          border-radius: 6px !important; box-shadow: 0 4px 12px rgba(0,0,0,0.4) !important;
        }
        .map-label-tooltip::before { display: none !important; }
        .leaflet-control-scale-line {
          background: rgba(9,18,36,0.85) !important;
          border-color: rgba(255,255,255,0.2) !important;
          color: rgba(255,255,255,0.6) !important;
          font-size: 10px !important; font-weight: 600 !important;
          letter-spacing: 0.05em !important; border-radius: 6px !important;
          padding: 2px 8px !important;
        }
        .leaflet-bottom.leaflet-left { margin-bottom: 16px !important; margin-left: 12px !important; }
      `}</style>
    </div>
  );
}
