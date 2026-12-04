import type { CorridorId } from "@/stores/useSceneStore";

export interface HubCoordinate {
  code: string;
  name: string;
  lat: number;
  lng: number;
  isVietnam?: boolean;
}

export interface CorridorMeta {
  id: Exclude<CorridorId, "ALL">;
  labelEn: string;
  labelVi: string;
  originCode: string;
  destCode: string;
  transitEn: string;
  transitVi: string;
  modesEn: string;
  modesVi: string;
  /** Target Euler rotation [x, y] to face this corridor toward camera */
  focusRotation: [number, number];
}

export const GLOBAL_HUBS: Record<string, HubCoordinate> = {
  VNSGN: { code: "VNSGN", name: "Ho Chi Minh City", lat: 10.76, lng: 106.79, isVietnam: true },
  VNHPH: { code: "VNHPH", name: "Hai Phong", lat: 20.84, lng: 106.69, isVietnam: true },
  CNGZG: { code: "CNGZG", name: "Guangzhou", lat: 23.13, lng: 113.26 },
  CNSZX: { code: "CNSZX", name: "Shenzhen", lat: 22.54, lng: 114.06 },
  CNSHA: { code: "CNSHA", name: "Shanghai", lat: 31.23, lng: 121.47 },
  SGSIN: { code: "SGSIN", name: "Singapore", lat: 1.26, lng: 103.82 },
  NLRTM: { code: "NLRTM", name: "Rotterdam", lat: 51.92, lng: 4.48 },
  USLAX: { code: "USLAX", name: "Los Angeles", lat: 33.74, lng: -118.28 },
  AUSYD: { code: "AUSYD", name: "Sydney", lat: -33.97, lng: 151.21 },
};

export const TRADE_CORRIDORS: CorridorMeta[] = [
  {
    id: "CN-VN",
    labelEn: "China – Vietnam",
    labelVi: "Trung Quốc – Việt Nam",
    originCode: "CNGZG",
    destCode: "VNSGN",
    transitEn: "3–5 days road · 4–7 days sea LCL/FCL",
    transitVi: "3–5 ngày đường bộ · 4–7 ngày đường biển",
    modesEn: "Cross-border Trucking · Sea FCL/LCL · 3rd-Party Settlement",
    modesVi: "Đường bộ xuyên biên giới · Biển FCL/LCL · Thanh toán 3 bên",
    focusRotation: [0.3, -3.56],
  },
  {
    id: "VN-SEA",
    labelEn: "Southeast Asia",
    labelVi: "Đông Nam Á (ASEAN)",
    originCode: "VNSGN",
    destCode: "SGSIN",
    transitEn: "3–5 days feeder · Daily ASEAN road/rail",
    transitVi: "3–5 ngày tuyến biển · Đường bộ/sắt ASEAN mỗi ngày",
    modesEn: "Intra-ASEAN Sea · Road · Rail Multimodal",
    modesVi: "Đa phương thức Biển · Đường bộ · Đường sắt Nội Á",
    focusRotation: [0.12, -3.44],
  },
  {
    id: "VN-EU",
    labelEn: "Vietnam – Europe",
    labelVi: "Việt Nam – Châu Âu",
    originCode: "VNSGN",
    destCode: "NLRTM",
    transitEn: "28–35 days ocean · 3–5 days air",
    transitVi: "28–35 ngày đường biển · 3–5 ngày hàng không",
    modesEn: "Weekly Ocean FCL/LCL · EU Customs Compliance",
    modesVi: "Tuyến biển FCL/LCL hàng tuần · Thông quan EU",
    focusRotation: [0.56, -2.55],
  },
  {
    id: "VN-US",
    labelEn: "Vietnam – USA",
    labelVi: "Việt Nam – Hoa Kỳ",
    originCode: "VNSGN",
    destCode: "USLAX",
    transitEn: "19–25 days ocean · 3–6 days air",
    transitVi: "19–25 ngày đường biển · 3–6 ngày hàng không",
    modesEn: "Trans-Pacific Ocean FCL · Priority Air Uplift",
    modesVi: "Tuyến biển xuyên Thái Bình Dương · Hàng không ưu tiên",
    focusRotation: [0.42, -4.65],
  },
  {
    id: "VN-AU",
    labelEn: "Vietnam – Australia",
    labelVi: "Việt Nam – Úc",
    originCode: "VNSGN",
    destCode: "AUSYD",
    transitEn: "14–19 days ocean · 2–4 days air",
    transitVi: "14–19 ngày đường biển · 2–4 ngày hàng không",
    modesEn: "Ocean FCL/LCL · Priority Air Freight",
    modesVi: "Vận tải biển FCL/LCL · Hàng không ưu tiên",
    focusRotation: [-0.22, -3.92],
  },
];

/**
 * Convert geographic (lat, lng) in degrees to a 3D point on a sphere of `radius`.
 */
export function latLngToVector3Tuple(
  lat: number,
  lng: number,
  radius: number
): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return [x, y, z];
}
