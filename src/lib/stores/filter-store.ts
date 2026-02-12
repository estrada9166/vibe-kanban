"use client";

import { create } from "zustand";
import type { TaskStatus } from "@/lib/types";

interface FilterState {
  statuses: TaskStatus[];
  priorities: number[];
  agent: string;
  role: string;
  tag: string;
  searchQuery: string;
  setStatuses: (statuses: TaskStatus[]) => void;
  setPriorities: (priorities: number[]) => void;
  setAgent: (agent: string) => void;
  setRole: (role: string) => void;
  setTag: (tag: string) => void;
  setSearchQuery: (query: string) => void;
  clearAll: () => void;
}

export const useFilterStore = create<FilterState>()((set) => ({
  statuses: [],
  priorities: [],
  agent: "",
  role: "",
  tag: "",
  searchQuery: "",
  setStatuses: (statuses) => set({ statuses }),
  setPriorities: (priorities) => set({ priorities }),
  setAgent: (agent) => set({ agent }),
  setRole: (role) => set({ role }),
  setTag: (tag) => set({ tag }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  clearAll: () =>
    set({
      statuses: [],
      priorities: [],
      agent: "",
      role: "",
      tag: "",
      searchQuery: "",
    }),
}));
