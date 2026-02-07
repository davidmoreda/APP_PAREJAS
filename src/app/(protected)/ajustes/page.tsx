"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { useToast } from '@/hooks/use-toast'
import {
  User,
  Heart,
  Gift,
  LogOut,
  Loader2,
  Copy,
  Check,
} from 'lucide-react'

export default function AjustesPage() {
  const { user, partner, couple, setUser, setCouple } = useAppStore()
  const [nombre, setNombre] = useState(user?.nombre || '')
  const [isSaving, setIsSaving] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  // Modo regalo
  const [giftModeEnabled, setGiftModeEnabled] = useState(couple?.gift_mode_enabled || false)
  const [giftPasscode, setGiftPasscode] = useState(couple?.gift_mode_passcode || '')
  const [showPasscode, setShowPasscode] = useState(false)

  const router = useRouter()
  const { toast } = useToast()
  const supabase = createClient()

  const isCreator = couple?.gift_mode_creator_id === user?.id

  const updateProfile = async () => {
    if (!user) return

    setIsSaving(true)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ nombre })
        .eq('id', user.id)

      if (error) throw error

      setUser({ ...user, nombre })
      toast({
        title: 'Perfil actualizado',
        description: 'Tu nombre ha sido actualizado',
      })
    } catch (error) {
      console.error(error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo actualizar el perfil',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const updateGiftMode = async () => {
    if (!couple || !isCreator) return

    setIsSaving(true)
    try {
      const { error } = await supabase
        .from('couples')
        .update({
          gift_mode_enabled: giftModeEnabled,
          gift_mode_passcode: giftModeEnabled ? giftPasscode : null,
        })
        .eq('id', couple.id)

      if (error) throw error

      setCouple({
        ...couple,
        gift_mode_enabled: giftModeEnabled,
        gift_mode_passcode: giftModeEnabled ? giftPasscode : null,
      })

      toast({
        title: 'Modo regalo actualizado',
        description: giftModeEnabled
          ? 'El modo regalo está activado'
          : 'El modo regalo está desactivado',
      })
    } catch (error) {
      console.error(error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo actualizar el modo regalo',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogout = async () => {
    setIsLoggingOut(true)
    await supabase.auth.signOut()
    router.push('/login')
  }

  const copyCode = () => {
    if (user?.couple_code) {
      navigator.clipboard.writeText(user.couple_code)
      toast({
        title: 'Código copiado',
        description: 'Comparte este código con tu pareja',
      })
    }
  }

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Ajustes</h1>

      {/* Perfil */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Mi perfil
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input
              id="email"
              value={user?.email || ''}
              disabled
              className="bg-muted"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nombre">Nombre</Label>
            <Input
              id="nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Tu nombre"
            />
          </div>
          <Button onClick={updateProfile} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Guardando...
              </>
            ) : (
              'Guardar cambios'
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Pareja */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-love-500" />
            Pareja
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {couple ? (
            <>
              <div className="flex items-center justify-between p-3 bg-love-50 rounded-lg">
                <div>
                  <p className="font-medium">{partner?.nombre || 'Tu pareja'}</p>
                  <p className="text-sm text-muted-foreground">{partner?.email}</p>
                </div>
                <Check className="h-5 w-5 text-green-500" />
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Aún no tienes pareja. Comparte tu código:
              </p>
              <div className="flex gap-2">
                <Input
                  value={user?.couple_code || ''}
                  readOnly
                  className="font-mono text-center tracking-wider"
                />
                <Button variant="outline" onClick={copyCode}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modo Regalo - Solo para creador */}
      {couple && isCreator && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-purple-500" />
              Modo regalo
            </CardTitle>
            <CardDescription>
              Activa el modo regalo para sorprender a tu pareja con un passcode
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="giftMode"
                checked={giftModeEnabled}
                onChange={(e) => setGiftModeEnabled(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="giftMode">Activar modo regalo</Label>
            </div>

            {giftModeEnabled && (
              <div className="space-y-2">
                <Label htmlFor="passcode">Passcode (4-6 dígitos)</Label>
                <div className="flex gap-2">
                  <Input
                    id="passcode"
                    type={showPasscode ? 'text' : 'password'}
                    value={giftPasscode}
                    onChange={(e) => setGiftPasscode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="1234"
                    maxLength={6}
                    className="font-mono text-center tracking-wider"
                  />
                  <Button
                    variant="outline"
                    onClick={() => setShowPasscode(!showPasscode)}
                  >
                    {showPasscode ? '🙈' : '👁️'}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Tu pareja necesitará este código para entrar
                </p>
              </div>
            )}

            <Button onClick={updateGiftMode} disabled={isSaving || (giftModeEnabled && giftPasscode.length < 4)}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Guardando...
                </>
              ) : (
                'Guardar modo regalo'
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Cerrar sesión */}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" className="w-full text-destructive">
            <LogOut className="h-4 w-4 mr-2" />
            Cerrar sesión
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cerrar sesión?</AlertDialogTitle>
            <AlertDialogDescription>
              Tendrás que volver a iniciar sesión para acceder a la app.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleLogout} disabled={isLoggingOut}>
              {isLoggingOut ? 'Saliendo...' : 'Cerrar sesión'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <p className="text-center text-xs text-muted-foreground pt-4">
        Amor App v1.0.0
      </p>
    </div>
  )
}
