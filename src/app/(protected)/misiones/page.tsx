"use client"

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import type { Mission, MissionCompletion, MissionCategoria, MissionDificultad, MissionModo } from '@/lib/types'
import { getCategoriaEmoji, getDificultadLabel, getModoLabel } from '@/lib/utils'
import {
  Plus,
  Target,
  Check,
  Clock,
  Users,
  User,
  Loader2,
  Trophy,
  Flame,
} from 'lucide-react'

interface MissionWithStatus extends Mission {
  myCompletion: MissionCompletion | null
  partnerCompletion: MissionCompletion | null
  isCompleted: boolean
  needsConfirmation: boolean
}

export default function MisionesPage() {
  const { user, partner } = useAppStore()
  const [missions, setMissions] = useState<MissionWithStatus[]>([])
  const [stats, setStats] = useState<{
    completadas_semana: number
    completadas_mes: number
    completadas_total: number
    racha_actual: number
  } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('pendientes')
  const { toast } = useToast()
  const supabase = createClient()

  const loadMissions = useCallback(async () => {
    if (!user?.couple_id) return

    // Cargar misiones (plantillas + propias)
    const { data: missionsData } = await supabase
      .from('missions')
      .select('*')
      .or(`couple_id.eq.${user.couple_id},is_template.eq.true`)
      .order('created_at', { ascending: false })

    // Cargar completaciones
    const { data: completionsData } = await supabase
      .from('mission_completions')
      .select('*')
      .eq('couple_id', user.couple_id)

    if (missionsData) {
      const completionsMap = new Map<string, MissionCompletion[]>()
      completionsData?.forEach((c) => {
        if (!completionsMap.has(c.mission_id)) {
          completionsMap.set(c.mission_id, [])
        }
        completionsMap.get(c.mission_id)!.push(c)
      })

      const processedMissions: MissionWithStatus[] = missionsData.map((mission) => {
        const completions = completionsMap.get(mission.id) || []
        const myCompletion = completions.find((c) => c.completed_by === user.id) || null
        const partnerCompletion = completions.find((c) => c.completed_by === partner?.id) || null

        let isCompleted = false
        let needsConfirmation = false

        if (mission.modo === 'coop') {
          // Coop: necesita que ambos confirmen
          isCompleted = completions.some((c) => c.is_confirmed)
          needsConfirmation = completions.length > 0 && !isCompleted
        } else if (mission.modo === 'solo_yo') {
          isCompleted = myCompletion !== null
        } else {
          // solo_pareja
          isCompleted = partnerCompletion !== null
        }

        return {
          ...mission,
          myCompletion,
          partnerCompletion,
          isCompleted,
          needsConfirmation,
        }
      })

      setMissions(processedMissions)
    }

    // Cargar stats
    const { data: statsData } = await supabase.rpc('get_mission_stats', {
      user_uuid: user.id,
    })
    if (statsData) {
      setStats(statsData)
    }

    setIsLoading(false)
  }, [user, partner, supabase])

  useEffect(() => {
    loadMissions()
  }, [loadMissions])

  const completeMission = async (mission: MissionWithStatus) => {
    if (!user?.couple_id) return

    try {
      if (mission.modo === 'coop' && mission.needsConfirmation) {
        // Confirmar la misión coop existente
        const existingCompletion = mission.myCompletion || mission.partnerCompletion
        if (existingCompletion && existingCompletion.completed_by !== user.id) {
          await supabase
            .from('mission_completions')
            .update({
              confirmed_by: user.id,
              is_confirmed: true,
              confirmed_at: new Date().toISOString(),
            })
            .eq('id', existingCompletion.id)

          toast({
            title: '¡Misión completada!',
            description: 'Habéis completado la misión juntos',
          })
        }
      } else {
        // Crear nueva completación
        await supabase.from('mission_completions').insert({
          mission_id: mission.id,
          couple_id: user.couple_id,
          completed_by: user.id,
          is_confirmed: mission.modo !== 'coop',
        })

        if (mission.modo === 'coop') {
          toast({
            title: 'Misión iniciada',
            description: 'Tu pareja debe confirmar para completarla',
          })
        } else {
          toast({
            title: '¡Misión completada!',
            description: 'Has ganado puntos de experiencia',
          })
        }
      }

      loadMissions()
    } catch (error) {
      console.error(error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo completar la misión',
      })
    }
  }

  const pendingMissions = missions.filter((m) => !m.isCompleted)
  const completedMissions = missions.filter((m) => m.isCompleted)

  if (isLoading) {
    return (
      <div className="p-4 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-love-500" />
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Misiones</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="love" size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Nueva
            </Button>
          </DialogTrigger>
          <CreateMissionDialog
            onClose={() => setIsDialogOpen(false)}
            onCreated={loadMissions}
          />
        </Dialog>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-4 gap-2">
          <StatCard
            icon={Trophy}
            value={stats.completadas_total}
            label="Total"
            color="text-yellow-500"
          />
          <StatCard
            icon={Target}
            value={stats.completadas_mes}
            label="Mes"
            color="text-blue-500"
          />
          <StatCard
            icon={Check}
            value={stats.completadas_semana}
            label="Semana"
            color="text-green-500"
          />
          <StatCard
            icon={Flame}
            value={stats.racha_actual}
            label="Racha"
            color="text-orange-500"
          />
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full">
          <TabsTrigger value="pendientes" className="flex-1">
            Pendientes ({pendingMissions.length})
          </TabsTrigger>
          <TabsTrigger value="completadas" className="flex-1">
            Completadas ({completedMissions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pendientes" className="space-y-3 mt-4">
          {pendingMissions.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  ¡Habéis completado todas las misiones!
                </p>
              </CardContent>
            </Card>
          ) : (
            pendingMissions.map((mission) => (
              <MissionCard
                key={mission.id}
                mission={mission}
                onComplete={() => completeMission(mission)}
              />
            ))
          )}
        </TabsContent>

        <TabsContent value="completadas" className="space-y-3 mt-4">
          {completedMissions.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Check className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  Aún no habéis completado misiones
                </p>
              </CardContent>
            </Card>
          ) : (
            completedMissions.map((mission) => (
              <MissionCard
                key={mission.id}
                mission={mission}
                onComplete={() => {}}
                showCompleted
              />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

function StatCard({
  icon: Icon,
  value,
  label,
  color,
}: {
  icon: React.ElementType
  value: number
  label: string
  color: string
}) {
  return (
    <Card>
      <CardContent className="p-3 text-center">
        <Icon className={`h-5 w-5 mx-auto ${color}`} />
        <p className="text-xl font-bold mt-1">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  )
}

function MissionCard({
  mission,
  onComplete,
  showCompleted = false,
}: {
  mission: MissionWithStatus
  onComplete: () => void
  showCompleted?: boolean
}) {
  const getModoIcon = () => {
    switch (mission.modo) {
      case 'coop':
        return <Users className="h-4 w-4" />
      case 'solo_yo':
        return <User className="h-4 w-4" />
      default:
        return <User className="h-4 w-4" />
    }
  }

  const getDificultadColor = () => {
    switch (mission.dificultad) {
      case 'S':
        return 'bg-green-100 text-green-700'
      case 'M':
        return 'bg-yellow-100 text-yellow-700'
      case 'L':
        return 'bg-red-100 text-red-700'
    }
  }

  return (
    <Card className={mission.isCompleted ? 'opacity-75' : ''}>
      <CardContent className="p-4">
        <div className="flex gap-3">
          <div className="text-3xl">{getCategoriaEmoji(mission.categoria)}</div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <h3 className="font-medium">{mission.titulo}</h3>
              <span className={`text-xs px-2 py-0.5 rounded ${getDificultadColor()}`}>
                {getDificultadLabel(mission.dificultad)}
              </span>
            </div>
            {mission.descripcion && (
              <p className="text-sm text-muted-foreground mt-1">
                {mission.descripcion}
              </p>
            )}
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                {getModoIcon()}
                {getModoLabel(mission.modo)}
              </span>
            </div>
          </div>
        </div>

        {!showCompleted && (
          <div className="mt-3 pt-3 border-t">
            {mission.needsConfirmation ? (
              <div className="flex items-center justify-between">
                <span className="text-sm text-yellow-600 flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Esperando confirmación
                </span>
                {mission.partnerCompletion && !mission.myCompletion && (
                  <Button size="sm" variant="love" onClick={onComplete}>
                    Confirmar
                  </Button>
                )}
              </div>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={onComplete}
              >
                <Check className="h-4 w-4 mr-1" />
                {mission.modo === 'coop' ? 'Iniciar' : 'Completar'}
              </Button>
            )}
          </div>
        )}

        {showCompleted && (
          <div className="mt-3 pt-3 border-t">
            <span className="text-sm text-green-600 flex items-center gap-1">
              <Check className="h-4 w-4" />
              Completada
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function CreateMissionDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: () => void
}) {
  const { user } = useAppStore()
  const [titulo, setTitulo] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [categoria, setCategoria] = useState<MissionCategoria>('romantica')
  const [dificultad, setDificultad] = useState<MissionDificultad>('M')
  const [modo, setModo] = useState<MissionModo>('coop')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()
  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.couple_id) return

    setIsSubmitting(true)
    try {
      const { error } = await supabase.from('missions').insert({
        couple_id: user.couple_id,
        created_by: user.id,
        titulo,
        descripcion: descripcion || null,
        categoria,
        dificultad,
        modo,
        is_template: false,
      })

      if (error) throw error

      toast({
        title: 'Misión creada',
        description: 'Tu nueva misión ha sido añadida',
      })

      onCreated()
      onClose()
    } catch (error) {
      console.error(error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo crear la misión',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>Nueva misión</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="titulo">Título *</Label>
          <Input
            id="titulo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Cocinar juntos..."
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="descripcion">Descripción</Label>
          <Textarea
            id="descripcion"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Detalles de la misión..."
            rows={2}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Categoría</Label>
            <Select value={categoria} onValueChange={(v) => setCategoria(v as MissionCategoria)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="romantica">💕 Romántica</SelectItem>
                <SelectItem value="viaje">✈️ Viaje</SelectItem>
                <SelectItem value="friki">🎮 Friki</SelectItem>
                <SelectItem value="casa">🏠 Casa</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Dificultad</Label>
            <Select value={dificultad} onValueChange={(v) => setDificultad(v as MissionDificultad)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="S">Fácil</SelectItem>
                <SelectItem value="M">Media</SelectItem>
                <SelectItem value="L">Difícil</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Modo</Label>
          <Select value={modo} onValueChange={(v) => setModo(v as MissionModo)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="coop">👫 Cooperativa (ambos)</SelectItem>
              <SelectItem value="solo_yo">👤 Solo yo</SelectItem>
              <SelectItem value="solo_pareja">💝 Solo mi pareja</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="love" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creando...
              </>
            ) : (
              'Crear misión'
            )}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
