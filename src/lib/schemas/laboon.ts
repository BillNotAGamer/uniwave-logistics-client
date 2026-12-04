import { z } from "zod";

export const CorridorSchema = z.enum([
  "ALL",
  "CN-VN",
  "VN-SEA",
  "VN-EU",
  "VN-US",
  "VN-AU",
]);

export const FocusCorridorActionSchema = z.object({
  type: z.literal("FOCUS_CORRIDOR"),
  payload: z.object({
    corridor: CorridorSchema,
    originCode: z.string().nullable().optional(),
    destCode: z.string().nullable().optional(),
    mode: z.string().nullable().optional(),
  }),
});

export const PrefillQuoteActionSchema = z.object({
  type: z.literal("PREFILL_QUOTE"),
  payload: z.object({
    pickupAddress: z.string().nullable().optional(),
    dropoffAddress: z.string().nullable().optional(),
    corridor: CorridorSchema.nullable().optional(),
    containerCode: z.string().nullable().optional(),
    serviceMode: z.string().nullable().optional(),
    cbm: z.number().nullable().optional(),
    weightKg: z.number().nullable().optional(),
    distanceKm: z.number().nullable().optional(),
  }),
});

export const LoadTrackingActionSchema = z.object({
  type: z.literal("LOAD_TRACKING"),
  payload: z.object({
    orderCode: z.string().min(3).max(64),
  }),
});

export const NavigateActionSchema = z.object({
  type: z.literal("NAVIGATE"),
  payload: z.object({
    path: z.string().min(1).max(255),
  }),
});

export const OpenContactHandoffActionSchema = z.object({
  type: z.literal("OPEN_CONTACT_HANDOFF"),
  payload: z.object({
    prefillMessage: z.string().nullable().optional(),
    topic: z.string().nullable().optional(),
  }),
});

export const LaboonActionSchema = z.discriminatedUnion("type", [
  FocusCorridorActionSchema,
  PrefillQuoteActionSchema,
  LoadTrackingActionSchema,
  NavigateActionSchema,
  OpenContactHandoffActionSchema,
]);

export const LaboonCitationSchema = z.object({
  title: z.string().min(1),
  url: z.string().min(1),
});

export const LaboonChatResponseSchema = z.object({
  sessionId: z.string().min(1),
  reply: z.string().min(1),
  actions: z.array(LaboonActionSchema).default([]),
  citations: z.array(LaboonCitationSchema).default([]),
  fallbackUsed: z.boolean().default(false),
});

export type LaboonAction = z.infer<typeof LaboonActionSchema>;
export type LaboonCitation = z.infer<typeof LaboonCitationSchema>;
export type LaboonChatResponse = z.infer<typeof LaboonChatResponseSchema>;
