'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { HeartIcon, MapPinIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'
import { Property } from '@/lib/types'
import { useFavorites } from '@/lib/useFavorites'
import { useToast } from '@/components/ui/Toast'

interface PropertyCardProps {
  property: Property
  index?: number
}

export default function PropertyCard({ property, index = 0 }: PropertyCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites()
  const { showToast } = useToast()
  const [imageError, setImageError] = useState(false)

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const wasAdded = toggleFavorite(property.id)
    showToast(
      wasAdded ? 'Added to favorites' : 'Removed from favorites',
      'success'
    )
  }

  const favorite = isFavorite(property.id)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      whileHover={{ y: -8, scale: 1.02 }}
      className="group"
    >
      <Link href={`/properties/${property.id}`}>
        <div className="bg-navy-600 rounded-2xl overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 border border-navy-500/50">
          {/* Image Container */}
          <div className="relative h-48 sm:h-56 overflow-hidden">
            <Image
              src={imageError ? '/placeholder.jpg' : property.images[0]}
              alt={property.title}
              fill
              className="object-cover group-hover:scale-110 transition-transform duration-500"
              onError={() => setImageError(true)}
            />
            
            {/* Status Badge */}
            <div className="absolute top-3 left-3">
              <span
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  property.status === 'sale'
                    ? 'bg-danger text-white'
                    : 'bg-success text-white'
                }`}
              >
                For {property.status === 'sale' ? 'Sale' : 'Rent'}
              </span>
            </div>

            {/* Favorite Button */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleFavoriteClick}
              className="absolute top-3 right-3 p-2 bg-navy-800/80 backdrop-blur-sm rounded-xl hover:bg-navy-700 transition-colors"
            >
              {favorite ? (
                <HeartSolidIcon className="w-5 h-5 text-red-500" />
              ) : (
                <HeartIcon className="w-5 h-5 text-white" />
              )}
            </motion.button>

            {/* Price Overlay */}
            <div className="absolute bottom-3 left-3">
              <div className="bg-navy-800/90 backdrop-blur-sm px-3 py-1.5 rounded-lg">
                <span className="text-accent-400 font-bold text-lg">
                  ${property.price.toLocaleString()}
                </span>
                {property.status === 'rent' && (
                  <span className="text-gray-400 text-sm">/month</span>
                )}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-4">
            <h3 className="text-white font-semibold text-lg mb-2 line-clamp-1 group-hover:text-accent-400 transition-colors">
              {property.title}
            </h3>

            <div className="flex items-center text-gray-400 text-sm mb-3">
              <MapPinIcon className="w-4 h-4 mr-1" />
              <span className="line-clamp-1">{property.city}</span>
            </div>

            {/* Property Details */}
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center space-x-4 text-gray-400">
                <span>{property.bedrooms} Beds</span>
                <span>{property.bathrooms} Baths</span>
                <span>{property.area} m²</span>
              </div>
            </div>

            {/* Type Badge */}
            <div className="mt-3 pt-3 border-t border-navy-500">
              <span className="text-xs font-medium text-primary-400 bg-primary-900/50 px-2 py-1 rounded-lg">
                {property.type}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
