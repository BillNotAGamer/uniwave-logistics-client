export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
  message?: string;
  detail?: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  email: string;
  fullName?: string | null;
  roles: string[];
  tokenType?: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface UserProfile {
  email: string;
  fullName?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  nationality?: string | null;
  tier?: string | null;
  isProfileComplete: boolean;
  requiresProfileCompletion: boolean;
  missingFields: string[];
}

export interface SessionMeResponse {
  authenticated: boolean;
  user: UserProfile | null;
  roles: string[];
}

export interface OrderSummary {
  id: string;
  orderCode: string;
  createdAt: string;
  currentStatus: number;
  pickupAddress: string;
  dropoffAddress: string;
  estimatedPrice: number;
  finalPrice?: number | null;
}

export interface TrackingStatusDisplay {
  text: string;
  color: string;
  icon: string;
}

export interface TrackingStep {
  key: string;
  label: string;
  completed: boolean;
  completedAt?: string | null;
  icon?: string | null;
}

export interface TrackingHistoryItem {
  createdAt: string;
  status: number | string;
  title?: string | null;
  description?: string | null;
  location?: string | null;
}

export interface TrackingResponse {
  orderCode: string;
  currentStatus: number;
  statusDisplay: TrackingStatusDisplay;
  steps: TrackingStep[];
  receiverName?: string | null;
  receiverPhone?: string | null;
  pickupAddress: string;
  dropoffAddress: string;
  distanceKm: number;
  vehicleName?: string | null;
  history: TrackingHistoryItem[];
}

export interface QuoteVehicleOption {
  vehicleTypeId: number;
  vehicleName: string;
  vehicleCode: string;
  capacityKg: number;
  lengthM: number;
  widthM: number;
  heightM: number;
  imageUrl?: string | null;
  estimatedPrice: number;
}

export interface QuoteEstimateResponse {
  distanceKm: number;
  vehicles: QuoteVehicleOption[];
}

export interface BlogPublicListItem {
  id: number;
  slug: string;
  title: string;
  summary?: string | null;
  thumbnailUrl?: string | null;
  publishedAt?: string | null;
  authorName?: string | null;
}

export interface BlogPublicDetail extends BlogPublicListItem {
  contentHtml: string;
}

export interface GeocodeResult {
  displayName: string;
  lat: number;
  lon: number;
}
