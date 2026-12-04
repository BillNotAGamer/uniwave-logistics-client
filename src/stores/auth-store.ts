"use client";

import { create } from "zustand";
import type { SessionMeResponse, UserProfile } from "@/lib/types";

interface AuthState {
  user: UserProfile | null;
  roles: string[];
  isAuthenticated: boolean;
  isLoading: boolean;
  initialized: boolean;
  hydrate: (force?: boolean) => Promise<void>;
  setSession: (payload: { user: UserProfile | null; roles: string[] }) => void;
  logout: () => Promise<void>;
}

let hydratePromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  roles: [],
  isAuthenticated: false,
  isLoading: false,
  initialized: false,

  hydrate: async (force = false) => {
    if (!force && get().initialized) {
      return;
    }
    if (hydratePromise) {
      return hydratePromise;
    }

    set({ isLoading: true });
    hydratePromise = (async () => {
      try {
        const res = await fetch("/api/session/me", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        if (!res.ok) {
          set({
            user: null,
            roles: [],
            isAuthenticated: false,
            isLoading: false,
            initialized: true,
          });
          return;
        }

        const data = (await res.json()) as SessionMeResponse;
        set({
          user: data.user,
          roles: Array.isArray(data.roles) ? data.roles : [],
          isAuthenticated: Boolean(data.authenticated && data.user),
          isLoading: false,
          initialized: true,
        });
      } catch {
        set({
          user: null,
          roles: [],
          isAuthenticated: false,
          isLoading: false,
          initialized: true,
        });
      } finally {
        hydratePromise = null;
      }
    })();

    return hydratePromise;
  },

  setSession: ({ user, roles }) => {
    set({
      user,
      roles,
      isAuthenticated: Boolean(user),
      initialized: true,
      isLoading: false,
    });
  },

  logout: async () => {
    try {
      await fetch("/api/session/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      set({
        user: null,
        roles: [],
        isAuthenticated: false,
        initialized: true,
        isLoading: false,
      });
    }
  },
}));
