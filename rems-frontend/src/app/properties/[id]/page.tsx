'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  MapPinIcon,
  HomeIcon,
  ArrowsPointingOutIcon,
  CalendarIcon,
  ArrowTrendingUpIcon,
  HeartIcon,
  ShareIcon,
  PhoneIcon,
  EnvelopeIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'
import PropertyCarousel from '@/components/property/PropertyCarousel'
import Button from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useFavorites } from '@/lib/useFavorites'
import { getPropertyById } from '@/lib/data'

type TabType = 'overview' | 'amenities' | 'location'

export default function PropertyDetailsPage() {
  const params = useParams()
  const property = getPropertyById(params.id as string)
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const { isFavorite, toggleFavorite } = useFavorites()
  const { showToast } = useToast()

  if (!property) {
    return (
      <div className="pt-20 lg:pt-24 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Property Not Found</h1>
          <p className="text-gray-400">The property you&apos;re looking for doesn&apos;t exist.</p>
        </div>
      </div>
    )
  }

  const favorite = isFavorite(property.id)

  const handleFavoriteClick = () => {
    const wasAdded = toggleFavorite(property.id)
    showToast(
      wasAdded ? 'Added to favorites' : 'Removed from favorites',
      'success'
    )
  }

  const tabs: { id: TabType; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'amenities', label: 'Amenities' },
    { id: 'location', label: 'Location' },
  ]

  const details = [
    { icon: HomeIcon, label: 'Type', value: property.type },
    { icon: ArrowsPointingOutIcon, label: 'Area', value: `${property.area} m²` },
    { icon: CalendarIcon, label: 'Year Built', value: property.yearBuilt || 'N/A' },
    { icon: ArrowTrendingUpIcon, label: 'Direction', value: property.direction || 'N/A' },
  ]

  return (
    <div className="pt-20 lg:pt-24 min-h-screen">
      <div className="container-custom py-8">
        {/* Image Carousel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <PropertyCarousel images={property.images} title={property.title} />
        </motion.div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Title & Price */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-navy-700 rounded-2xl p-6 border border-navy-600"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <span
                    className={`inline-block px-3 py-1 rounded-lg text-xs font-semibold mb-3 ${
                      property.status === 'sale'
                        ? 'bg-danger text-white'
                        : 'bg-success text-white'
                    }`}
                  >
                    For {property.status === 'sale' ? 'Sale' : 'Rent'}
                  </span>
                  <h1 className="text-2xl lg:text-3xl font-bold text-white">
                    {property.title}
                  </h1>
                  <div className="flex items-center text-gray-400 mt-2">
                    <MapPinIcon className="w-5 h-5 mr-2" />
                    <span>{property.address}, {property.city}</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={handleFavoriteClick}
                    className="p-3 bg-navy-600 rounded-xl hover:bg-navy-500 transition-colors"
                  >
                    {favorite ? (
                      <HeartSolidIcon className="w-6 h-6 text-red-500" />
                    ) : (
                      <HeartIcon className="w-6 h-6 text-white" />
                    )}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="p-3 bg-navy-600 rounded-xl hover:bg-navy-500 transition-colors"
                  >
                    <ShareIcon className="w-6 h-6 text-white" />
                  </motion.button>
                </div>
              </div>

              <div className="flex items-baseline">
                <span className="text-3xl lg:text-4xl font-bold text-accent-400">
                  ${property.price.toLocaleString()}
                </span>
                {property.status === 'rent' && (
                  <span className="text-gray-400 ml-2">/month</span>
                )}
              </div>

              {/* Quick Stats */}
              <div className="flex items-center space-x-6 mt-6 pt-6 border-t border-navy-600">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{property.bedrooms}</div>
                  <div className="text-sm text-gray-400">Bedrooms</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{property.bathrooms}</div>
                  <div className="text-sm text-gray-400">Bathrooms</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{property.area}</div>
                  <div className="text-sm text-gray-400">m²</div>
                </div>
                {property.floors && (
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">{property.floors}</div>
                    <div className="text-sm text-gray-400">Floors</div>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Tabs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-navy-700 rounded-2xl border border-navy-600 overflow-hidden"
            >
              {/* Tab Headers */}
              <div className="flex border-b border-navy-600">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 px-4 py-4 text-sm font-medium transition-colors relative ${
                      activeTab === tab.id
                        ? 'text-accent-400'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                    {activeTab === tab.id && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-400"
                      />
                    )}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div className="p-6">
                {activeTab === 'overview' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-6"
                  >
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-3">Description</h3>
                      <p className="text-gray-400 leading-relaxed">{property.description}</p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {details.map((detail) => (
                        <div
                          key={detail.label}
                          className="bg-navy-600 rounded-xl p-4 text-center"
                        >
                          <detail.icon className="w-6 h-6 text-accent-400 mx-auto mb-2" />
                          <div className="text-xs text-gray-400 mb-1">{detail.label}</div>
                          <div className="text-white font-medium">{detail.value}</div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'amenities' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <h3 className="text-lg font-semibold text-white mb-4">Property Amenities</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {property.amenities.map((amenity) => (
                        <div
                          key={amenity}
                          className="flex items-center space-x-2 text-gray-300"
                        >
                          <CheckCircleIcon className="w-5 h-5 text-success" />
                          <span>{amenity}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'location' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <h3 className="text-lg font-semibold text-white mb-4">Location</h3>
                    <div className="h-[300px] bg-navy-600 rounded-xl flex items-center justify-center">
                      <div className="text-center">
                        <MapPinIcon className="w-12 h-12 text-accent-400 mx-auto mb-2" />
                        <p className="text-gray-400">{property.address}</p>
                        <p className="text-gray-500">{property.city}</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </div>

          {/* Sidebar - Contact */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-navy-700 rounded-2xl p-6 border border-navy-600 sticky top-24"
            >
              <h3 className="text-lg font-semibold text-white mb-4">
                Interested in this property?
              </h3>
              <p className="text-gray-400 text-sm mb-6">
                Contact us to schedule a viewing or get more information about this property.
              </p>

              <div className="space-y-3">
                <Button fullWidth className="flex items-center justify-center space-x-2">
                  <PhoneIcon className="w-5 h-5" />
                  <span>Call Now</span>
                </Button>
                <Button
                  variant="secondary"
                  fullWidth
                  className="flex items-center justify-center space-x-2"
                >
                  <EnvelopeIcon className="w-5 h-5" />
                  <span>Send Message</span>
                </Button>
              </div>

              <div className="mt-6 pt-6 border-t border-navy-600">
                <div className="text-sm text-gray-400">
                  <p>Office Hours:</p>
                  <p className="text-white">Mon - Sat: 9:00 AM - 6:00 PM</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
