import { z } from "zod";

export const LogisticsHubSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  nameVi: z.string(),
  countryCode: z.string(),
  hubType: z.string(),
  lat: z.number(),
  lng: z.number(),
});

export type LogisticsHub = z.infer<typeof LogisticsHubSchema>;

export const LogisticsHubListSchema = z.array(LogisticsHubSchema);

export const QuoteServiceModeSchema = z.enum([
  "sea_lcl",
  "sea_fcl",
  "air",
  "road_crossborder",
  "road",
]);

export type QuoteServiceMode = z.infer<typeof QuoteServiceModeSchema>;

export const CostBreakdownLineSchema = z.object({
  label: z.string(),
  amount: z.number(),
  currency: z.string(),
});

export const QuoteEquipmentSpecSchema = z.object({
  vehicleTypeId: z.number().nullable().optional(),
  code: z.string(),
  name: z.string(),
  category: z.string(),
  innerLengthCm: z.number(),
  innerWidthCm: z.number(),
  innerHeightCm: z.number(),
  maxPayloadKg: z.number(),
  maxCbm: z.number(),
  autoRecommended: z.boolean().default(true),
});

export type QuoteEquipmentSpec = z.infer<typeof QuoteEquipmentSpecSchema>;

export const QuotePlacement3DSchema = z.object({
  itemIndex: z.number(),
  posCm: z.tuple([z.number(), z.number(), z.number()]),
  dimsCm: z.tuple([z.number(), z.number(), z.number()]),
  colorHex: z.string(),
});

export type QuotePlacement3D = z.infer<typeof QuotePlacement3DSchema>;

export const DomesticVehicleOptionSchema = z.object({
  vehicleTypeId: z.number(),
  vehicleCode: z.string(),
  vehicleName: z.string(),
  capacityKg: z.number(),
  lengthM: z.number(),
  widthM: z.number(),
  heightM: z.number(),
  estimatedPrice: z.number(),
  fitsCargo: z.boolean(),
});

export type DomesticVehicleOption = z.infer<typeof DomesticVehicleOptionSchema>;

export const QuoteSimulationSummarySchema = z.object({
  serviceMode: QuoteServiceModeSchema,
  corridorCode: z.string().nullable().optional(),
  totalBoxes: z.number(),
  totalCbm: z.number(),
  totalWeightKg: z.number(),
  chargeableWeightKg: z.number(),
  volumeUtilizationPct: z.number(),
  weightUtilizationPct: z.number(),
  overflowCount: z.number(),
  estimatedCostMin: z.number(),
  estimatedCostMax: z.number(),
  currency: z.string(),
  transitDaysMin: z.number(),
  transitDaysMax: z.number(),
  breakdown: z.array(CostBreakdownLineSchema).default([]),
});

export const V2QuoteSimulateResponseSchema = z.object({
  summary: QuoteSimulationSummarySchema,
  equipment: QuoteEquipmentSpecSchema,
  renderMode: z.enum(["individual_boxes", "pallet_grouped"]),
  placements: z.array(QuotePlacement3DSchema).default([]),
  domesticOptions: z.array(DomesticVehicleOptionSchema).default([]),
  warnings: z.array(z.string()).default([]),
});

export type V2QuoteSimulateResponse = z.infer<
  typeof V2QuoteSimulateResponseSchema
>;
