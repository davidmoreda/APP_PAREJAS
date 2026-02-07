"use client"

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import type { Memory, Photo } from '@/lib/types'
import { formatDate } from '@/lib/utils'
import {
  Plus,
  Camera,
  MapPin,
  Calendar,
  Lock,
  Star,
  Heart,
  Loader2,
  X,
  Image as ImageIcon,
} from 'lucide-react'

export default function RecuerdosPage() {
  const { user } = useAppStore()
  const [memories, setMemories] = useState<(Memory & { photos: Photo[] })[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedMemory, setSelectedMemory] = useState<(Memory & { photos: Photo[] }) | null>(null)
  const supabase = createClient()

  const loadMemories = useCallback(async () => {
    if (!user?.couple_id) return

    const today = new Date().toISOString().split('T')[0]

    const { data } = await supabase
      .from('memories')
      .select(`
        *,
        photos (*)
      `)
      .eq('couple_id', user.couple_id)
      .or(`is_time_capsule.eq.false,open_date.lte.${today}`)
      .order('fecha_recuerdo', { ascending: false })

    if (data) {
      setMemories(data as (Memory & { photos: Photo[] })[])
    }
    setIsLoading(false)
  }, [user?.couple_id, supabase])

  useEffect(() => {
    loadMemories()
  }, [loadMemories])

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
        <h1 className="text-2xl font-bold">Recuerdos</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="love" size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Nuevo
            </Button>
          </DialogTrigger>
          <CreateMemoryDialog
            onClose={() => setIsDialogOpen(false)}
            onCreated={loadMemories}
          />
        </Dialog>
      </div>

      {memories.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Camera className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Aún no tenéis recuerdos guardados
            </p>
            <Button
              variant="love"
              className="mt-4"
              onClick={() => setIsDialogOpen(true)}
            >
              Crear primer recuerdo
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {memories.map((memory) => (
            <MemoryCard
              key={memory.id}
              memory={memory}
              onClick={() => setSelectedMemory(memory)}
            />
          ))}
        </div>
      )}

      {selectedMemory && (
        <MemoryDetailDialog
          memory={selectedMemory}
          onClose={() => setSelectedMemory(null)}
          onUpdate={loadMemories}
        />
      )}
    </div>
  )
}

function MemoryCard({
  memory,
  onClick,
}: {
  memory: Memory & { photos: Photo[] }
  onClick: () => void
}) {
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const loadThumbnail = async () => {
      if (memory.photos.length > 0) {
        const { data } = await supabase.storage
          .from('couple-photos')
          .createSignedUrl(memory.photos[0].storage_path, 3600)
        if (data) setThumbnailUrl(data.signedUrl)
      }
    }
    loadThumbnail()
  }, [memory.photos, supabase])

  return (
    <Card className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow" onClick={onClick}>
      <div className="flex">
        <div className="w-24 h-24 bg-muted flex-shrink-0">
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={memory.titulo}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageIcon className="h-8 w-8 text-muted-foreground" />
            </div>
          )}
        </div>
        <CardContent className="p-3 flex-1">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-medium line-clamp-1">{memory.titulo}</h3>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                <Calendar className="h-3 w-3" />
                {formatDate(memory.fecha_recuerdo)}
              </div>
              {memory.ubicacion && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                  <MapPin className="h-3 w-3" />
                  <span className="line-clamp-1">{memory.ubicacion}</span>
                </div>
              )}
            </div>
            {memory.is_time_capsule && (
              <Lock className="h-4 w-4 text-love-500" />
            )}
          </div>
          {memory.photos.length > 0 && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
              <Camera className="h-3 w-3" />
              {memory.photos.length} foto{memory.photos.length !== 1 ? 's' : ''}
            </div>
          )}
        </CardContent>
      </div>
    </Card>
  )
}

function CreateMemoryDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: () => void
}) {
  const { user } = useAppStore()
  const [titulo, setTitulo] = useState('')
  const [nota, setNota] = useState('')
  const [fechaRecuerdo, setFechaRecuerdo] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [ubicacion, setUbicacion] = useState('')
  const [isTimeCapsule, setIsTimeCapsule] = useState(false)
  const [openDate, setOpenDate] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()
  const supabase = createClient()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files)
      setFiles((prev) => [...prev, ...newFiles].slice(0, 10)) // Max 10 fotos
    }
  }

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.couple_id) return

    setIsSubmitting(true)
    try {
      // Crear el recuerdo
      const { data: memory, error: memoryError } = await supabase
        .from('memories')
        .insert({
          couple_id: user.couple_id,
          created_by: user.id,
          titulo,
          nota: nota || null,
          fecha_recuerdo: fechaRecuerdo,
          ubicacion: ubicacion || null,
          is_time_capsule: isTimeCapsule,
          open_date: isTimeCapsule ? openDate : null,
        })
        .select()
        .single()

      if (memoryError) throw memoryError

      // Subir fotos
      for (const file of files) {
        const fileExt = file.name.split('.').pop()
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
        const storagePath = `${user.couple_id}/${memory.id}/${fileName}`

        const { error: uploadError } = await supabase.storage
          .from('couple-photos')
          .upload(storagePath, file)

        if (uploadError) {
          console.error('Error uploading:', uploadError)
          continue
        }

        // Registrar en la tabla photos
        await supabase.from('photos').insert({
          memory_id: memory.id,
          couple_id: user.couple_id,
          uploaded_by: user.id,
          storage_path: storagePath,
          filename: file.name,
          mime_type: file.type,
          size_bytes: file.size,
        })
      }

      toast({
        title: 'Recuerdo creado',
        description: 'Tu recuerdo ha sido guardado',
      })

      onCreated()
      onClose()
    } catch (error) {
      console.error(error)
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo crear el recuerdo',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Nuevo recuerdo</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="titulo">Título *</Label>
          <Input
            id="titulo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Nuestro primer viaje..."
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="nota">Nota</Label>
          <Textarea
            id="nota"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Describe este momento especial..."
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="fecha">Fecha del recuerdo *</Label>
          <Input
            id="fecha"
            type="date"
            value={fechaRecuerdo}
            onChange={(e) => setFechaRecuerdo(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ubicacion">Ubicación</Label>
          <Input
            id="ubicacion"
            value={ubicacion}
            onChange={(e) => setUbicacion(e.target.value)}
            placeholder="París, Francia"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="capsule"
            checked={isTimeCapsule}
            onChange={(e) => setIsTimeCapsule(e.target.checked)}
            className="rounded"
          />
          <Label htmlFor="capsule" className="flex items-center gap-1">
            <Lock className="h-4 w-4" />
            Cápsula del tiempo
          </Label>
        </div>

        {isTimeCapsule && (
          <div className="space-y-2">
            <Label htmlFor="openDate">Fecha para abrir</Label>
            <Input
              id="openDate"
              type="date"
              value={openDate}
              onChange={(e) => setOpenDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              required={isTimeCapsule}
            />
          </div>
        )}

        <div className="space-y-2">
          <Label>Fotos (máx. 10)</Label>
          <div className="flex flex-wrap gap-2">
            {files.map((file, index) => (
              <div
                key={index}
                className="relative w-16 h-16 bg-muted rounded overflow-hidden"
              >
                <img
                  src={URL.createObjectURL(file)}
                  alt={`Preview ${index}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="absolute top-0 right-0 p-1 bg-black/50 text-white rounded-bl"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {files.length < 10 && (
              <label className="w-16 h-16 border-2 border-dashed border-muted-foreground/50 rounded flex items-center justify-center cursor-pointer hover:border-love-500 transition-colors">
                <Plus className="h-6 w-6 text-muted-foreground" />
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="love" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Guardando...
              </>
            ) : (
              'Guardar'
            )}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

function MemoryDetailDialog({
  memory,
  onClose,
  onUpdate,
}: {
  memory: Memory & { photos: Photo[] }
  onClose: () => void
  onUpdate: () => void
}) {
  const { user } = useAppStore()
  const [photos, setPhotos] = useState<(Photo & { signed_url?: string })[]>([])
  const [selectedPhoto, setSelectedPhoto] = useState<number>(0)
  const [ratings, setRatings] = useState<Record<string, { rating: number; is_favorite: boolean }>>({})
  const supabase = createClient()

  useEffect(() => {
    const loadPhotos = async () => {
      const photosWithUrls = await Promise.all(
        memory.photos.map(async (photo) => {
          const { data } = await supabase.storage
            .from('couple-photos')
            .createSignedUrl(photo.storage_path, 3600)
          return { ...photo, signed_url: data?.signedUrl }
        })
      )
      setPhotos(photosWithUrls)

      // Cargar ratings
      const { data: ratingsData } = await supabase
        .from('photo_ratings')
        .select('*')
        .in('photo_id', memory.photos.map((p) => p.id))
        .eq('user_id', user?.id)

      if (ratingsData) {
        const ratingsMap: Record<string, { rating: number; is_favorite: boolean }> = {}
        ratingsData.forEach((r) => {
          ratingsMap[r.photo_id] = { rating: r.rating || 0, is_favorite: r.is_favorite }
        })
        setRatings(ratingsMap)
      }
    }

    loadPhotos()
  }, [memory.photos, supabase, user?.id])

  const ratePhoto = async (photoId: string, rating: number) => {
    const current = ratings[photoId] || { rating: 0, is_favorite: false }

    const { error } = await supabase
      .from('photo_ratings')
      .upsert({
        photo_id: photoId,
        user_id: user?.id,
        rating,
        is_favorite: current.is_favorite,
      })

    if (!error) {
      setRatings((prev) => ({
        ...prev,
        [photoId]: { ...current, rating },
      }))
    }
  }

  const toggleFavorite = async (photoId: string) => {
    const current = ratings[photoId] || { rating: 0, is_favorite: false }
    const newFavorite = !current.is_favorite

    const { error } = await supabase
      .from('photo_ratings')
      .upsert({
        photo_id: photoId,
        user_id: user?.id,
        rating: current.rating || null,
        is_favorite: newFavorite,
      })

    if (!error) {
      setRatings((prev) => ({
        ...prev,
        [photoId]: { ...current, is_favorite: newFavorite },
      }))
    }
  }

  const currentPhoto = photos[selectedPhoto]
  const currentRating = currentPhoto ? ratings[currentPhoto.id] : null

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <div className="relative">
          {photos.length > 0 && currentPhoto?.signed_url ? (
            <>
              <img
                src={currentPhoto.signed_url}
                alt={memory.titulo}
                className="w-full aspect-square object-contain bg-black"
              />
              {photos.length > 1 && (
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                  {photos.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedPhoto(index)}
                      className={`w-2 h-2 rounded-full ${
                        index === selectedPhoto ? 'bg-white' : 'bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="w-full aspect-video bg-muted flex items-center justify-center">
              <ImageIcon className="h-16 w-16 text-muted-foreground" />
            </div>
          )}
        </div>

        {currentPhoto && (
          <div className="p-4 border-b">
            <div className="flex justify-between items-center">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => ratePhoto(currentPhoto.id, star)}
                    className="p-1"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        (currentRating?.rating || 0) >= star
                          ? 'text-yellow-400 fill-yellow-400'
                          : 'text-muted-foreground'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <button onClick={() => toggleFavorite(currentPhoto.id)}>
                <Heart
                  className={`h-6 w-6 ${
                    currentRating?.is_favorite
                      ? 'text-love-500 fill-love-500'
                      : 'text-muted-foreground'
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        <div className="p-4 space-y-3">
          <h2 className="text-xl font-bold">{memory.titulo}</h2>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            {formatDate(memory.fecha_recuerdo)}
          </div>

          {memory.ubicacion && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {memory.ubicacion}
            </div>
          )}

          {memory.nota && (
            <p className="text-sm text-muted-foreground">{memory.nota}</p>
          )}

          {memory.is_time_capsule && memory.open_date && (
            <div className="flex items-center gap-2 text-sm text-love-500">
              <Lock className="h-4 w-4" />
              Abierto el {formatDate(memory.open_date)}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
