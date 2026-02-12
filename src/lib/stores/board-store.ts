"use client";

import { create } from "zustand";
import type { TaskStatus } from "@/lib/types";

interface BoardState {
  activeTaskId: string | null;
  overColumn: TaskStatus | null;
  setActiveTask: (id: string | null) => void;
  setOverColumn: (column: TaskStatus | null) => void;
  reset: () => void;
}

export const useBoardStore = create<BoardState>()((set) => ({
  activeTaskId: null,
  overColumn: null,
  setActiveTask: (id) => set({ activeTaskId: id }),
  setOverColumn: (column) => set({ overColumn: column }),
  reset: () => set({ activeTaskId: null, overColumn: null }),
}));
