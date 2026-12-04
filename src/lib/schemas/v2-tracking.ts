import { z } from "zod";

export const RoutePoint3DSchema = z.object({
  label: z.string(),
  hubCode: z.string().nullable().optional(),
  countryCode: z.string().nullable().optional(),
  lat: z.number(),
  lng: z.number(),
  status: z.enum(["completed", "current", "upcoming"]),
  timestamp: z.string().nullable().optional(),
});

export type RoutePoint3D = z.infer<typeof RoutePoint3DSchema>;

export const RouteCoordinateSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  label: z.string().nullable().optional(),
});

export const Route3DPayloadSchema = z.object({
  hasCoordinates: z.boolean(),
  progressPercent: z.number(),
  origin: RoutePoint3DSchema.nullable().optional(),
  destination: RoutePoint3DSchema.nullable().optional(),
  currentPosition: RouteCoordinateSchema.nullable().optional(),
  waypoints: z.array(RoutePoint3DSchema).default([]),
});

export type Route3DPayload = z.infer<typeof Route3DPayloadSchema>;

export const V2TrackingTimelineEntrySchema = z.object({
  createdAt: z.string(),
  status: z.string(),
  title: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  hubCode: z.string().nullable().optional(),
  lat: z.number().nullable().optional(),
  lng: z.number().nullable().optional(),
  eventCode: z.string().nullable().optional(),
});

export type V2TrackingTimelineEntry = z.infer<
  typeof V2TrackingTimelineEntrySchema
>;

export const V2TrackingResponseSchema = z.object({
  orderCode: z.string(),
  serviceMode: z.string(),
  currentStatus: z.string(),
  carrierName: z.string().nullable().optional(),
  trackingReference: z.string().nullable().optional(),
  estimatedDeliveryAt: z.string().nullable().optional(),
  vehicleName: z.string(),
  distanceKm: z.number(),
  isAuthenticatedOwner: z.boolean(),
  receiver: z.object({
    name: z.string(),
    phone: z.string(),
  }),
  pickupSummary: z.string(),
  dropoffSummary: z.string(),
  route3D: Route3DPayloadSchema,
  timeline: z.array(V2TrackingTimelineEntrySchema).default([]),
});

export type V2TrackingResponse = z.infer<typeof V2TrackingResponseSchema>;
