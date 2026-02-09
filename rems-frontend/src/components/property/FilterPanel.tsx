'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  XMarkIcon,
  FunnelIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline'
import Button from '@/components/ui/Button'

interface FilterPanelProps {
  isOpen: boolean
  onClose: () => void
  onApplyFilters: (filters: FilterState) => void
  initialFilters?: FilterState
}

export interface FilterState {
  type: string
  status: string
  city: string
  minPrice: number
  maxPrice: number
  minArea: number
  maxArea: number
}

const propertyTypes = ['All', 'House', 'Villa', 'Apartment', 'Building', 'Land']
const statusOptions = ['All', 'Sale', 'Rent']
const cities = ['All', 'Erbil', 'Sulaymaniyah', 'Duhok', 'Kirkuk', 'Baghdad']

export default function FilterPanel({
  isOpen,
  onClose,
  onApplyFilters,
  initialFilters,
}: FilterPanelProps) {
  const [filters, setFilters] = useState<FilterState>(
    initialFilters || {
      type: 'All',
      status: 'All',
      city: 'All',
      minPrice: 0,
      maxPrice: 5000000,
      minArea: 0,
      maxArea: 1000,
    }
  )

  const handleApply = () => {
    onApplyFilters(filters)
    onClose()
  }

  const handleReset = () => {
    const resetFilters: FilterState = {
      type: 'All',
      status: 'All',
      city: 'All',
      minPrice: 0,
      maxPrice: 5000000,
      minArea: 0,
      maxArea: 1000,
    }
    setFilters(resetFilters)
    onApplyFilters(resetFilters)
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />

          {/* Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-96 bg-navy-800 z-50 overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 bg-navy-800 border-b border-navy-600 p-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FunnelIcon className="w-5 h-5 text-accent-400" />
                <h2 className="text-lg font-semibold text-white">Filters</h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-navy-700 rounded-xl transition-colors"
              >
                <XMarkIcon className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-6">
              {/* Property Type */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Property Type
                </label>
                <div className="relative">
                  <select
                    value={filters.type}
                    onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                    className="w-full bg-navy-700 border border-navy-500 rounded-xl px-4 py-3 text-white appearance-none focus:outline-none focus:ring-2 focus:ring-accent-400"
                  >
                    {propertyTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </motion.div>

              {/* Status */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Status
                </label>
                <div className="flex space-x-2">
                  {statusOptions.map((status) => (
                    <button
                      key={status}
                      onClick={() => setFilters({ ...filters, status })}
                      className={`flex-1 py-2 px-4 rounded-xl text-sm font-medium transition-all ${
                        filters.status === status
                          ? 'bg-accent-500 text-white'
                          : 'bg-navy-700 text-gray-300 hover:bg-navy-600'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </motion.div>

              {/* City */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  City
                </label>
                <div className="relative">
                  <select
                    value={filters.city}
                    onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                    className="w-full bg-navy-700 border border-navy-500 rounded-xl px-4 py-3 text-white appearance-none focus:outline-none focus:ring-2 focus:ring-accent-400"
                  >
                    {cities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </motion.div>

              {/* Price Range */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Price Range
                </label>
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <input
                      type="number"
                      value={filters.minPrice}
                      onChange={(e) =>
                        setFilters({ ...filters, minPrice: Number(e.target.value) })
                      }
                      placeholder="Min"
                      className="flex-1 bg-navy-700 border border-navy-500 rounded-xl px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-accent-400"
                    />
                    <span className="text-gray-400">-</span>
                    <input
                      type="number"
                      value={filters.maxPrice}
                      onChange={(e) =>
                        setFilters({ ...filters, maxPrice: Number(e.target.value) })
                      }
                      placeholder="Max"
                      className="flex-1 bg-navy-700 border border-navy-500 rounded-xl px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-accent-400"
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5000000"
                    step="50000"
                    value={filters.maxPrice}
                    onChange={(e) =>
                      setFilters({ ...filters, maxPrice: Number(e.target.value) })
                    }
                    className="w-full accent-accent-400"
                  />
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>$0</span>
                    <span>${filters.maxPrice.toLocaleString()}</span>
                  </div>
                </div>
              </motion.div>

              {/* Area Range */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Area (m²)
                </label>
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <input
                      type="number"
                      value={filters.minArea}
                      onChange={(e) =>
                        setFilters({ ...filters, minArea: Number(e.target.value) })
                      }
                      placeholder="Min"
                      className="flex-1 bg-navy-700 border border-navy-500 rounded-xl px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-accent-400"
                    />
                    <span className="text-gray-400">-</span>
                    <input
                      type="number"
                      value={filters.maxArea}
                      onChange={(e) =>
                        setFilters({ ...filters, maxArea: Number(e.target.value) })
                      }
                      placeholder="Max"
                      className="flex-1 bg-navy-700 border border-navy-500 rounded-xl px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-accent-400"
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1000"
                    step="10"
                    value={filters.maxArea}
                    onChange={(e) =>
                      setFilters({ ...filters, maxArea: Number(e.target.value) })
                    }
                    className="w-full accent-accent-400"
                  />
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>0 m²</span>
                    <span>{filters.maxArea} m²</span>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-navy-800 border-t border-navy-600 p-4 flex space-x-3">
              <Button variant="secondary" onClick={handleReset} fullWidth>
                Reset
              </Button>
              <Button variant="primary" onClick={handleApply} fullWidth>
                Apply Filters
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
