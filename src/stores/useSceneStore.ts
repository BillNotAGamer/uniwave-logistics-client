"use client";

import { create } from "zustand";

export type CorridorId = "ALL" | "CN-VN" | "VN-SEA" | "VN-EU" | "VN-US" | "VN-AU";
export type HeroSlideIndex = 0 | 1 | 2;
export type GpuTier = "high" | "medium" | "low";

export interface PrefilledQuoteDraft {
  pickupAddress?: string | null;
  dropoffAddress?: string | null;
  corridor?: CorridorId | null;
  containerCode?: string | null;
  serviceMode?: string | null;
  cbm?: number | null;
  weightKg?: number | null;
  distanceKm?: number | null;
}

/**
 * Transient mutable ref updated at 60fps by GSAP ScrollTrigger.
 * Read directly inside R3F `useFrame` so scrolling triggers ZERO React re-renders.
 */
export const scrollProgressRef = { current: 0 };

interface SceneState {
  activeSlide: HeroSlideIndex;
  activeCorridor: CorridorId;
  prefilledQuote: PrefilledQuoteDraft | null;
  laboonOpen: boolean;
  gpuTier: GpuTier;
  contactHandoffDraft: { prefillMessage?: string; topic?: string } | null;

  setActiveSlide: (slide: HeroSlideIndex) => void;
  setActiveCorridor: (corridor: CorridorId) => void;
  setPrefilledQuote: (draft: PrefilledQuoteDraft | null) => void;
  setLaboonOpen: (open: boolean) => void;
  toggleLaboon: () => void;
  setGpuTier: (tier: GpuTier) => void;
  setContactHandoffDraft: (
    draft: { prefillMessage?: string; topic?: string } | null
  ) => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  activeSlide: 0,
  activeCorridor: "ALL",
  prefilledQuote: null,
  laboonOpen: false,
  gpuTier: "high",
  contactHandoffDraft: null,

  setActiveSlide: (activeSlide) => set({ activeSlide }),
  setActiveCorridor: (activeCorridor) => set({ activeCorridor }),
  setPrefilledQuote: (prefilledQuote) => set({ prefilledQuote }),
  setLaboonOpen: (laboonOpen) => set({ laboonOpen }),
  toggleLaboon: () => set((state) => ({ laboonOpen: !state.laboonOpen })),
  setGpuTier: (gpuTier) => set({ gpuTier }),
  setContactHandoffDraft: (contactHandoffDraft) => set({ contactHandoffDraft }),
}));
