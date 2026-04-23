import { create } from "zustand";
import type { Tables } from "@/types/database";

export type Profile = Pick<
  Tables<"profiles">,
  "user_id" | "full_name" | "role"
>;

interface SessionState {
  profile: Profile | null;
  setProfile: (profile: Profile | null) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  profile: null,
  setProfile: (profile) => set({ profile }),
}));
