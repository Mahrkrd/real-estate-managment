'use client'

import { useState, useEffect } from 'react'

export function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>([])

  useEffect(() => {
    const stored = localStorage.getItem('rems-favorites')
    if (stored) {
      setFavorites(JSON.parse(stored))
    }
  }, [])

  const toggleFavorite = (propertyId: string): boolean => {
    let newFavorites: string[]
    let wasAdded: boolean

    if (favorites.includes(propertyId)) {
      newFavorites = favorites.filter((id) => id !== propertyId)
      wasAdded = false
    } else {
      newFavorites = [...favorites, propertyId]
      wasAdded = true
    }

    setFavorites(newFavorites)
    localStorage.setItem('rems-favorites', JSON.stringify(newFavorites))
    return wasAdded
  }

  const isFavorite = (propertyId: string): boolean => {
    return favorites.includes(propertyId)
  }

  const getFavorites = (): string[] => {
    return favorites
  }

  return {
    favorites,
    toggleFavorite,
    isFavorite,
    getFavorites,
  }
}
