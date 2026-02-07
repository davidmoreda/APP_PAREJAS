"use client"

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import type { Mood, NecesidadTipo, MoodStats } from '@/lib/types'
import { getMoodEmoji, getEnergiaEmoji, getNecesidadEmoji, formatDateShort } from '@/lib/utils'
import { Loader2, Check, Calendar, TrendingUp } from 'lucide-react'

const NECESIDADES: { value: NecesidadTipo; label: string; emoji: string }[] = [
  { value: 'abrazo', label: 'Un abrazo', emoji: '🤗' },
  { value: 'hablar', label: 'Hablar', emoji: '💬' },
  { value: 'espacio', label: 'Espacio', emoji: '🧘' },
  { value: 'plan', label: 'Hacer un plan', emoji: '📅' },
  { value: 'sorpresa', label: 'Una sorpresa', emoji: '🎁' },
  { value: 'chill', label: 'Chill', emoji: '🛋️' },
]

export default function MoodPage() {
  const { user, partner } = useAppStore()
  const [myMood, setMyMood] = useState<Mood | null>(null)
  const [partnerMood, setPartnerMood] = useState<Mood | null>(null)
  const [moodHistory, setMoodHistory] = useState<Mood[]>([])
  const [stats7, setStats7] = useState<MoodStats | null>(null)
  const [stats30, setStats30] = useState<MoodStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('hoy')
  const supabase = createClient()

  // Estado para formulario
  const [mood, setMood] = useState(3)
  const [energia, setEnergia] = useState(3)
  const [necesito, setNecesito] = useState<NecesidadTipo | null>(null)
  const [nota, setNota] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()

  const loadData = useCallback(async () => {
    if (!user?.couple_id) return

    const today = new Date().toISOString().split('T')[0]

    // Cargar mood de hoy
    const { data: todayMoods } = await supabase
      .from('moods')
      .select('*')
      .eq('couple_id', user.couple_id)
      .eq('fecha', today)

    if (todayMoods) {
      const mine = todayMoods.find((m) => m.user_id === user.id)
      const theirs = todayMoods.find((m) => m.user_id === partner?.id)

      if (mine) {
        setMyMood(mine as Mood)
        setMood(mine.mood)
        setEnergia(mine.energia)
        setNecesito(mine.necesito as NecesidadTipo | null)
        setNota(mine.nota || '')
      }
      if (theirs) setPartnerMood(theirs as Mood)
    }

    // Cargar historial
    const { data: history } = await supabase
      .from('moods')
      .select('*')
      .eq('couple_id', user.couple_id)
      .order('fecha', { ascending: false })
      .limit(60)

    if (history) {
      setMoodHistory(history as Mood[])
    }

    // Cargar stats
    const { data: s7 } = await supabase.rpc('get_mood_stats', {
      user_uuid: user.id,
      dias: 7,
    })
    if (s7) setStats7(s7)

    const { data: s30 } = await supabase.rpc('get_mood_stats', {
      user_uuid: user.id,
      dias: 30,
    })
    if (s30) setStats30(s30)

    setIsLoading(false)
  }, [user, partner, supabase])

  useEffect(() => {
    loadData()
  }, [loadData])

  const saveMood = async () => {
    if (!user?.couple_id) return

    setIsSaving(true)
    try {
      const today = new Date().toISOString().split('T')[0]

      const { error } = await supabase.from('moods').upsert(
        {
          user_id: user.id,
          couple_id: user.couple_id,
          fecha: today,
          mood,
          energia,
          necesito,
          nota: nota || null,
        },
        { onConflict: 'user_id,fecha' }
      )

      if (error) throw error

      toast({
        title: 'Mood guardado',
        description: 'Tu estado de ánimo ha sido registrado',
      })

      loadData()
    } catch (error) {
      console.error(error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo guardar el mood',
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="p-4 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-love-500" />
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Mood del día</h1>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full">
          <TabsTrigger value="hoy" className="flex-1">Hoy</TabsTrigger>
          <TabsTrigger value="historial" className="flex-1">Historial</TabsTrigger>
          <TabsTrigger value="stats" className="flex-1">Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="hoy" className="space-y-4 mt-4">
          {/* Vista lado a lado si hay mood de pareja */}
          {partnerMood && (
            <Card className="bg-love-50">
              <CardContent className="p-4">
                <div className="flex justify-around text-center">
                  <div>
                    <p className="text-4xl">{getMoodEmoji(partnerMood.mood)}</p>
                    <p className="text-sm mt-1 font-medium">{partner?.nombre || 'Tu pareja'}</p>
                    <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground mt-1">
                      <span>{getEnergiaEmoji(partnerMood.energia)}</span>
                      {partnerMood.necesito && (
                        <span>{getNecesidadEmoji(partnerMood.necesito)}</span>
                      )}
                    </div>
                    {partnerMood.nota && (
                      <p className="text-xs text-muted-foreground mt-2 italic">
                        "{partnerMood.nota}"
                      </p>
                    )}
                  </div>
                  {myMood && (
                    <div>
                      <p className="text-4xl">{getMoodEmoji(myMood.mood)}</p>
                      <p className="text-sm mt-1 font-medium">Tú</p>
                      <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground mt-1">
                        <span>{getEnergiaEmoji(myMood.energia)}</span>
                        {myMood.necesito && (
                          <span>{getNecesidadEmoji(myMood.necesito)}</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Formulario de mood */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {myMood ? 'Actualizar mi mood' : 'Registrar mi mood'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Mood slider */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label>¿Cómo te sientes?</Label>
                  <span className="text-3xl">{getMoodEmoji(mood)}</span>
                </div>
                <div className="flex justify-between text-2xl mb-2">
                  {[0, 1, 2, 3, 4, 5].map((m) => (
                    <button
                      key={m}
                      onClick={() => setMood(m)}
                      className={`transition-transform ${mood === m ? 'scale-125' : 'opacity-50'}`}
                    >
                      {getMoodEmoji(m)}
                    </button>
                  ))}
                </div>
                <Slider
                  value={[mood]}
                  onValueChange={([v]) => setMood(v)}
                  max={5}
                  step={1}
                  className="w-full"
                />
              </div>

              {/* Energía slider */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label>Nivel de energía</Label>
                  <span className="text-3xl">{getEnergiaEmoji(energia)}</span>
                </div>
                <div className="flex justify-between text-2xl mb-2">
                  {[0, 1, 2, 3, 4, 5].map((e) => (
                    <button
                      key={e}
                      onClick={() => setEnergia(e)}
                      className={`transition-transform ${energia === e ? 'scale-125' : 'opacity-50'}`}
                    >
                      {getEnergiaEmoji(e)}
                    </button>
                  ))}
                </div>
                <Slider
                  value={[energia]}
                  onValueChange={([v]) => setEnergia(v)}
                  max={5}
                  step={1}
                  className="w-full"
                />
              </div>

              {/* Necesidades */}
              <div className="space-y-3">
                <Label>Hoy necesito...</Label>
                <div className="grid grid-cols-3 gap-2">
                  {NECESIDADES.map((n) => (
                    <button
                      key={n.value}
                      onClick={() => setNecesito(necesito === n.value ? null : n.value)}
                      className={`p-3 rounded-lg border text-center transition-colors ${
                        necesito === n.value
                          ? 'border-love-500 bg-love-50'
                          : 'border-muted hover:border-love-300'
                      }`}
                    >
                      <span className="text-2xl">{n.emoji}</span>
                      <p className="text-xs mt-1">{n.label}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Nota */}
              <div className="space-y-2">
                <Label>Nota (opcional)</Label>
                <Textarea
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="¿Algo que quieras compartir?"
                  rows={2}
                />
              </div>

              <Button
                onClick={saveMood}
                variant="love"
                className="w-full"
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Guardando...
                  </>
                ) : myMood ? (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Actualizar
                  </>
                ) : (
                  'Guardar mood'
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historial" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Últimos días
              </CardTitle>
            </CardHeader>
            <CardContent>
              {moodHistory.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Aún no hay registros de mood
                </p>
              ) : (
                <div className="space-y-2">
                  {/* Agrupar por fecha */}
                  {Array.from(new Set(moodHistory.map((m) => m.fecha))).map((fecha) => {
                    const dayMoods = moodHistory.filter((m) => m.fecha === fecha)
                    const myDayMood = dayMoods.find((m) => m.user_id === user?.id)
                    const partnerDayMood = dayMoods.find((m) => m.user_id === partner?.id)

                    return (
                      <div
                        key={fecha}
                        className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                      >
                        <span className="text-sm font-medium">
                          {formatDateShort(fecha)}
                        </span>
                        <div className="flex gap-4">
                          <div className="text-center">
                            <span className="text-xl">
                              {myDayMood ? getMoodEmoji(myDayMood.mood) : '❓'}
                            </span>
                            <p className="text-xs text-muted-foreground">Tú</p>
                          </div>
                          <div className="text-center">
                            <span className="text-xl">
                              {partnerDayMood ? getMoodEmoji(partnerDayMood.mood) : '❓'}
                            </span>
                            <p className="text-xs text-muted-foreground">
                              {partner?.nombre?.split(' ')[0] || 'Pareja'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Últimos 7 días
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stats7 ? (
                <div className="grid grid-cols-2 gap-4">
                  <StatItem
                    label="Mood promedio"
                    value={stats7.mood_promedio !== null ? getMoodEmoji(Math.round(stats7.mood_promedio)) : '—'}
                    subvalue={stats7.mood_promedio?.toFixed(1)}
                  />
                  <StatItem
                    label="Energía promedio"
                    value={stats7.energia_promedio !== null ? getEnergiaEmoji(Math.round(stats7.energia_promedio)) : '—'}
                    subvalue={stats7.energia_promedio?.toFixed(1)}
                  />
                  <StatItem
                    label="Más necesitado"
                    value={stats7.necesidad_mas_comun ? getNecesidadEmoji(stats7.necesidad_mas_comun) : '—'}
                    subvalue={stats7.necesidad_mas_comun || 'N/A'}
                  />
                  <StatItem
                    label="Días registrados"
                    value={String(stats7.dias_registrados)}
                    subvalue="de 7"
                  />
                </div>
              ) : (
                <p className="text-center text-muted-foreground">Sin datos</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Últimos 30 días
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stats30 ? (
                <div className="grid grid-cols-2 gap-4">
                  <StatItem
                    label="Mood promedio"
                    value={stats30.mood_promedio !== null ? getMoodEmoji(Math.round(stats30.mood_promedio)) : '—'}
                    subvalue={stats30.mood_promedio?.toFixed(1)}
                  />
                  <StatItem
                    label="Energía promedio"
                    value={stats30.energia_promedio !== null ? getEnergiaEmoji(Math.round(stats30.energia_promedio)) : '—'}
                    subvalue={stats30.energia_promedio?.toFixed(1)}
                  />
                  <StatItem
                    label="Más necesitado"
                    value={stats30.necesidad_mas_comun ? getNecesidadEmoji(stats30.necesidad_mas_comun) : '—'}
                    subvalue={stats30.necesidad_mas_comun || 'N/A'}
                  />
                  <StatItem
                    label="Días registrados"
                    value={String(stats30.dias_registrados)}
                    subvalue="de 30"
                  />
                </div>
              ) : (
                <p className="text-center text-muted-foreground">Sin datos</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function StatItem({
  label,
  value,
  subvalue,
}: {
  label: string
  value: string
  subvalue?: string | null
}) {
  return (
    <div className="text-center p-3 bg-muted/50 rounded-lg">
      <p className="text-2xl">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
      {subvalue && (
        <p className="text-xs text-muted-foreground">{subvalue}</p>
      )}
    </div>
  )
}
