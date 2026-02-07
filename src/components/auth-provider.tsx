"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store'
import type { Profile, Couple } from '@/lib/types'
import { Loader2, Heart } from 'lucide-react'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { setUser, setPartner, setCouple, setLoading, isLoading } = useAppStore()
  const [isInitialized, setIsInitialized] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
          setLoading(false)
          setIsInitialized(true)
          return
        }

        // Cargar perfil del usuario
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()

        if (profile) {
          setUser(profile as Profile)

          // Si tiene pareja, cargar datos de la pareja
          if (profile.couple_id) {
            // Cargar datos de la pareja (couple)
            const { data: couple } = await supabase
              .from('couples')
              .select('*')
              .eq('id', profile.couple_id)
              .single()

            if (couple) {
              setCouple(couple as Couple)
            }

            // Cargar perfil del partner
            const { data: partner } = await supabase
              .from('profiles')
              .select('*')
              .eq('couple_id', profile.couple_id)
              .neq('id', user.id)
              .single()

            if (partner) {
              setPartner(partner as Profile)
            }
          }
        }
      } catch (error) {
        console.error('Error loading user data:', error)
      } finally {
        setLoading(false)
        setIsInitialized(true)
      }
    }

    loadUserData()

    // Escuchar cambios de auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event) => {
        if (event === 'SIGNED_OUT') {
          useAppStore.getState().reset()
          router.push('/login')
        } else if (event === 'SIGNED_IN') {
          loadUserData()
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase, router, setUser, setPartner, setCouple, setLoading])

  if (!isInitialized || isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <Heart className="h-16 w-16 text-love-500 animate-heartbeat" />
        <Loader2 className="h-8 w-8 animate-spin text-love-500" />
        <p className="text-muted-foreground">Cargando...</p>
      </div>
    )
  }

  return <>{children}</>
}
