
import { create } from "zustand";

const USER_STORAGE_KEY = "pharmacy_user";

export const useAuthStore = create((set) => ({
  user: null,
  accessToken: null,
  loading: true,

  setUser: (user) => {
    set({ user });

    if (typeof window !== "undefined") {
      if (user) {
        sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        sessionStorage.removeItem(USER_STORAGE_KEY);
      }
    }
  },

  setAccessToken: (accessToken) => set({ accessToken }),

  setLoading: (loading) => set({ loading }),

  clearAuth: () => {
    set({
      user: null,
      accessToken: null,
    });

    if (typeof window !== "undefined") {
      sessionStorage.removeItem(USER_STORAGE_KEY);
    }
  },

  updateUser: (updatedUser) => {
    set((state) => {
      if (!state.user) return {};

      const user = {
        ...state.user,
        ...updatedUser,
      };

      if (typeof window !== "undefined") {
        sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      }

      return { user };
    });
  },
}));
