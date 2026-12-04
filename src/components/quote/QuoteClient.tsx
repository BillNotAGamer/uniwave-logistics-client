"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  Box,
  Calculator,
  CheckCircle2,
  Clock,
  Globe2,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Sparkles,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ContainerVisualizer3D } from "@/components/three/ContainerVisualizer3D";
import { useAuthStore } from "@/stores/auth-store";
import { useSceneStore } from "@/stores/useSceneStore";
import {
  LogisticsHubListSchema,
  V2QuoteSimulateResponseSchema,
  type DomesticVehicleOption,
  type LogisticsHub,
  type QuoteServiceMode,
  type V2QuoteSimulateResponse,
} from "@/lib/schemas/v2-quote";
import type { GeocodeResult } from "@/lib/types";
import { cn, extractApiErrorMessage, formatVnd } from "@/lib/utils";

interface CargoRow {
  id: string;
  label: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  weightKg: number;
  quantity: number;
}

const FALLBACK_HUBS: LogisticsHub[] = [
  { id: 1, code: "VNSGN", name: "Cat Lai Port (Ho Chi Minh City)", nameVi: "Cảng Cát Lái — TP. Hồ Chí Minh", countryCode: "VN", hubType: "seaport", lat: 10.758, lng: 106.791 },
  { id: 2, code: "VNHAN", name: "Noi Bai / Soc Son Hub (Hanoi)", nameVi: "Kho Sóc Sơn / Nội Bài — Hà Nội", countryCode: "VN", hubType: "airport", lat: 21.221, lng: 105.807 },
  { id: 3, code: "VNHPH", name: "Hai Phong Port", nameVi: "Cảng Hải Phòng", countryCode: "VN", hubType: "seaport", lat: 20.865, lng: 106.688 },
  { id: 4, code: "CNGZG", name: "Guangzhou Port (China)", nameVi: "Cảng Quảng Châu (Trung Quốc)", countryCode: "CN", hubType: "seaport", lat: 23.091, lng: 113.458 },
  { id: 5, code: "CNSZX", name: "Shenzhen Port (China)", nameVi: "Cảng Thâm Quyến (Trung Quốc)", countryCode: "CN", hubType: "seaport", lat: 22.543, lng: 114.058 },
  { id: 6, code: "CNSHA", name: "Shanghai Port (China)", nameVi: "Cảng Thượng Hải (Trung Quốc)", countryCode: "CN", hubType: "seaport", lat: 31.23, lng: 121.474 },
  { id: 7, code: "SGSIN", name: "Port of Singapore", nameVi: "Cảng Singapore", countryCode: "SG", hubType: "seaport", lat: 1.264, lng: 103.822 },
  { id: 8, code: "NLRTM", name: "Port of Rotterdam (Netherlands)", nameVi: "Cảng Rotterdam (Hà Lan)", countryCode: "NL", hubType: "seaport", lat: 51.924, lng: 4.478 },
  { id: 9, code: "USLAX", name: "Port of Los Angeles (USA)", nameVi: "Cảng Los Angeles (Hoa Kỳ)", countryCode: "US", hubType: "seaport", lat: 33.74, lng: -118.272 },
  { id: 10, code: "AUSYD", name: "Port Botany (Sydney, Australia)", nameVi: "Cảng Sydney (Úc)", countryCode: "AU", hubType: "seaport", lat: -33.972, lng: 151.219 },
];

const CORRIDOR_DEFAULT_HUBS: Record<string, { origin: string; dest: string }> = {
  "CN-VN": { origin: "CNGZG", dest: "VNSGN" },
  "VN-SEA": { origin: "VNSGN", dest: "SGSIN" },
  "VN-EU": { origin: "VNSGN", dest: "NLRTM" },
  "VN-US": { origin: "VNSGN", dest: "USLAX" },
  "VN-AU": { origin: "VNSGN", dest: "AUSYD" },
};

const DEFAULT_CARGO_ROWS: CargoRow[] = [
  {
    id: "sku-1",
    label: "Euro Pallet",
    lengthCm: 120,
    widthCm: 80,
    heightCm: 100,
    weightKg: 380,
    quantity: 8,
  },
  {
    id: "sku-2",
    label: "Standard Carton",
    lengthCm: 60,
    widthCm: 40,
    heightCm: 40,
    weightKg: 16,
    quantity: 24,
  },
];

const INTERNATIONAL_MODES: Array<{ value: QuoteServiceMode; key: string }> = [
  { value: "sea_fcl", key: "modeSeaFcl" },
  { value: "sea_lcl", key: "modeSeaLcl" },
  { value: "air", key: "modeAir" },
  { value: "road_crossborder", key: "modeCrossBorder" },
];

const CONTAINER_OPTIONS: Array<{ code: string | null; label: string }> = [
  { code: null, label: "Auto" },
  { code: "CONT_20DC", label: "20' DC" },
  { code: "CONT_40DC", label: "40' DC" },
  { code: "CONT_40HC", label: "40' HC" },
];

