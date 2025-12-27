import { useState, useEffect, useCallback } from "react";

export type MomentId = "hungry" | "study-break" | "coffee-boba" | "going-out";

export interface Moment {
  id: MomentId;
  emoji: string;
  label: string;
  keywords: string[]; // Used for post prioritization
}

export const MOMENTS: Moment[] = [
  { 
    id: "hungry", 
    emoji: "🍔", 
    label: "Hungry",
    keywords: ["food", "restaurant", "lunch", "dinner", "breakfast", "meal", "eat", "hungry"]
  },
  { 
    id: "study-break", 
    emoji: "📚", 
    label: "Study Break",
    keywords: ["study", "quiet", "calm", "relax", "break", "chill", "nearby"]
  },
  { 
    id: "coffee-boba", 
    emoji: "☕", 
    label: "Coffee / Boba",
    keywords: ["coffee", "cafe", "boba", "tea", "drink", "latte", "espresso"]
  },
  { 
    id: "going-out", 
    emoji: "🎉", 
    label: "Going Out",
    keywords: ["nightlife", "party", "bar", "club", "entertainment", "fun", "going out", "night"]
  },
];

const MOMENT_STORAGE_KEY = "student_active_moment";

export function useMoment() {
  const [activeMoment, setActiveMomentState] = useState<MomentId | null>(() => {
    // Initialize from localStorage
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(MOMENT_STORAGE_KEY);
      if (stored && MOMENTS.some(m => m.id === stored)) {
        return stored as MomentId;
      }
    }
    return null;
  });

  // Persist to localStorage when moment changes
  useEffect(() => {
    if (activeMoment) {
      localStorage.setItem(MOMENT_STORAGE_KEY, activeMoment);
    } else {
      localStorage.removeItem(MOMENT_STORAGE_KEY);
    }
  }, [activeMoment]);

  const setActiveMoment = useCallback((momentId: MomentId | null) => {
    setActiveMomentState(momentId);
  }, []);

  const toggleMoment = useCallback((momentId: MomentId) => {
    setActiveMomentState(prev => prev === momentId ? null : momentId);
  }, []);

  const getActiveMomentData = useCallback((): Moment | null => {
    if (!activeMoment) return null;
    return MOMENTS.find(m => m.id === activeMoment) || null;
  }, [activeMoment]);

  return {
    activeMoment,
    setActiveMoment,
    toggleMoment,
    getActiveMomentData,
    moments: MOMENTS,
  };
}
