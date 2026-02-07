"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { Gift, Heart, Loader2, Lock } from 'lucide-react'

export default function RegaloPage() {
  const [passcode, setPasscode] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isVerifying, setIsVerifying] = useState(false)
  const [giftModeActive, setGiftModeActive] = useState(false)
  const [coupleId, setCoupleId] = useState<string | null>(null)
  const router = useRouter()
  const { toast } = useToast()
  const supabase = createClient()

  useEffect(() => {
    const checkGiftMode = async () => {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      // Obtener el perfil y couple_id
      const { data: profile } = await supabase
        .from('profiles')
        .select('couple_id')
        .eq('id', user.id)
        .single()

      if (!profile?.couple_id) {
        router.push('/inicio')
        return
      }

      setCoupleId(profile.couple_id)

      // Verificar si el modo regalo está activo
      const { data: couple } = await supabase
        .from('couples')
        .select('gift_mode_enabled, gift_mode_creator_id')
        .eq('id', profile.couple_id)
        .single()

      if (!couple?.gift_mode_enabled) {
        router.push('/inicio')
        return
      }

      // Si el usuario es el creador, no necesita passcode
      if (couple.gift_mode_creator_id === user.id) {
        router.push('/inicio')
        return
      }

      setGiftModeActive(true)
      setIsLoading(false)
    }

    checkGiftMode()
  }, [supabase, router])

  const verifyPasscode = async () => {
    if (!coupleId || passcode.length < 4) return

    setIsVerifying(true)
    try {
      const { data: couple } = await supabase
        .from('couples')
        .select('gift_mode_passcode')
        .eq('id', coupleId)
        .single()

      if (couple?.gift_mode_passcode === passcode) {
        // Guardar en sessionStorage para esta sesión
        sessionStorage.setItem('gift_mode_unlocked', 'true')
        toast({
          title: '¡Sorpresa desbloqueada!',
          description: 'Disfruta de tu regalo especial',
        })
        router.push('/inicio')
      } else {
        toast({
          variant: 'destructive',
          title: 'Código incorrecto',
          description: 'Intenta de nuevo',
        })
        setPasscode('')
      }
    } catch (error) {
      console.error(error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo verificar el código',
      })
    } finally {
      setIsVerifying(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && passcode.length >= 4) {
      verifyPasscode()
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-love">
        <Loader2 className="h-12 w-12 animate-spin text-white" />
      </div>
    )
  }

  if (!giftModeActive) {
    return null
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 gradient-love">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 relative">
            <Gift className="h-16 w-16 text-purple-500 animate-bounce" />
            <Heart className="h-6 w-6 text-love-500 absolute -top-1 -right-1 animate-pulse" />
          </div>
          <CardTitle className="text-2xl">Tienes un regalo</CardTitle>
          <CardDescription>
            Alguien especial te preparó una sorpresa
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <Lock className="h-8 w-8 mx-auto text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground mb-4">
              Introduce el código secreto para desbloquear
            </p>
          </div>

          <div className="flex gap-2 justify-center">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div
                key={index}
                className={`w-10 h-12 border-2 rounded-lg flex items-center justify-center text-xl font-bold transition-all ${
                  passcode[index]
                    ? 'border-love-500 bg-love-50'
                    : 'border-muted'
                }`}
              >
                {passcode[index] ? '•' : ''}
              </div>
            ))}
          </div>

          <Input
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            onKeyPress={handleKeyPress}
            placeholder="Código secreto"
            className="text-center text-2xl tracking-[0.5em] font-mono"
            maxLength={6}
            autoFocus
          />

          <Button
            onClick={verifyPasscode}
            variant="love"
            className="w-full"
            disabled={isVerifying || passcode.length < 4}
          >
            {isVerifying ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Verificando...
              </>
            ) : (
              'Desbloquear regalo'
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
