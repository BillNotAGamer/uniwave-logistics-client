export interface AdminDashboardStats {
  blogs: {
    draft: number;
    published: number;
    deleted: number;
  };
  totalCustomers: number;
  orders: {
    draft: number;
    carrierReceived: number;
    inTransit: number;
    delivered: number;
    deliveryFailed: number;
    cancelled: number;
  };
}

export interface AdminOrderListItem {
  id: string;
  orderCode: string;
  customerId: string;
  customerName?: string | null;
  customerEmail?: string | null;
  deliveryStatus: number; // 0=draft,1=carrier_received,2=in_transit,3=delivered,4=delivery_failed,5=cancelled
  createdAt: string;
  updatedAt?: string | null;
  pickupAddress: string;
  dropoffAddress: string;
  estimatedPrice: number;
  finalPrice?: number | null;
}

export interface AdminOrderDetail extends AdminOrderListItem {
  receiverName: string;
  receiverPhone: string;
  distanceKm: number;
  vehicleTypeId?: number | null;
  vehicleName?: string | null;
  serviceMode?: string;
  originHubId?: number | null;
  originHubCode?: string | null;
  destinationHubId?: number | null;
  destinationHubCode?: string | null;
  carrierName?: string | null;
  trackingReference?: string | null;
  estimatedDeliveryAt?: string | null;
}

export interface AdminLogisticsHubDto {
  id: number;
  code: string;
  name: string;
  nameVi: string;
  countryCode: string;
  hubType: string;
  lat: number;
  lng: number;
}

export interface AdminCustomerListItem {
  id: string;
  email: string;
  fullName?: string | null;
  phoneNumber?: string | null;
  tier: number; // 0=Bronze, 1=Silver, 2=Gold
  isActive: boolean;
  createdAt: string;
}

export interface AdminCustomerOrderSummary {
  id: string;
  orderCode: string;
  deliveryStatus: number;
  createdAt: string;
  estimatedPrice: number;
  finalPrice?: number | null;
}

export interface AdminCustomerDetail extends AdminCustomerListItem {
  address?: string | null;
  orders: AdminCustomerOrderSummary[];
}

export interface AdminBlogListItem {
  id: number;
  slug: string;
  title: string;
  status: number; // 0=draft, 1=published, 2=deleted
  createdAt: string;
  updatedAt?: string | null;
  publishedAt?: string | null;
  authorName?: string | null;
}

export interface AdminBlogDetail extends AdminBlogListItem {
  summary?: string | null;
  contentHtml: string;
  thumbnailUrl?: string | null;
}

export interface AdminVehicleDto {
  id: number;
  name: string;
  code: string;
  capacityKg: number;
  lengthM: number;
  widthM: number;
  heightM: number;
  imageUrl?: string | null;
  isActive: boolean;
}

export interface AdminVehiclePricingDto {
  id: number;
  vehicleTypeId: number;
  vehicleName: string;
  vehicleCode: string;
  basePrice: number;
  rate_2to10: number;
  rate_10to15: number;
  rate_15to40: number;
  rate_Over40: number;
  currency: string;
  isActive: boolean;
}

export const DELIVERY_STATUS_LABELS: Record<number, string> = {
  0: "Draft",
  1: "Carrier Received",
  2: "In Transit",
  3: "Delivered",
  4: "Delivery Failed",
  5: "Cancelled",
};

export const DELIVERY_STATUS_OPTIONS = [
  { value: 0, label: "Draft" },
  { value: 1, label: "Carrier Received" },
  { value: 2, label: "In Transit" },
  { value: 3, label: "Delivered" },
  { value: 4, label: "Delivery Failed" },
  { value: 5, label: "Cancelled" },
] as const;

export const SERVICE_MODE_OPTIONS = [
  { value: "road", label: "Domestic Road" },
  { value: "sea_fcl", label: "Sea Freight (FCL)" },
  { value: "sea_lcl", label: "Sea Freight (LCL)" },
  { value: "air", label: "Air Freight" },
  { value: "road_crossborder", label: "Cross-Border Trucking" },
] as const;

export const BLOG_STATUS_LABELS: Record<number, string> = {
  0: "Draft",
  1: "Published",
  2: "Deleted",
};

export const CUSTOMER_TIER_LABELS: Record<number, string> = {
  0: "Bronze",
  1: "Silver",
  2: "Gold",
};
