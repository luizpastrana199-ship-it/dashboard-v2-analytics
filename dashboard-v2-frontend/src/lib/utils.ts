import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Brazilian Portuguese formatters
export const formatters = {
  // Currency formatter for BRL
  currency: (value: number): string => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  },

  // Number formatter with Brazilian standards
  number: (value: number, decimals = 0): string => {
    return new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value)
  },

  // Percentage formatter
  percent: (value: number, decimals = 1): string => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'percent',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value / 100)
  },

  // Compact number formatter (1K, 1M, etc.)
  compact: (value: number): string => {
    return new Intl.NumberFormat('pt-BR', {
      notation: 'compact',
      compactDisplay: 'short',
    }).format(value)
  },

  // Date formatter
  date: (date: Date | string): string => {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(dateObj)
  },

  // DateTime formatter
  dateTime: (date: Date | string): string => {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dateObj)
  },

  // Relative time formatter
  relativeTime: (date: Date | string): string => {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })
    const diff = dateObj.getTime() - new Date().getTime()
    const days = Math.round(diff / (1000 * 60 * 60 * 24))

    if (Math.abs(days) < 1) {
      const hours = Math.round(diff / (1000 * 60 * 60))
      if (Math.abs(hours) < 1) {
        const minutes = Math.round(diff / (1000 * 60))
        return rtf.format(minutes, 'minute')
      }
      return rtf.format(hours, 'hour')
    }

    if (Math.abs(days) < 30) {
      return rtf.format(days, 'day')
    }

    const months = Math.round(days / 30)
    return rtf.format(months, 'month')
  }
}

// Utility for generating consistent IDs
export function generateId(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).substr(2, 9)}`
}

// Debounce function for search and input handling
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout
  return (...args: Parameters<T>) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

// Theme utilities
export const theme = {
  setDark: () => document.documentElement.classList.add('dark'),
  setLight: () => document.documentElement.classList.remove('dark'),
  toggle: () => document.documentElement.classList.toggle('dark'),
  isDark: () => document.documentElement.classList.contains('dark'),
}