function formatMoney(amount: number, currency: string): string {
  if (currency.toUpperCase() === "VND") {
    return formatVnd(amount);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function QuoteClient() {
  const t = useTranslations("quote");
  const locale = useLocale();
  const { user, isAuthenticated, hydrate } = useAuthStore();
  const prefilledQuote = useSceneStore((s) => s.prefilledQuote);
  const setPrefilledQuote = useSceneStore((s) => s.setPrefilledQuote);

  // Active tab: "international" | "domestic"
  const [activeTab, setActiveTab] = useState<"international" | "domestic">(
    "international"
  );
  const [intlMode, setIntlMode] = useState<QuoteServiceMode>("sea_fcl");
  const [hubs, setHubs] = useState<LogisticsHub[]>(FALLBACK_HUBS);
  const [originHubCode, setOriginHubCode] = useState<string>("CNGZG");
  const [destinationHubCode, setDestinationHubCode] = useState<string>("VNSGN");
  const [preferredContainerCode, setPreferredContainerCode] = useState<
    string | null
  >(null);

  // Domestic fields
  const [pickupAddress, setPickupAddress] = useState(
    "KCN Tân Bình, TP. Hồ Chí Minh"
  );
  const [dropoffAddress, setDropoffAddress] = useState(
    "Cảng Cát Lái, TP. Thủ Đức, TP. Hồ Chí Minh"
  );
  const [pickupCoords, setPickupCoords] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [dropoffCoords, setDropoffCoords] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [distanceKm, setDistanceKm] = useState<string>("24");
  const [pickupSuggestions, setPickupSuggestions] = useState<GeocodeResult[]>(
    []
  );
  const [dropoffSuggestions, setDropoffSuggestions] = useState<GeocodeResult[]>(
    []
  );
  const [geocodeDisabledNotice, setGeocodeDisabledNotice] = useState(false);

  // Cargo items
  const [cargoRows, setCargoRows] = useState<CargoRow[]>(DEFAULT_CARGO_ROWS);

  // Simulation state
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<V2QuoteSimulateResponse | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [laboonBannerVisible, setLaboonBannerVisible] = useState(false);

  // Official Quote / Lead Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadSuccess, setLeadSuccess] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);

  const pickupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dropoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialSimDoneRef = useRef(false);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName || "");
      setCustomerEmail((prev) => prev || user.email || "");
      setCustomerPhone((prev) => prev || user.phoneNumber || "");
    }
  }, [user]);

  // Fetch live hubs from FastAPI via BFF proxy
  useEffect(() => {
    let active = true;
    async function loadHubs() {
      try {
        const res = await fetch("/api/proxy/v2/hubs");
        if (!res.ok) return;
        const json: unknown = await res.json();
        const parsed = LogisticsHubListSchema.safeParse(json);
        if (active && parsed.success && parsed.data.length > 0) {
          setHubs(parsed.data);
        }
      } catch {
        // Fallback hubs remain active
      }
    }
    void loadHubs();
    return () => {
      active = false;
    };
  }, []);

  const runSimulation = useCallback(
    async (overrides?: {
      tab?: "international" | "domestic";
      serviceMode?: QuoteServiceMode;
      originCode?: string;
      destCode?: string;
      preferredCode?: string | null;
      distKm?: number;
      rows?: CargoRow[];
    }) => {
      const targetTab = overrides?.tab ?? activeTab;
      const effectiveMode: QuoteServiceMode =
        overrides?.serviceMode ??
        (targetTab === "domestic" ? "road" : intlMode);
      const effectiveOrigin = overrides?.originCode ?? originHubCode;
      const effectiveDest = overrides?.destCode ?? destinationHubCode;
      const effectivePreferred =
        overrides && "preferredCode" in overrides
          ? overrides.preferredCode
          : preferredContainerCode;
      const effectiveRows = overrides?.rows ?? cargoRows;
      const parsedDist = overrides?.distKm ?? parseFloat(distanceKm);

      if (effectiveRows.length === 0) {
        setErrorMsg(t("errorNoCargo"));
        return;
      }

      if (
        effectiveMode === "road" &&
        (!Number.isFinite(parsedDist) || parsedDist <= 0)
      ) {
        setErrorMsg(t("errorInvalidDistance"));
        return;
      }

      setErrorMsg(null);
      setSimulating(true);
      try {
        const body = {
          serviceMode: effectiveMode,
          originHubCode:
            effectiveMode === "road" ? null : effectiveOrigin,
          destinationHubCode:
            effectiveMode === "road" ? null : effectiveDest,
          pickupAddress: effectiveMode === "road" ? pickupAddress : null,
          dropoffAddress: effectiveMode === "road" ? dropoffAddress : null,
          distanceKm: effectiveMode === "road" ? parsedDist : null,
          preferredContainerCode: effectivePreferred ?? null,
          items: effectiveRows.map((row) => ({
            label: row.label.trim() || "Cargo SKU",
            lengthCm: Math.max(1, Number(row.lengthCm) || 10),
            widthCm: Math.max(1, Number(row.widthCm) || 10),
            heightCm: Math.max(1, Number(row.heightCm) || 10),
            weightKg: Math.max(0.1, Number(row.weightKg) || 1),
            quantity: Math.max(1, Math.round(Number(row.quantity) || 1)),
          })),
        };

        const res = await fetch("/api/proxy/v2/quote/simulate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        const payload: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          setErrorMsg(
            extractApiErrorMessage(payload, t("errorEstimateFailed"))
          );
          return;
        }

        const parsed = V2QuoteSimulateResponseSchema.safeParse(payload);
        if (!parsed.success) {
          setErrorMsg(t("errorEstimateFailed"));
          return;
        }
        setSimResult(parsed.data);
      } catch {
        setErrorMsg(t("errorEstimateFailed"));
      } finally {
        setSimulating(false);
      }
    },
    [
      activeTab,
      intlMode,
      originHubCode,
      destinationHubCode,
      preferredContainerCode,
      cargoRows,
      distanceKm,
      pickupAddress,
      dropoffAddress,
      t,
    ]
  );

  // Hydrate from Laboon AI prefilledQuote store OR run initial default simulation
  useEffect(() => {
    if (prefilledQuote) {
      const isDomestic = prefilledQuote.serviceMode === "road";
      const nextTab = isDomestic ? "domestic" : "international";
      let nextMode: QuoteServiceMode = isDomestic ? "road" : "sea_fcl";
      if (
        prefilledQuote.serviceMode &&
        ["sea_fcl", "sea_lcl", "air", "road_crossborder", "road"].includes(
          prefilledQuote.serviceMode
        )
      ) {
        nextMode = prefilledQuote.serviceMode as QuoteServiceMode;
      }

      const corridorPair = prefilledQuote.corridor
        ? CORRIDOR_DEFAULT_HUBS[prefilledQuote.corridor]
        : undefined;
      const nextOrigin = corridorPair?.origin ?? originHubCode;
      const nextDest = corridorPair?.dest ?? destinationHubCode;
      const nextContainer = prefilledQuote.containerCode ?? null;

      let nextRows = cargoRows;
      if (
        (typeof prefilledQuote.cbm === "number" && prefilledQuote.cbm > 0) ||
        (typeof prefilledQuote.weightKg === "number" &&
          prefilledQuote.weightKg > 0)
      ) {
        const targetCbm = prefilledQuote.cbm && prefilledQuote.cbm > 0 ? prefilledQuote.cbm : 6;
        const unitCbm = 1.2 * 1.0 * 1.0; // 1.2 CBM pallet
        const qty = Math.max(1, Math.round(targetCbm / unitCbm));
        const unitWeight =
          prefilledQuote.weightKg && prefilledQuote.weightKg > 0
            ? Math.max(10, Math.round(prefilledQuote.weightKg / qty))
            : 350;
        nextRows = [
          {
            id: `laboon-${Date.now()}`,
            label: "Laboon AI Cargo",
            lengthCm: 120,
            widthCm: 100,
            heightCm: 100,
            weightKg: unitWeight,
            quantity: qty,
          },
        ];
        setCargoRows(nextRows);
      }

      setActiveTab(nextTab);
      if (!isDomestic) setIntlMode(nextMode);
      setOriginHubCode(nextOrigin);
      setDestinationHubCode(nextDest);
      setPreferredContainerCode(nextContainer);
      if (prefilledQuote.pickupAddress) {
        setPickupAddress(prefilledQuote.pickupAddress);
      }
      if (prefilledQuote.dropoffAddress) {
        setDropoffAddress(prefilledQuote.dropoffAddress);
      }
      const nextDist =
        typeof prefilledQuote.distanceKm === "number" &&
        prefilledQuote.distanceKm > 0
          ? prefilledQuote.distanceKm
          : 24;
      if (isDomestic) {
        setDistanceKm(String(nextDist));
      }

      setLaboonBannerVisible(true);
      initialSimDoneRef.current = true;
      void runSimulation({
        tab: nextTab,
        serviceMode: nextMode,
        originCode: nextOrigin,
        destCode: nextDest,
        preferredCode: nextContainer,
        distKm: nextDist,
        rows: nextRows,
      });
      return;
    }

    if (!initialSimDoneRef.current) {
      initialSimDoneRef.current = true;
      void runSimulation();
    }
  }, [prefilledQuote]); // eslint-disable-line react-hooks/exhaustive-deps

  // Compute driving distance via OSRM when both domestic coordinates are chosen
  useEffect(() => {
    let active = true;
    async function fetchRouteDistance() {
      if (!pickupCoords || !dropoffCoords) return;
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${pickupCoords.lon},${pickupCoords.lat};${dropoffCoords.lon},${dropoffCoords.lat}?overview=false`;
        const res = await fetch(url);
        if (!res.ok) return;
        const data = (await res.json()) as {
          routes?: Array<{ distance?: number }>;
        };
        const meters = data.routes?.[0]?.distance;
        if (active && typeof meters === "number" && meters > 0) {
          setDistanceKm((meters / 1000).toFixed(1));
        }
      } catch {
        // User can refine distance manually
      }
    }
    void fetchRouteDistance();
    return () => {
      active = false;
    };
  }, [pickupCoords, dropoffCoords]);

  const queryGeocode = async (
    query: string,
    setter: (items: GeocodeResult[]) => void
  ) => {
    if (query.trim().length < 3) {
      setter([]);
      return;
    }
    try {
      const res = await fetch(
        `/api/geocode?q=${encodeURIComponent(query.trim())}`
      );
      if (res.status === 503) {
        setGeocodeDisabledNotice(true);
        setter([]);
        return;
      }
      if (!res.ok) {
        setter([]);
        return;
      }
      const data = (await res.json()) as { results?: GeocodeResult[] };
      setter(Array.isArray(data.results) ? data.results : []);
    } catch {
      setter([]);
    }
  };

  const handleAddressChange = (
    type: "pickup" | "dropoff",
    value: string
  ) => {
    if (type === "pickup") {
      setPickupAddress(value);
      setPickupCoords(null);
      if (pickupTimerRef.current) clearTimeout(pickupTimerRef.current);
      pickupTimerRef.current = setTimeout(() => {
        void queryGeocode(value, setPickupSuggestions);
      }, 350);
    } else {
      setDropoffAddress(value);
      setDropoffCoords(null);
      if (dropoffTimerRef.current) clearTimeout(dropoffTimerRef.current);
      dropoffTimerRef.current = setTimeout(() => {
        void queryGeocode(value, setDropoffSuggestions);
      }, 350);
    }
  };

  const addCargoRow = (preset?: Partial<CargoRow>) => {
    setCargoRows((prev) => [
      ...prev,
      {
        id: `sku-${Date.now()}-${prev.length + 1}`,
        label: preset?.label ?? `Cargo SKU ${prev.length + 1}`,
        lengthCm: preset?.lengthCm ?? 80,
        widthCm: preset?.widthCm ?? 60,
        heightCm: preset?.heightCm ?? 60,
        weightKg: preset?.weightKg ?? 45,
        quantity: preset?.quantity ?? 4,
      },
    ]);
  };

  const updateCargoRow = (
    id: string,
    field: keyof CargoRow,
    value: string | number
  ) => {
    setCargoRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const removeCargoRow = (id: string) => {
    setCargoRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const handleTabSwitch = (nextTab: "international" | "domestic") => {
    setActiveTab(nextTab);
    setPreferredContainerCode(null);
    void runSimulation({
      tab: nextTab,
      serviceMode: nextTab === "domestic" ? "road" : intlMode,
      preferredCode: null,
    });
  };

  const handleContainerSwitch = (code: string | null) => {
    setPreferredContainerCode(code);
    void runSimulation({ preferredCode: code });
  };

  const handleDomesticVehicleSelect = (option: DomesticVehicleOption) => {
    setPreferredContainerCode(option.vehicleCode);
    void runSimulation({
      tab: "domestic",
      serviceMode: "road",
      preferredCode: option.vehicleCode,
    });
  };

  const hubLabel = (hub: LogisticsHub) =>
    `${hub.code} — ${locale === "vi" ? hub.nameVi : hub.name}`;

  const selectedOriginHub = useMemo(
    () => hubs.find((h) => h.code === originHubCode),
    [hubs, originHubCode]
  );
  const selectedDestHub = useMemo(
    () => hubs.find((h) => h.code === destinationHubCode),
    [hubs, destinationHubCode]
  );

  const handleSubmitOfficialQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simResult) return;

    setLeadError(null);
    setLeadSuccess(null);
    setSubmittingLead(true);

    try {
      const isDomesticAuthedLead =
        activeTab === "domestic" &&
        isAuthenticated &&
        simResult.equipment.vehicleTypeId != null;

      if (isDomesticAuthedLead) {
        const res = await fetch("/api/proxy/quote/lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: customerName.trim(),
            customerEmail: customerEmail.trim(),
            pickupAddress: pickupAddress.trim(),
            dropoffAddress: dropoffAddress.trim(),
            distanceKm: parseFloat(distanceKm) || 10,
            selectedVehicleTypeId: simResult.equipment.vehicleTypeId,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setLeadError(extractApiErrorMessage(data, t("leadSubmitError")));
          return;
        }
        setLeadSuccess(t("leadSubmitSuccess"));
        return;
      }

      // International or Guest quote submission via /api/proxy/contact with full specs
      const skuSummary = cargoRows
        .map(
          (r) =>
            `- ${r.label}: ${r.lengthCm}x${r.widthCm}x${r.heightCm} cm, ${r.weightKg} kg × ${r.quantity}`
        )
        .join("\n");

      const routeLine =
        activeTab === "domestic"
          ? `${pickupAddress} -> ${dropoffAddress} (${distanceKm} km)`
          : `${selectedOriginHub?.code ?? originHubCode} -> ${selectedDestHub?.code ?? destinationHubCode}`;

      const priceRange = `${formatMoney(
        simResult.summary.estimatedCostMin,
        simResult.summary.currency
      )} - ${formatMoney(
        simResult.summary.estimatedCostMax,
        simResult.summary.currency
      )}`;

      const compiledMessage = [
        `[3D QUOTE SIMULATION REQUEST]`,
        `Mode: ${simResult.summary.serviceMode.toUpperCase()}`,
        `Route: ${routeLine}`,
        `Equipment: ${simResult.equipment.name} (${simResult.equipment.code})`,
        `Volume: ${simResult.summary.totalCbm.toFixed(2)} CBM (${simResult.summary.volumeUtilizationPct.toFixed(1)}% used)`,
        `Weight: ${simResult.summary.totalWeightKg} kg actual / ${simResult.summary.chargeableWeightKg} kg chargeable`,
        `Estimated Range: ${priceRange} (${simResult.summary.transitDaysMin}-${simResult.summary.transitDaysMax} days)`,
        `Cargo Items:\n${skuSummary}`,
        customerNotes.trim() ? `Notes: ${customerNotes.trim()}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      const res = await fetch("/api/proxy/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: customerName.trim(),
          email: customerEmail.trim(),
          phone: customerPhone.trim() || "N/A",
          subject: `3D Quote: ${simResult.summary.serviceMode.toUpperCase()} (${routeLine})`,
          message: compiledMessage,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setLeadError(extractApiErrorMessage(data, t("leadSubmitError")));
        return;
      }
      setLeadSuccess(t("leadSubmitSuccess"));
    } catch {
      setLeadError(t("leadSubmitError"));
    } finally {
      setSubmittingLead(false);
    }
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Laboon AI Hydration Banner */}
      {laboonBannerVisible && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-[#FF4D1C]/35 bg-[#FF4D1C]/[0.07] px-4 py-3 text-sm text-[#F5F7FA]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-[#FF4D1C]" />
            <span>{t("laboonPrefillBanner")}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setLaboonBannerVisible(false);
              setPrefilledQuote(null);
            }}
            className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#949BA6] hover:text-[#F5F7FA]"
          >
            {t("dismiss")}
          </button>
        </div>
      )}

      {/* Main Split-Pane Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT PANE: Configuration Form */}
        <div className="space-y-6 lg:col-span-5">
          {/* Mode Switch Tabs */}
          <div className="grid grid-cols-2 border border-white/[0.08] bg-[#0D1017]">
            <button
              type="button"
              onClick={() => handleTabSwitch("international")}
              className={cn(
                "flex items-center justify-center gap-2 px-4 py-3.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors",
                activeTab === "international"
                  ? "bg-[#F5F7FA] font-semibold text-[#07090D]"
                  : "text-[#949BA6] hover:bg-white/[0.03] hover:text-[#F5F7FA]"
              )}
            >
              <Globe2 className="h-3.5 w-3.5" />
              {t("tabInternational")}
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch("domestic")}
              className={cn(
                "flex items-center justify-center gap-2 border-l border-white/[0.08] px-4 py-3.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors",
                activeTab === "domestic"
                  ? "bg-[#F5F7FA] font-semibold text-[#07090D]"
                  : "text-[#949BA6] hover:bg-white/[0.03] hover:text-[#F5F7FA]"
              )}
            >
              <Truck className="h-3.5 w-3.5" />
              {t("tabDomestic")}
            </button>
          </div>

          {/* Route Card */}
          <div className="border border-white/[0.08] bg-[#0D1017] p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#949BA6]">
                01 · {t("sectionRoute")}
              </span>
              {activeTab === "international" && simResult?.summary.corridorCode && (
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#FF4D1C]">
                  {simResult.summary.corridorCode}
                </span>
              )}
            </div>

            {activeTab === "international" ? (
              <div className="space-y-4">
                {/* Service Mode Pills */}
                <div>
                  <label className="mb-2 block font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
                    {t("serviceModeLabel")}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {INTERNATIONAL_MODES.map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => {
                          setIntlMode(m.value);
                          void runSimulation({ serviceMode: m.value });
                        }}
                        className={cn(
                          "border px-3 py-2 text-left text-xs font-medium transition-colors",
                          intlMode === m.value
                            ? "border-[#FF4D1C] bg-[#FF4D1C]/[0.1] text-[#F5F7FA]"
                            : "border-white/[0.08] bg-[#07090D] text-[#949BA6] hover:border-white/[0.2] hover:text-[#F5F7FA]"
                        )}
                      >
                        {t(m.key)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Origin Hub */}
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
                    {t("originHubLabel")}
                  </label>
                  <select
                    value={originHubCode}
                    onChange={(e) => setOriginHubCode(e.target.value)}
                    className="w-full border border-white/[0.12] bg-[#07090D] px-3 py-2.5 text-sm text-[#F5F7FA] focus:border-white/[0.35] focus:outline-none"
                  >
                    {hubs.map((hub) => (
                      <option key={hub.code} value={hub.code}>
                        {hubLabel(hub)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Destination Hub */}
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
                    {t("destinationHubLabel")}
                  </label>
                  <select
                    value={destinationHubCode}
                    onChange={(e) => setDestinationHubCode(e.target.value)}
                    className="w-full border border-white/[0.12] bg-[#07090D] px-3 py-2.5 text-sm text-[#F5F7FA] focus:border-white/[0.35] focus:outline-none"
                  >
                    {hubs.map((hub) => (
                      <option key={hub.code} value={hub.code}>
                        {hubLabel(hub)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {geocodeDisabledNotice && (
                  <p className="border border-white/[0.08] bg-[#07090D] px-3 py-2 text-xs text-[#949BA6]">
                    {t("geocodeFallbackNotice")}
                  </p>
                )}

                {/* Pickup Address */}
                <div className="relative">
                  <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
                    <MapPin className="h-3 w-3 text-[#FF4D1C]" />
                    {t("pickupLabel")}
                  </label>
                  <input
                    type="text"
                    value={pickupAddress}
                    onChange={(e) =>
                      handleAddressChange("pickup", e.target.value)
                    }
                    placeholder={t("pickupPlaceholder")}
                    className="w-full border border-white/[0.12] bg-[#07090D] px-3 py-2.5 text-sm text-[#F5F7FA] placeholder:text-[#636B78] focus:border-white/[0.35] focus:outline-none"
                  />
                  {pickupSuggestions.length > 0 && (
                    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto border border-white/[0.14] bg-[#0D1017] shadow-2xl">
                      {pickupSuggestions.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setPickupAddress(item.displayName);
                            setPickupCoords({ lat: item.lat, lon: item.lon });
                            setPickupSuggestions([]);
                          }}
                          className="block w-full border-b border-white/[0.06] px-3 py-2 text-left text-xs text-[#F5F7FA] hover:bg-white/[0.05]"
                        >
                          {item.displayName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Dropoff Address */}
                <div className="relative">
                  <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
                    <Navigation className="h-3 w-3 text-[#949BA6]" />
                    {t("dropoffLabel")}
                  </label>
                  <input
                    type="text"
                    value={dropoffAddress}
                    onChange={(e) =>
                      handleAddressChange("dropoff", e.target.value)
                    }
                    placeholder={t("dropoffPlaceholder")}
                    className="w-full border border-white/[0.12] bg-[#07090D] px-3 py-2.5 text-sm text-[#F5F7FA] placeholder:text-[#636B78] focus:border-white/[0.35] focus:outline-none"
                  />
                  {dropoffSuggestions.length > 0 && (
                    <div className="absolute z-20 mt-1 max-h-48 w-full overflow-auto border border-white/[0.14] bg-[#0D1017] shadow-2xl">
                      {dropoffSuggestions.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setDropoffAddress(item.displayName);
                            setDropoffCoords({ lat: item.lat, lon: item.lon });
                            setDropoffSuggestions([]);
                          }}
                          className="block w-full border-b border-white/[0.06] px-3 py-2 text-left text-xs text-[#F5F7FA] hover:bg-white/[0.05]"
                        >
                          {item.displayName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Distance km */}
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
                    {t("distanceLabel")}
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(e.target.value)}
                    className="w-full border border-white/[0.12] bg-[#07090D] px-3 py-2.5 font-mono text-sm text-[#F5F7FA] focus:border-white/[0.35] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Multi-SKU Cargo Builder */}
          <div className="border border-white/[0.08] bg-[#0D1017] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#949BA6]">
                02 · {t("sectionCargo")}
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    addCargoRow({
                      label: "Euro Pallet",
                      lengthCm: 120,
                      widthCm: 80,
                      heightCm: 100,
                      weightKg: 400,
                      quantity: 4,
                    })
                  }
                  className="border border-white/[0.1] bg-[#07090D] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#949BA6] hover:border-white/[0.25] hover:text-[#F5F7FA]"
                >
                  + Pallet
                </button>
                <button
                  type="button"
                  onClick={() =>
                    addCargoRow({
                      label: "Carton",
                      lengthCm: 60,
                      widthCm: 40,
                      heightCm: 40,
                      weightKg: 15,
                      quantity: 20,
                    })
                  }
                  className="border border-white/[0.1] bg-[#07090D] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#949BA6] hover:border-white/[0.25] hover:text-[#F5F7FA]"
                >
                  + Carton
                </button>
                <button
                  type="button"
                  onClick={() => addCargoRow()}
                  className="inline-flex items-center gap-1 border border-white/[0.16] bg-white/[0.04] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F5F7FA] hover:border-white/[0.3]"
                >
                  <Plus className="h-3 w-3" />
                  {t("addSku")}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {cargoRows.map((row, idx) => (
                <div
                  key={row.id}
                  className="border border-white/[0.08] bg-[#07090D] p-3.5"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div className="flex flex-1 items-center gap-2">
                      <span className="font-mono text-[10px] text-[#636B78]">
                        #{idx + 1}
                      </span>
                      <input
                        type="text"
                        value={row.label}
                        onChange={(e) =>
                          updateCargoRow(row.id, "label", e.target.value)
                        }
                        className="w-full border-b border-white/[0.08] bg-transparent pb-0.5 text-xs font-medium text-[#F5F7FA] focus:border-white/[0.3] focus:outline-none"
                      />
                    </div>
                    {cargoRows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeCargoRow(row.id)}
                        aria-label="Remove SKU"
                        className="text-[#636B78] transition-colors hover:text-[#FF4D1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    <div>
                      <label className="block font-mono text-[9px] uppercase text-[#636B78]">
                        L (cm)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={2000}
                        value={row.lengthCm}
                        onChange={(e) =>
                          updateCargoRow(
                            row.id,
                            "lengthCm",
                            Number(e.target.value)
                          )
                        }
                        className="mt-1 w-full border border-white/[0.1] bg-[#0D1017] px-2 py-1.5 font-mono text-xs text-[#F5F7FA] focus:border-white/[0.3] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[9px] uppercase text-[#636B78]">
                        W (cm)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={row.widthCm}
                        onChange={(e) =>
                          updateCargoRow(
                            row.id,
                            "widthCm",
                            Number(e.target.value)
                          )
                        }
                        className="mt-1 w-full border border-white/[0.1] bg-[#0D1017] px-2 py-1.5 font-mono text-xs text-[#F5F7FA] focus:border-white/[0.3] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[9px] uppercase text-[#636B78]">
                        H (cm)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={row.heightCm}
                        onChange={(e) =>
                          updateCargoRow(
                            row.id,
                            "heightCm",
                            Number(e.target.value)
                          )
                        }
                        className="mt-1 w-full border border-white/[0.1] bg-[#0D1017] px-2 py-1.5 font-mono text-xs text-[#F5F7FA] focus:border-white/[0.3] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[9px] uppercase text-[#636B78]">
                        Kg/ea
                      </label>
                      <input
                        type="number"
                        min={0.5}
                        step={0.5}
                        max={50000}
                        value={row.weightKg}
                        onChange={(e) =>
                          updateCargoRow(
                            row.id,
                            "weightKg",
                            Number(e.target.value)
                          )
                        }
                        className="mt-1 w-full border border-white/[0.1] bg-[#0D1017] px-2 py-1.5 font-mono text-xs text-[#F5F7FA] focus:border-white/[0.3] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[9px] uppercase text-[#636B78]">
                        Qty
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100000}
                        value={row.quantity}
                        onChange={(e) =>
                          updateCargoRow(
                            row.id,
                            "quantity",
                            Number(e.target.value)
                          )
                        }
                        className="mt-1 w-full border border-white/[0.1] bg-[#0D1017] px-2 py-1.5 font-mono text-xs text-[#F5F7FA] focus:border-white/[0.3] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2 border border-[#FF4D1C]/40 bg-[#FF4D1C]/[0.08] p-3 text-xs text-[#F5F7FA]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D1C]" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => void runSimulation()}
              disabled={simulating}
              className="mt-5 flex w-full items-center justify-center gap-2 bg-[#F5F7FA] px-5 py-3.5 text-sm font-semibold text-[#07090D] transition-colors hover:bg-white disabled:opacity-60"
            >
              {simulating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Calculator className="h-4 w-4" />
              )}
              {simulating ? t("simulating") : t("simulateButton")}
            </button>
          </div>
        </div>

        {/* RIGHT PANE: Sticky 3D Container Stage + Estimate Breakdown */}
        <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-7 lg:self-start">
          {simResult ? (
            <>
              <ContainerVisualizer3D
                equipment={simResult.equipment}
                placements={simResult.placements}
                renderMode={simResult.renderMode}
                volumeUtilizationPct={simResult.summary.volumeUtilizationPct}
                weightUtilizationPct={simResult.summary.weightUtilizationPct}
                totalCbm={simResult.summary.totalCbm}
                totalWeightKg={simResult.summary.totalWeightKg}
                chargeableWeightKg={simResult.summary.chargeableWeightKg}
                overflowCount={simResult.summary.overflowCount}
                labels={{
                  resetCamera: t("resetCamera"),
                  individualMode: t("renderIndividual"),
                  palletMode: t("renderPalletGrouped"),
                  volumeUsed: t("volumeUsed"),
                  weightUsed: t("weightUsed"),
                  totalCbm: t("totalCbm"),
                  chargeableWeight: t("chargeableWeight"),
                  overflowAlert: t("overflowWarning", {
                    count: simResult.summary.overflowCount,
                  }),
                  dragHint: t("dragOrbitHint"),
                  fallbackCad: t("webglFallbackCad"),
                }}
              />

              {/* Equipment Quick-Switcher */}
              {activeTab === "international" ? (
                <div className="border border-white/[0.08] bg-[#0D1017] p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
                      {t("equipmentSwitcher")}
                    </span>
                    {simResult.equipment.autoRecommended && (
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#FF4D1C]">
                        {t("autoRecommended")}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {CONTAINER_OPTIONS.map((opt) => {
                      const isActive =
                        opt.code === null
                          ? preferredContainerCode === null
                          : simResult.equipment.code === opt.code &&
                            preferredContainerCode === opt.code;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => handleContainerSwitch(opt.code)}
                          className={cn(
                            "border px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] transition-colors",
                            isActive
                              ? "border-[#F5F7FA] bg-[#F5F7FA] font-semibold text-[#07090D]"
                              : "border-white/[0.08] bg-[#07090D] text-[#949BA6] hover:border-white/[0.22] hover:text-[#F5F7FA]"
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                simResult.domesticOptions.length > 0 && (
                  <div className="border border-white/[0.08] bg-[#0D1017] p-4">
                    <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
                      {t("domesticFleetOptions")}
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {simResult.domesticOptions.map((opt) => {
                        const selected =
                          simResult.equipment.code === opt.vehicleCode;
                        return (
                          <button
                            key={opt.vehicleTypeId}
                            type="button"
                            onClick={() => handleDomesticVehicleSelect(opt)}
                            className={cn(
                              "flex items-center justify-between border p-3 text-left transition-colors",
                              selected
                                ? "border-[#FF4D1C] bg-[#FF4D1C]/[0.08]"
                                : "border-white/[0.08] bg-[#07090D] hover:border-white/[0.2]"
                            )}
                          >
                            <div>
                              <div className="text-xs font-semibold text-[#F5F7FA]">
                                {opt.vehicleName}
                              </div>
                              <div className="mt-0.5 font-mono text-[10px] text-[#949BA6]">
                                {opt.capacityKg.toLocaleString()} kg ·{" "}
                                {opt.lengthM}×{opt.widthM}×{opt.heightM}m
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-mono text-xs font-semibold text-[#F5F7FA]">
                                {formatVnd(opt.estimatedPrice)}
                              </div>
                              <div
                                className={cn(
                                  "mt-0.5 font-mono text-[9px] uppercase tracking-[0.14em]",
                                  opt.fitsCargo
                                    ? "text-[#949BA6]"
                                    : "text-[#FF4D1C]"
                                )}
                              >
                                {opt.fitsCargo ? t("fitsCargo") : t("tightFit")}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )
              )}

              {/* Estimate & Breakdown Card */}
              <div className="border border-white/[0.08] bg-[#0D1017] p-6">
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
                      {t("estimatedRateRange")}
                    </div>
                    <div className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#F5F7FA] sm:text-4xl">
                      {simResult.summary.estimatedCostMin ===
                      simResult.summary.estimatedCostMax
                        ? formatMoney(
                            simResult.summary.estimatedCostMin,
                            simResult.summary.currency
                          )
                        : `${formatMoney(
                            simResult.summary.estimatedCostMin,
                            simResult.summary.currency
                          )} – ${formatMoney(
                            simResult.summary.estimatedCostMax,
                            simResult.summary.currency
                          )}`}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border border-white/[0.08] bg-[#07090D] px-3 py-2 font-mono text-xs text-[#F5F7FA]">
                    <Clock className="h-3.5 w-3.5 text-[#FF4D1C]" />
                    <span>
                      {t("transitTime", {
                        min: simResult.summary.transitDaysMin,
                        max: simResult.summary.transitDaysMax,
                      })}
                    </span>
                  </div>
                </div>

                {/* Itemized Breakdown */}
                {simResult.summary.breakdown.length > 0 && (
                  <div className="mt-4 space-y-2 border-b border-white/[0.08] pb-4">
                    {simResult.summary.breakdown.map((line, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="text-[#949BA6]">{line.label}</span>
                        <span className="font-mono text-[#F5F7FA]">
                          {formatMoney(line.amount, line.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Warnings if any */}
                {simResult.warnings.length > 0 && (
                  <ul className="mt-4 space-y-1.5 text-xs text-[#949BA6]">
                    {simResult.warnings.map((w, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 bg-[#FF4D1C]" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <p className="max-w-sm text-[11px] leading-relaxed text-[#636B78]">
                    {t("estimateDisclaimer")}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLeadSuccess(null);
                      setLeadError(null);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 bg-[#F5F7FA] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#07090D] transition-colors hover:bg-white"
                  >
                    {t("requestOfficialQuote")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-[460px] items-center justify-center border border-white/[0.08] bg-[#0D1017]">
              <div className="flex flex-col items-center gap-3 font-mono text-xs uppercase tracking-[0.18em] text-[#636B78]">
                <Box className="h-6 w-6 animate-pulse text-[#FF4D1C]" />
                <span>{t("simulating")}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Request Official Quote Modal */}
      {modalOpen && simResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg border border-white/[0.14] bg-[#0D1017] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 text-[#949BA6] hover:text-[#F5F7FA]"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FF4D1C]">
              {simResult.equipment.code} ·{" "}
              {simResult.summary.serviceMode.toUpperCase()}
            </div>
            <h2 className="mt-1.5 font-display text-xl font-bold text-[#F5F7FA]">
              {t("modalTitle")}
            </h2>
            <p className="mt-1 text-xs text-[#949BA6]">{t("modalSubtitle")}</p>

            {leadSuccess ? (
              <div className="mt-5 space-y-4 border border-white/[0.12] bg-[#07090D] p-5">
                <div className="flex items-start gap-2.5 text-sm text-[#F5F7FA]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF4D1C]" />
                  <span>{leadSuccess}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-full bg-[#F5F7FA] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#07090D]"
                >
                  {t("close")}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitOfficialQuote}
                className="mt-5 space-y-3.5"
              >
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#949BA6]">
                    {t("nameLabel")} *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full border border-white/[0.12] bg-[#07090D] px-3 py-2 text-sm text-[#F5F7FA] focus:border-white/[0.35] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#949BA6]">
                      {t("emailLabel")} *
                    </label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full border border-white/[0.12] bg-[#07090D] px-3 py-2 text-sm text-[#F5F7FA] focus:border-white/[0.35] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#949BA6]">
                      {t("phoneLabel")}
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full border border-white/[0.12] bg-[#07090D] px-3 py-2 text-sm text-[#F5F7FA] focus:border-white/[0.35] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.14em] text-[#949BA6]">
                    {t("notesLabel")}
                  </label>
                  <textarea
                    rows={3}
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder={t("notesPlaceholder")}
                    className="w-full border border-white/[0.12] bg-[#07090D] px-3 py-2 text-sm text-[#F5F7FA] placeholder:text-[#636B78] focus:border-white/[0.35] focus:outline-none"
                  />
                </div>

                {!isAuthenticated && activeTab === "domestic" && (
                  <p className="text-[11px] text-[#949BA6]">
                    {t("guestLeadHint")}{" "}
                    <Link
                      href="/auth"
                      className="underline decoration-white/30 underline-offset-4 hover:text-[#F5F7FA]"
                    >
                      {t("signInLink")}
                    </Link>
                  </p>
                )}

                {leadError && (
                  <div className="border border-[#FF4D1C]/40 bg-[#FF4D1C]/[0.08] p-2.5 text-xs text-[#F5F7FA]">
                    {leadError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingLead}
                  className="mt-2 flex w-full items-center justify-center gap-2 bg-[#F5F7FA] px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#07090D] hover:bg-white disabled:opacity-60"
                >
                  {submittingLead && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {t("submitOfficialQuote")}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
