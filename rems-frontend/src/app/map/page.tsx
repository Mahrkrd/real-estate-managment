'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { MapPinIcon, XMarkIcon } from '@heroicons/react/24/outline'
import PropertyCard from '@/components/property/PropertyCard'
import { properties } from '@/lib/data'
import { Property } from '@/lib/types'

export default function MapPage() {
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)

  return (
    <div className="pt-16 lg:pt-20 h-screen flex flex-col">
      {/* Header */}
      <div className="bg-navy-800 border-b border-navy-600 px-4 py-3">
        <h1 className="text-xl font-bold text-white">Property Map</h1>
        <p className="text-sm text-gray-400">{properties.length} properties available</p>
      </div>

      {/* Map Container */}
      <div className="flex-1 relative">
        {/* Map Placeholder - Would integrate with Mapbox/Google Maps */}
        <div className="absolute inset-0 bg-navy-900">
          {/* Simulated map background */}
          <div className="h-full w-full bg-[url('https://images.unsplash.com/photo-1524661135-423995f22d0b?w=1920')] bg-cover bg-center opacity-30" />
          
          {/* Property Markers */}
          <div className="absolute inset-0">
            {properties.map((property, index) => (
              <motion.button
                key={property.id}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => setSelectedProperty(property)}
                style={{
                  position: 'absolute',
                  left: `${20 + (index * 10) % 60}%`,
                  top: `${20 + (index * 15) % 50}%`,
                }}
                className={`group relative ${
                  selectedProperty?.id === property.id ? 'z-20' : 'z-10'
                }`}
              >
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-xl shadow-lg transition-colors ${
                    selectedProperty?.id === property.id
                      ? 'bg-accent-500 text-white'
                      : 'bg-white text-navy-800 hover:bg-accent-500 hover:text-white'
                  }`}
                >
                  <MapPinIcon className="w-4 h-4" />
                  <span className="text-sm font-semibold">
                    ${property.price >= 1000 
                      ? `${(property.price / 1000).toFixed(0)}K`
                      : property.price.toLocaleString()}
                  </span>
                </motion.div>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Property Popup */}
        {selectedProperty && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-30"
          >
            <div className="bg-navy-700 rounded-2xl border border-navy-600 overflow-hidden shadow-popup">
              {/* Close Button */}
              <button
                onClick={() => setSelectedProperty(null)}
                className="absolute top-3 right-3 z-10 p-2 bg-navy-800/80 rounded-xl hover:bg-navy-600 transition-colors"
              >
                <XMarkIcon className="w-5 h-5 text-white" />
              </button>

              <PropertyCard property={selectedProperty} />
            </div>
          </motion.div>
        )}

        {/* Map Controls */}
        <div className="absolute top-4 right-4 flex flex-col space-y-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-10 h-10 bg-navy-700 rounded-xl flex items-center justify-center text-white hover:bg-navy-600 transition-colors shadow-lg"
          >
            +
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-10 h-10 bg-navy-700 rounded-xl flex items-center justify-center text-white hover:bg-navy-600 transition-colors shadow-lg"
          >
            -
          </motion.button>
        </div>

        {/* Property List Toggle (Mobile) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 md:hidden">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-4 py-2 bg-accent-500 text-white rounded-xl font-medium shadow-lg"
          >
            View List ({properties.length})
          </motion.button>
        </div>
      </div>
    </div>
  )
}
