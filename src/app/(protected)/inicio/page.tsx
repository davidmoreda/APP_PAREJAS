"use client"

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { Heart, Copy, Users, Camera, Target, Smile } from 'lucide-react'
import Link from 'next/link'

export default function InicioPage() {
  const { user, partner, couple, setCouple, setPartner } = useAppStore()
  const [codigoPareja, setCodigoPareja] = useState('')
  const [isJoining, setIsJoining] = useState(false)
  const { toast } = useToast()
  const supabase = createClient()

  const copiarCodigo = () => {
    if (user?.couple_code) {
      navigator.clipboard.writeText(user.couple_code)
      toast({
        title: 'Código copiado',
        description: 'Comparte este código con tu pareja',
      })
    }
  }

  const unirsePareja = async () => {
    if (!codigoPareja.trim()) return

    setIsJoining(true)
    try {
      // Buscar el usuario con ese código
      const { data: partnerProfile, error: findError } = await supabase
        .from('profiles')
        .select('*')
        .eq('couple_code', codigoPareja.toUpperCase().trim())
        .single()

      if (findError || !partnerProfile) {
        toast({
          variant: 'destructive',
          title: 'Código no encontrado',
          description: 'Verifica que el código sea correcto',
        })
        return
      }

      if (partnerProfile.id === user?.id) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'No puedes unirte a ti mismo',
        })
        return
      }

      if (partnerProfile.couple_id) {
        toast({
          variant: 'destructive',
          title: 'Usuario no disponible',
          description: 'Esta persona ya tiene pareja',
        })
        return
      }

      // Crear la pareja
      const { data: newCouple, error: coupleError } = await supabase
        .from('couples')
        .insert({
          gift_mode_creator_id: partnerProfile.id,
        })
        .select()
        .single()

      if (coupleError || !newCouple) {
        throw new Error('Error al crear la pareja')
      }

      // Actualizar ambos perfiles
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          couple_id: newCouple.id,
          is_couple_creator: false,
        })
        .eq('id', user?.id)

      if (updateError) throw updateError

      await supabase
        .from('profiles')
        .update({
          couple_id: newCouple.id,
          is_couple_creator: true,
        })
        .eq('id', partnerProfile.id)

      setCouple(newCouple)
      setPartner(partnerProfile)

      toast({
        title: '¡Pareja creada!',
        description: `Ahora estás conectado/a con ${partnerProfile.nombre || 'tu pareja'}`,
      })

      // Recargar para actualizar el estado
      window.location.reload()
    } catch (error) {
      console.error(error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo crear la pareja',
      })
    } finally {
      setIsJoining(false)
    }
  }

  // Si no tiene pareja, mostrar pantalla de emparejamiento
  if (!couple) {
    return (
      <div className="p-4 space-y-6">
        <div className="text-center pt-8">
          <Heart className="h-16 w-16 text-love-500 mx-auto animate-heartbeat" />
          <h1 className="text-2xl font-bold mt-4">
            Hola, {user?.nombre || 'amor'}
          </h1>
          <p className="text-muted-foreground mt-2">
            Conecta con tu pareja para empezar
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Tu código de pareja
            </CardTitle>
            <CardDescription>
              Comparte este código con tu pareja para conectaros
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                value={user?.couple_code || ''}
                readOnly
                className="font-mono text-lg text-center tracking-wider"
              />
              <Button variant="outline" onClick={copiarCodigo}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              O introduce el código de tu pareja
            </span>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Unirse a pareja</CardTitle>
            <CardDescription>
              Introduce el código que te dio tu pareja
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Código de 6 caracteres"
              value={codigoPareja}
              onChange={(e) => setCodigoPareja(e.target.value.toUpperCase())}
              maxLength={6}
              className="font-mono text-lg text-center tracking-wider"
            />
            <Button
              onClick={unirsePareja}
              disabled={codigoPareja.length !== 6 || isJoining}
              className="w-full"
              variant="love"
            >
              {isJoining ? 'Conectando...' : 'Unirse'}
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Vista principal cuando ya tiene pareja
  return (
    <div className="p-4 space-y-6">
      <div className="text-center pt-4">
        <div className="flex justify-center items-center gap-3">
          <div className="text-right">
            <p className="font-medium">{user?.nombre || 'Tú'}</p>
            <p className="text-xs text-muted-foreground">Tú</p>
          </div>
          <Heart className="h-8 w-8 text-love-500 animate-pulse" />
          <div className="text-left">
            <p className="font-medium">{partner?.nombre || 'Tu pareja'}</p>
            <p className="text-xs text-muted-foreground">Tu pareja</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <QuickAccessCard
          href="/recuerdos"
          icon={Camera}
          label="Recuerdos"
          color="bg-purple-100 text-purple-600"
        />
        <QuickAccessCard
          href="/misiones"
          icon={Target}
          label="Misiones"
          color="bg-blue-100 text-blue-600"
        />
        <QuickAccessCard
          href="/mood"
          icon={Smile}
          label="Mood"
          color="bg-yellow-100 text-yellow-600"
        />
      </div>

      <MoodToday />
      <RecentMemories />
      <PendingMissions />
    </div>
  )
}

function QuickAccessCard({
  href,
  icon: Icon,
  label,
  color,
}: {
  href: string
  icon: React.ElementType
  label: string
  color: string
}) {
  return (
    <Link href={href}>
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4 flex flex-col items-center gap-2">
          <div className={`p-3 rounded-full ${color}`}>
            <Icon className="h-6 w-6" />
          </div>
          <span className="text-sm font-medium">{label}</span>
        </CardContent>
      </Card>
    </Link>
  )
}

function MoodToday() {
  const { user, partner } = useAppStore()
  const [myMood, setMyMood] = useState<number | null>(null)
  const [partnerMood, setPartnerMood] = useState<number | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const loadTodayMood = async () => {
      const today = new Date().toISOString().split('T')[0]

      if (user?.couple_id) {
        const { data } = await supabase
          .from('moods')
          .select('*')
          .eq('couple_id', user.couple_id)
          .eq('fecha', today)

        if (data) {
          const mine = data.find((m) => m.user_id === user.id)
          const theirs = data.find((m) => m.user_id === partner?.id)
          if (mine) setMyMood(mine.mood)
          if (theirs) setPartnerMood(theirs.mood)
        }
      }
    }

    loadTodayMood()
  }, [user, partner, supabase])

  const moodEmojis = ['😢', '😔', '😐', '🙂', '😊', '🥰']

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Mood de hoy</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex justify-around">
          <div className="text-center">
            <p className="text-3xl">{myMood !== null ? moodEmojis[myMood] : '❓'}</p>
            <p className="text-sm text-muted-foreground mt-1">Tú</p>
          </div>
          <div className="text-center">
            <p className="text-3xl">{partnerMood !== null ? moodEmojis[partnerMood] : '❓'}</p>
            <p className="text-sm text-muted-foreground mt-1">{partner?.nombre || 'Pareja'}</p>
          </div>
        </div>
        {myMood === null && (
          <Link href="/mood">
            <Button variant="outline" className="w-full mt-4">
              Registrar mi mood
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  )
}

