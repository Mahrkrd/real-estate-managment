'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import { useAuthStore } from '../../../../lib/auth'
import { useAdminStore, usePropertyStore, useLanguageStore } from '../../../../lib/data'
import {
  ArrowLeft,
  User,
  Map,
  Building,
  Heart,
  Archive,
  AlertCircle,
  MapPin,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Grid,
  List,
  Calendar,
  ZoomIn,
  ZoomOut,
  Navigation,
  Phone
} from 'lucide-react'

// Dynamically import map components to avoid SSR issues
const MapContainer = dynamic(
  () => import('react-leaflet').then(mod => mod.MapContainer),
  { ssr: false }
)
const TileLayer = dynamic(
  () => import('react-leaflet').then(mod => mod.TileLayer),
  { ssr: false }
)
const Marker = dynamic(
  () => import('react-leaflet').then(mod => mod.Marker),
  { ssr: false }
)
const Popup = dynamic(
  () => import('react-leaflet').then(mod => mod.Popup),
  { ssr: false }
)

export default function AdminProfilePage() {
  const router = useRouter()
  const params = useParams()
  const adminId = parseInt(params.adminId)
  
  const { user } = useAuthStore()
  const { getAdminById } = useAdminStore()
  const { getProperties, getArchivedProperties, getArchiveHistory, isFavorite, getFavoriteProperties } = usePropertyStore()
  const { t } = useLanguageStore()

  const [admin, setAdmin] = useState(null)
  const [activeTab, setActiveTab] = useState('listings')
  const [listings, setListings] = useState([])
  const [archived, setArchived] = useState([])
  const [favorites, setFavorites] = useState([])
  const [mapMarkers, setMapMarkers] = useState([])
  const [expandedArchive, setExpandedArchive] = useState(null)
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState('grid')
  const [isClient, setIsClient] = useState(false)
  const [selectedPropertyId, setSelectedPropertyId] = useState(null)
  const mapRef = useRef(null)
  const markersRef = useRef({})
  const popupRefs = useRef({})

  // Handler to zoom to a property on the internal map tab
  const handleZoomToProperty = (propertyId, property) => {
    if (!property) {
      console.warn(`Property ${propertyId} not found`)
      return
    }
    
    setSelectedPropertyId(propertyId)
    setActiveTab('map')
    
    // Delay to ensure tab switch and map render
    setTimeout(() => {
      try {
        if (mapRef.current) {
          // Zoom to property location with smooth animation (1.5 seconds)
          mapRef.current.flyTo([property.lat, property.lng], 17, {
            duration: 1.5,
            animate: true
          })
          
          // Attempt to open popup after flyTo animation completes + extra buffer
          // flyTo takes 1.5 seconds, add 500ms buffer for marker to be fully rendered
          if (markersRef.current[propertyId]) {
            setTimeout(() => {
              try {
                if (markersRef.current[propertyId] && typeof markersRef.current[propertyId].openPopup === 'function') {
                  markersRef.current[propertyId].openPopup()
                }
              } catch (e) {
                console.warn('Could not open popup:', e)
              }
            }, 2000)
          }
        }
      } catch (error) {
        console.warn('Error zooming to property:', error)
        // Fallback: try setView instead of flyTo
        if (mapRef.current && mapRef.current.setView) {
          mapRef.current.setView([property.lat, property.lng], 17)
        }
      }
    }, 300)
  }

  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    // Check if super admin
    if (!user) {
      router.push('/login')
      return
    }

    if (user.role !== 'super_admin') {
      router.push('/dashboard')
      return
    }

    const adminData = getAdminById(adminId)
    if (!adminData) {
      router.push('/super-admin/admins')
      return
    }

    setAdmin(adminData)

    // Get admin's properties
    const allProperties = getProperties(adminData)
    setListings(allProperties)

    // Get admin's archived properties
    const archivedProps = getArchivedProperties(adminData)
    setArchived(archivedProps)

    // Get admin's map markers (all properties with lat/lng)
    const markers = allProperties.map(p => ({
      id: p.id,
      title: p.title,
      lat: p.lat,
      lng: p.lng,
      city: p.city,
      price: p.price,
      type: p.type,
      status: p.status,
      area: p.area,
      beds: p.bedrooms,
      baths: p.bathrooms,
      ownerName: p.ownerName,
      ownerPhone: p.ownerPhone
    }))
    setMapMarkers(markers)

    // Get favorites (properties this admin has favorited)
    const favsList = getFavoriteProperties(adminData.id, allProperties)
    setFavorites(favsList)

    setLoading(false)
  }, [user, adminId, getAdminById, getProperties, getArchivedProperties, getFavoriteProperties, router])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!admin) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
        <AlertCircle size={48} className="mx-auto text-gray-400 mb-4" />
        <h3 className="text-xl font-semibold text-text mb-2">Admin Not Found</h3>
        <p className="text-gray-600">The admin profile could not be loaded.</p>
      </div>
    )
  }

  const PropertyCard = ({ property }) => {
    const images = property.images || [property.image]
    const currentImage = images[0]

    return (
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow group flex flex-col">
        <div className="relative h-48 bg-gray-200 overflow-hidden">
          <img
            src={currentImage}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform"
          />
          <div className="absolute top-4 left-4">
            <span className={`px-3 py-1 rounded-full text-xs font-medium text-white ${
              property.status === 'Sale' ? 'bg-green-500' : 'bg-blue-500'
            }`}>
              {property.status}
            </span>
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col">
          <h3 className="text-lg font-bold text-text mb-1">{property.title}</h3>
          
          {/* Owner Information */}
          <div className="mb-3 pb-3 border-b border-gray-200">
            <p className="text-xs text-gray-500 font-semibold mb-1">OWNER</p>
            <p className="text-sm font-semibold text-text">{property.ownerName}</p>
            <p className="text-sm text-gray-600 flex items-center space-x-1">
              <Phone size={12} />
              <span>{property.ownerPhone}</span>
            </p>
          </div>
          
          <div className="flex items-center space-x-2 text-sm text-gray-600 mb-3">
            <MapPin size={14} />
            <span>{property.city}</span>
          </div>

          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-1">
              <DollarSign size={16} className="text-primary" />
              <span className="text-lg font-bold text-primary">
                ${property.price.toLocaleString()}
              </span>
            </div>
            <span className="text-sm text-gray-600">{property.area}m²</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-sm mb-4">
            <div className="text-center p-2 bg-gray-50 rounded">
              <p className="text-xs text-gray-500">Type</p>
              <p className="font-semibold text-text">{property.type}</p>
            </div>
            <div className="text-center p-2 bg-gray-50 rounded">
              <p className="text-xs text-gray-500">Beds</p>
              <p className="font-semibold text-text">{property.bedrooms}</p>
            </div>
            <div className="text-center p-2 bg-gray-50 rounded">
              <p className="text-xs text-gray-500">Baths</p>
              <p className="font-semibold text-text">{property.bathrooms}</p>
            </div>
          </div>

          {/* View on Map Button */}
          <button
            onClick={() => handleZoomToProperty(property.id, property)}
            className="w-full mt-auto px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-600 transition-colors font-medium flex items-center justify-center space-x-2"
          >
            <Map size={16} />
            <span>View on Map</span>
          </button>
        </div>
      </div>
    )
  }

  const PropertyListItem = ({ property }) => {
    const images = property.images || [property.image]
    
    return (
      <div className="bg-white rounded-2xl shadow-lg p-4 hover:shadow-xl transition-shadow">
        <div className="flex gap-4">
          <img
            src={images[0]}
            alt={property.title}
            className="w-32 h-32 rounded-xl object-cover flex-shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-lg font-bold text-text">{property.title}</h3>
              <span className={`text-xs font-semibold px-2 py-1 rounded-full text-white flex-shrink-0 ml-2 ${
                property.status === 'Sale' ? 'bg-green-500' : 'bg-blue-500'
              }`}>
                {property.status}
              </span>
            </div>
            
            {/* Owner Information */}
            <div className="mb-2 pb-2 border-b border-gray-200">
              <p className="text-xs text-gray-500 font-semibold mb-1">OWNER</p>
              <p className="text-sm font-semibold text-text">{property.ownerName}</p>
              <p className="text-sm text-gray-600 flex items-center space-x-1">
                <Phone size={12} />
                <span>{property.ownerPhone}</span>
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
              <div className="flex items-center space-x-1 text-gray-600">
                <MapPin size={14} />
                <span>{property.city}</span>
              </div>
              <div className="flex items-center space-x-1 text-gray-600">
                <span className="text-xs font-semibold px-2 py-1 rounded-full bg-gray-100">
                  {property.type}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-1">
                <DollarSign size={16} className="text-primary" />
                <span className="font-bold text-primary text-lg">
                  ${property.price.toLocaleString()}
                </span>
              </div>
              <span className="text-sm text-gray-600">{property.area}m²</span>
            </div>

            {/* View on Map Button */}
            <button
              onClick={() => handleZoomToProperty(property.id, property)}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-600 transition-colors font-medium text-sm flex items-center space-x-2"
            >
              <Map size={14} />
              <span>View on Map</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb / View Mode Indicator */}
      <div className="flex items-center space-x-2 text-sm text-gray-600 px-2">
        <User size={14} className="text-orange-600" />
        <span className="font-medium text-orange-600">Single Admin View</span>
        <span className="text-gray-400">(Monitoring Mode)</span>
        <span className="text-gray-400 ml-auto">
          {admin?.name}
        </span>
      </div>

      {/* Header with Back Button */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <button
          onClick={() => router.push('/listings')}
          className="flex items-center space-x-2 text-primary hover:text-primary-600 mb-4"
        >
          <ArrowLeft size={18} />
          <span>Back to Global View (Listings)</span>
        </button>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-text mb-2">{admin.name}</h1>
            <p className="text-gray-600 mb-3">{admin.email}</p>
            {admin.office && (
              <p className="flex items-center space-x-2 text-gray-600 mb-3">
                <Building size={16} />
                <span>{admin.office}</span>
              </p>
            )}
            <p className="text-sm text-gray-500">
              Joined {new Date(admin.dateJoined).toLocaleDateString()}
            </p>
          </div>
          <span className={`px-4 py-2 rounded-full text-sm font-semibold ${
            admin.status === 'active'
              ? 'bg-green-100 text-green-700'
              : 'bg-gray-100 text-gray-600'
          }`}>
            {admin.status === 'active' ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-xl mx-auto mb-3">
            <Building size={24} className="text-blue-600" />
          </div>
          <p className="text-gray-600 text-sm mb-2">Active Listings</p>
          <p className="text-3xl font-bold text-blue-600">{listings.length}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-xl mx-auto mb-3">
            <Archive size={24} className="text-purple-600" />
          </div>
          <p className="text-gray-600 text-sm mb-2">Archived</p>
          <p className="text-3xl font-bold text-purple-600">{archived.length}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-xl mx-auto mb-3">
            <Heart size={24} className="text-red-600" />
          </div>
          <p className="text-gray-600 text-sm mb-2">Favorites</p>
          <p className="text-3xl font-bold text-red-600">{favorites.length}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
          <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-xl mx-auto mb-3">
            <Map size={24} className="text-green-600" />
          </div>
          <p className="text-gray-600 text-sm mb-2">Map Markers</p>
          <p className="text-3xl font-bold text-green-600">{mapMarkers.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-lg">
        {/* Tab Headers */}
        <div className="flex border-b overflow-x-auto">
          {[
            { id: 'listings', label: 'Listings', icon: Building },
            { id: 'favorites', label: 'Favorites', icon: Heart },
            { id: 'archived', label: 'Archived', icon: Archive },
            { id: 'map', label: 'Map Markers', icon: Map }
          ].map(tab => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-6 py-4 border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* Listings Tab */}
          {activeTab === 'listings' && (
            <div className="space-y-6">
              {listings.length === 0 ? (
                <div className="text-center py-12">
                  <Building size={48} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-600">No active listings</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm text-gray-600">
                      Showing {listings.length} active listing{listings.length !== 1 ? 's' : ''}
                    </p>
                    <div className="flex items-center bg-gray-100 rounded-xl p-1">
                      <button
                        onClick={() => setViewMode('grid')}
                        className={`p-2 rounded-lg transition-colors ${
                          viewMode === 'grid' ? 'bg-white shadow-sm text-primary' : 'text-gray-500'
                        }`}
                      >
                        <Grid size={16} />
                      </button>
                      <button
                        onClick={() => setViewMode('list')}
                        className={`p-2 rounded-lg transition-colors ${
                          viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-gray-500'
                        }`}
                      >
                        <List size={16} />
                      </button>
                    </div>
                  </div>

                  {viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {listings.map(property => (
                        <PropertyCard key={property.id} property={property} />
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {listings.map(property => (
                        <PropertyListItem key={property.id} property={property} />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Favorites Tab */}
          {activeTab === 'favorites' && (
            <div className="space-y-6">
              {favorites.length === 0 ? (
                <div className="text-center py-12">
                  <Heart size={48} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-600">No favorite listings</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-gray-600 mb-4">
                    {favorites.length} favorite listing{favorites.length !== 1 ? 's' : ''}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {favorites.map(property => (
                      <PropertyCard key={property.id} property={property} />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Archived Tab */}
          {activeTab === 'archived' && (
            <div className="space-y-6">
              {archived.length === 0 ? (
                <div className="text-center py-12">
                  <Archive size={48} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-600">No archived listings</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-gray-600 mb-4">
                    {archived.length} archived listing{archived.length !== 1 ? 's' : ''}
                  </p>
                  <div className="space-y-4">
                    {archived.map(item => {
                      const propData = item.propertyData
                      const isExpanded = expandedArchive === item.propertyId

                      return (
                        <div key={item.propertyId} className="border rounded-2xl overflow-hidden">
                          <button
                            onClick={() => setExpandedArchive(isExpanded ? null : item.propertyId)}
                            className="w-full p-4 bg-gray-50 hover:bg-gray-100 transition-colors flex items-center justify-between"
                          >
                            <div className="flex items-center space-x-3 text-left flex-1">
                              <img
                                src={propData.images?.[0] || propData.image}
                                alt={propData.title}
                                className="w-16 h-16 rounded-lg object-cover"
                              />
                              <div>
                                <h4 className="font-bold text-text">{propData.title}</h4>
                                <p className="text-sm text-gray-600">{propData.city}</p>
                              </div>
                            </div>
                            {isExpanded ? (
                              <ChevronUp size={20} className="text-primary" />
                            ) : (
                              <ChevronDown size={20} className="text-gray-400" />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="p-4 bg-white border-t space-y-4">
                              <div className="grid grid-cols-3 gap-4 pb-4 border-b">
                                <div>
                                  <p className="text-xs text-gray-500 mb-1">Type</p>
                                  <p className="font-semibold text-text">{propData.type}</p>
                                </div>
                                <div>
                                  <p className="text-xs text-gray-500 mb-1">Area</p>
                                  <p className="font-semibold text-text">{propData.area}m²</p>
                                </div>
                                <div>
                                  <p className="text-xs text-gray-500 mb-1">Original Price</p>
                                  <p className="font-semibold text-text">${propData.price.toLocaleString()}</p>
                                </div>
                              </div>

                              <div>
                                <h5 className="font-semibold text-text mb-3">Owner History ({item.ownerHistory.length})</h5>
                                <div className="space-y-2">
                                  {item.ownerHistory.map((owner, idx) => (
                                    <div key={idx} className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                                      <div className="flex justify-between items-start mb-2">
                                        <span className="font-semibold text-sm text-text">
                                          Owner {item.ownerHistory.length - idx}
                                        </span>
                                        <span className="text-xs text-gray-500">
                                          {new Date(owner.soldDate).toLocaleDateString()}
                                        </span>
                                      </div>
                                      <p className="text-sm text-gray-700 mb-1">{owner.ownerName}</p>
                                      <p className="text-sm text-gray-600 mb-2">{owner.ownerPhone}</p>
                                      <p className="text-sm font-bold text-green-600">
                                        ${owner.soldPrice.toLocaleString()}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Map Markers Tab */}
          {activeTab === 'map' && (
            <div className="space-y-6">
              {/* Back to Listings Button */}
              <button
                onClick={() => setActiveTab('listings')}
                className="flex items-center space-x-2 text-primary hover:text-primary-600 font-medium"
              >
                <ArrowLeft size={16} />
                <span>Back to Listings</span>
              </button>

              {mapMarkers.length === 0 ? (
                <div className="text-center py-12">
                  <Map size={48} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-gray-600">No map markers</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-gray-600 mb-4">
                    {mapMarkers.length} location{mapMarkers.length !== 1 ? 's' : ''} on map
                  </p>
                  
                  {/* Interactive Map */}
                  {isClient && (
                    <div
                      className="bg-gray-100 rounded-2xl overflow-hidden shadow-lg"
                      style={{ height: '500px' }}
                    >
                      <MapContainer
                        center={mapMarkers.length > 0 ? [mapMarkers[0].lat, mapMarkers[0].lng] : [36.8676, 43.0059]}
                        zoom={13}
                        className="h-full w-full"
                        zoomControl={true}
                        ref={mapRef}
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {mapMarkers.map(marker => {
                          let L
                          if (typeof window !== 'undefined') {
                            L = require('leaflet')
                          }
                          
                          const isSelected = selectedPropertyId === marker.id
                          
                          const markerIcon = L?.divIcon({
                            className: 'custom-marker',
                            html: `<div class="w-8 h-8 rounded-full border-3 border-white flex items-center justify-center cursor-pointer hover:scale-110 transition-all duration-300" style="background:#EF4444; box-shadow: ${
                              isSelected 
                                ? '0 0 0 8px rgba(59, 130, 246, 0.4), 0 4px 14px rgba(239, 68, 68, 0.8); transform: scale(1.3);'
                                : '0 4px 14px rgba(59, 130, 246, 0.4);'
                            }">
                                     <svg class="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
                                       <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                                     </svg>
                                   </div>`,
                            iconSize: [32, 32],
                            iconAnchor: [16, 32],
                            popupAnchor: [0, -32]
                          })
                          
                          return (
                            <Marker 
                              key={marker.id} 
                              position={[marker.lat, marker.lng]} 
                              icon={markerIcon}
                              eventHandlers={{
                                add: (event) => {
                                  markersRef.current[marker.id] = event.target
                                }
                              }}
                            >
                              <Popup className="custom-popup">
                                <div className="w-80 p-3">
                                  <h4 className="font-bold text-base text-text mb-2">{marker.title}</h4>
                                  
                                  {/* Owner Information */}
                                  <div className="mb-3 pb-3 border-b border-gray-200">
                                    <p className="text-xs text-gray-500 font-semibold mb-1">OWNER</p>
                                    <p className="text-sm font-semibold text-text">{marker.ownerName || 'N/A'}</p>
                                    <p className="text-sm text-gray-600 flex items-center space-x-1">
                                      <Phone size={12} />
                                      <span>{marker.ownerPhone || 'N/A'}</span>
                                    </p>
                                  </div>
                                  
                                  <div className="space-y-2 text-sm">
                                    <div className="flex items-center space-x-2">
                                      <span className="text-xs font-semibold px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                                        {marker.type}
                                      </span>
                                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                                        marker.status === 'Sale' 
                                          ? 'bg-green-100 text-green-700' 
                                          : 'bg-blue-100 text-blue-700'
                                      }`}>
                                        {marker.status || 'N/A'}
                                      </span>
                                    </div>
                                    <div className="flex items-center space-x-2 text-gray-600">
                                      <MapPin size={14} />
                                      <span>{marker.city}</span>
                                    </div>
                                    <div className="flex items-center space-x-2 text-gray-600">
                                      <DollarSign size={14} />
                                      <span className="font-semibold text-primary">
                                        ${marker.price.toLocaleString()}
                                      </span>
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      <p>Area: {marker.area}m²</p>
                                      <p>Bedrooms: {marker.beds}, Bathrooms: {marker.baths}</p>
                                    </div>
                                    <div className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded mt-2">
                                      Lat: {marker.lat.toFixed(4)}<br/>
                                      Lng: {marker.lng.toFixed(4)}
                                    </div>
                                  </div>
                                </div>
                              </Popup>
                            </Marker>
                          )
                        })}
                      </MapContainer>
                    </div>
                  )}
                  
                  {/* Marker List Below Map */}
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <h4 className="font-bold text-text mb-3">All Markers ({mapMarkers.length})</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto">
                      {mapMarkers.map(marker => (
                        <button
                          key={marker.id}
                          onClick={() => handleZoomToProperty(marker.id, listings.find(l => l.id === marker.id))}
                          className={`p-3 rounded-lg border-2 transition-all text-left hover:shadow-md ${
                            selectedPropertyId === marker.id
                              ? 'border-primary bg-blue-50'
                              : 'border-gray-200 bg-white hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <h5 className="font-semibold text-text text-sm truncate flex-1">{marker.title}</h5>
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 flex-shrink-0 ml-1">
                              {marker.type}
                            </span>
                          </div>
                          
                          {/* Owner Info */}
                          <div className="mb-2 pb-2 border-b border-gray-200">
                            <p className="text-xs font-semibold text-gray-500">Owner</p>
                            <p className="text-xs font-semibold text-text">{marker.ownerName}</p>
                            <p className="text-xs text-gray-600 flex items-center space-x-1">
                              <Phone size={10} />
                              <span>{marker.ownerPhone}</span>
                            </p>
                          </div>
                          
                          <div className="space-y-1 text-xs text-gray-600">
                            <div className="flex items-center space-x-1">
                              <MapPin size={12} />
                              <span>{marker.city}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <DollarSign size={12} />
                              <span className="font-semibold text-primary">
                                ${marker.price.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
