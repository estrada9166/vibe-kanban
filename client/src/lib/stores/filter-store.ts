"use client";

import { create } from "zustand";
import type { TaskStatus } from "@/lib/types";

interface FilterState {
  statuses: TaskStatus[];
  priorities: number[];
  agent: string;
  role: string;
  searchQuery: string;
  setStatuses: (statuses: TaskStatus[]) => void;
  setPriorities: (priorities: number[]) => void;
  setAgent: (agent: string) => void;
  setRole: (role: string) => void;
  setSearchQuery: (query: string) => void;
  clearAll: () => void;
}

export const useFilterStore = create<FilterState>()((set) => ({
  statuses: [],
  priorities: [],
  agent: "",
  role: "",
  searchQuery: "",
  setStatuses: (statuses) => set({ statuses }),
  setPriorities: (priorities) => set({ priorities }),
  setAgent: (agent) => set({ agent }),
  setRole: (role) => set({ role }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  clearAll: () =>
    set({
      statuses: [],
      priorities: [],
      agent: "",
      role: "",
      searchQuery: "",
    }),
}));
