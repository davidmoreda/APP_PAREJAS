"use client"

import { create } from 'zustand'
import type { Profile, Couple } from './types'

interface AppState {
  user: Profile | null
  partner: Profile | null
  couple: Couple | null
  isLoading: boolean
  setUser: (user: Profile | null) => void
  setPartner: (partner: Profile | null) => void
  setCouple: (couple: Couple | null) => void
  setLoading: (loading: boolean) => void
  reset: () => void
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  partner: null,
  couple: null,
  isLoading: true,
  setUser: (user) => set({ user }),
  setPartner: (partner) => set({ partner }),
  setCouple: (couple) => set({ couple }),
  setLoading: (isLoading) => set({ isLoading }),
  reset: () => set({ user: null, partner: null, couple: null, isLoading: false }),
}))
