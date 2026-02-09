'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { FunnelIcon, Squares2X2Icon, ListBulletIcon } from '@heroicons/react/24/outline'
import PropertyCard from '@/components/property/PropertyCard'
import FilterPanel, { FilterState } from '@/components/property/FilterPanel'
import Button from '@/components/ui/Button'
import { filterProperties, properties } from '@/lib/data'

export default function PropertiesPage() {
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [filters, setFilters] = useState<FilterState>({
    type: 'All',
    status: 'All',
    city: 'All',
    minPrice: 0,
    maxPrice: 5000000,
    minArea: 0,
    maxArea: 1000,
  })

  const filteredProperties = filterProperties(filters)

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters)
  }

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
            All Properties
          </h1>
          <p className="text-gray-400">
            {filteredProperties.length} properties found
          </p>
        </motion.div>

        {/* Toolbar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center justify-between mb-6 p-4 bg-navy-700/50 rounded-2xl border border-navy-600"
        >
          {/* Filter Button */}
          <Button
            variant="secondary"
            onClick={() => setIsFilterOpen(true)}
            className="flex items-center space-x-2"
          >
            <FunnelIcon className="w-5 h-5" />
            <span>Filters</span>
          </Button>

          {/* View Toggle */}
          <div className="flex items-center space-x-2 bg-navy-600 rounded-xl p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-accent-500 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Squares2X2Icon className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-accent-500 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <ListBulletIcon className="w-5 h-5" />
            </button>
          </div>
        </motion.div>

        {/* Active Filters */}
        {(filters.type !== 'All' ||
          filters.status !== 'All' ||
          filters.city !== 'All') && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap gap-2 mb-6"
          >
            {filters.type !== 'All' && (
              <span className="px-3 py-1 bg-primary-700 text-white text-sm rounded-lg">
                Type: {filters.type}
              </span>
            )}
            {filters.status !== 'All' && (
              <span className="px-3 py-1 bg-primary-700 text-white text-sm rounded-lg">
                Status: {filters.status}
              </span>
            )}
            {filters.city !== 'All' && (
              <span className="px-3 py-1 bg-primary-700 text-white text-sm rounded-lg">
                City: {filters.city}
              </span>
            )}
          </motion.div>
        )}

        {/* Properties Grid/List */}
        {filteredProperties.length > 0 ? (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                : 'space-y-4'
            }
          >
            {filteredProperties.map((property, index) => (
              <PropertyCard key={property.id} property={property} index={index} />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="text-gray-400 text-lg">No properties found</div>
            <p className="text-gray-500 mt-2">
              Try adjusting your filters to see more results
            </p>
          </motion.div>
        )}
      </div>

      {/* Filter Panel */}
      <FilterPanel
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApplyFilters={handleApplyFilters}
        initialFilters={filters}
      />
    </div>
  )
}