function RecentMemories() {
  const { user } = useAppStore()
  const [count, setCount] = useState(0)
  const supabase = createClient()

  useEffect(() => {
    const loadCount = async () => {
      if (user?.couple_id) {
        const { count: memoryCount } = await supabase
          .from('memories')
          .select('*', { count: 'exact', head: true })
          .eq('couple_id', user.couple_id)

        setCount(memoryCount || 0)
      }
    }
    loadCount()
  }, [user, supabase])

  return (
    <Link href="/recuerdos">
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Camera className="h-8 w-8 text-purple-500" />
            <div>
              <p className="font-medium">Recuerdos</p>
              <p className="text-sm text-muted-foreground">{count} guardados</p>
            </div>
          </div>
          <span className="text-muted-foreground">→</span>
        </CardContent>
      </Card>
    </Link>
  )
}

function PendingMissions() {
  const { user } = useAppStore()
  const [pending, setPending] = useState(0)
  const supabase = createClient()

  useEffect(() => {
    const loadPending = async () => {
      if (user?.couple_id) {
        // Contar misiones no completadas
        const { data: missions } = await supabase
          .from('missions')
          .select('id')
          .or(`couple_id.eq.${user.couple_id},is_template.eq.true`)

        const { data: completions } = await supabase
          .from('mission_completions')
          .select('mission_id')
          .eq('couple_id', user.couple_id)

        const completedIds = new Set(completions?.map((c) => c.mission_id) || [])
        const pendingCount = missions?.filter((m) => !completedIds.has(m.id)).length || 0

        setPending(pendingCount)
      }
    }
    loadPending()
  }, [user, supabase])

  return (
    <Link href="/misiones">
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Target className="h-8 w-8 text-blue-500" />
            <div>
              <p className="font-medium">Misiones</p>
              <p className="text-sm text-muted-foreground">{pending} pendientes</p>
            </div>
          </div>
          <span className="text-muted-foreground">→</span>
        </CardContent>
      </Card>
    </Link>
  )
}
