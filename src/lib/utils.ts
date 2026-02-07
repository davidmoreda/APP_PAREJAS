import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

export function formatDateShort(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short'
  })
}

export function getMoodEmoji(mood: number): string {
  const emojis = ['😢', '😔', '😐', '🙂', '😊', '🥰']
  return emojis[mood] || '😐'
}

export function getEnergiaEmoji(energia: number): string {
  const emojis = ['😴', '🥱', '😌', '🙂', '⚡', '🔥']
  return emojis[energia] || '😌'
}

export function getNecesidadEmoji(necesidad: string): string {
  const map: Record<string, string> = {
    'abrazo': '🤗',
    'hablar': '💬',
    'espacio': '🧘',
    'plan': '📅',
    'sorpresa': '🎁',
    'chill': '🛋️'
  }
  return map[necesidad] || '❓'
}

export function getCategoriaEmoji(categoria: string): string {
  const map: Record<string, string> = {
    'romantica': '💕',
    'viaje': '✈️',
    'friki': '🎮',
    'casa': '🏠'
  }
  return map[categoria] || '📋'
}

export function getDificultadLabel(dificultad: string): string {
  const map: Record<string, string> = {
    'S': 'Fácil',
    'M': 'Media',
    'L': 'Difícil'
  }
  return map[dificultad] || dificultad
}

export function getModoLabel(modo: string): string {
  const map: Record<string, string> = {
    'solo_yo': 'Solo yo',
    'solo_pareja': 'Solo mi pareja',
    'coop': 'Cooperativa'
  }
  return map[modo] || modo
}
