'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { MapPinIcon } from '@heroicons/react/24/outline'
import PropertyCard from '@/components/property/PropertyCard'
import Button from '@/components/ui/Button'
import { useFavorites } from '@/lib/useFavorites'
import { properties } from '@/lib/data'

export default function FavoritesPage() {
  const { favorites } = useFavorites()
  
  const favoriteProperties = properties.filter((p) => favorites.includes(p.id))

  return (
    <div className="pt-20 lg:pt-24 min-h-screen">
      <div className="container-custom py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
            My Favorites
          </h1>
          <p className="text-gray-400">
            {favoriteProperties.length} saved properties
          </p>
        </motion.div>

        {/* Favorites Grid */}
        {favoriteProperties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favoriteProperties.map((property, index) => (
              <PropertyCard key={property.id} property={property} index={index} />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="w-20 h-20 bg-navy-700 rounded-full flex items-center justify-center mx-auto mb-6">
              <MapPinIcon className="w-10 h-10 text-gray-500" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">
              No favorites yet
            </h2>
            <p className="text-gray-400 mb-6">
              Start exploring properties and save your favorites here
            </p>
            <Link href="/properties">
              <Button>Browse Properties</Button>
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  )
}
