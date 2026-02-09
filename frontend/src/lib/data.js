import { create } from 'zustand'
import enTranslations from '../locales/en.json'
import arTranslations from '../locales/ar.json'
import soraniTranslations from '../locales/ku-sorani.json'
import badiniTranslations from '../locales/ku-badini.json'

// Translation strings loaded from JSON files
const translations = {
  en: enTranslations,
  ar: arTranslations,
  sorani: soraniTranslations,
  badini: badiniTranslations
}

// Language store
export const useLanguageStore = create((set, get) => {
  // Get initial language from localStorage or default to English
  const getInitialLanguage = () => {
    if (typeof window === 'undefined') return 'en'
    const stored = localStorage.getItem('selectedLanguage')
    return stored || 'en'
  }

  return {
    language: getInitialLanguage(),
    setLanguage: (lang) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('selectedLanguage', lang)
      }
      set({ language: lang })
    },
    t: (key) => {
      const state = get()
      const currentTranslations = translations[state.language] || translations.en
      
      // Support nested keys with dot notation (e.g., 'property.bedrooms')
      const keys = key.split('.')
      let value = currentTranslations
      
      for (const k of keys) {
        if (value && typeof value === 'object') {
          value = value[k]
        } else {
          return key // Return key if not found
        }
      }
      
      return value || key // Return value if found, otherwise return key
    },
    getTranslations: () => {
      const state = get()
      return translations[state.language] || translations.en
    }
  }
})

// City definitions
export const cities = [
  { name: 'Downtown Duhok', lat: 36.8676, lng: 43.0059 },
  { name: 'University District', lat: 36.8542, lng: 43.0189 },
  { name: 'Akre', lat: 36.7265, lng: 43.4394 },
  { name: 'Zakho', lat: 37.1024, lng: 42.7077 },
  { name: 'Amedi', lat: 36.8942, lng: 43.6854 }
]

// Mock property data with multiple images
const mockProperties = [
  {
    id: 1,
    title: 'Modern Villa in Duhok Center',
    type: 'Villa',
    status: 'Sale',
    price: 250000,
    area: 300,
    areaNumber: 'A-1',
    rooms: 5,
    bedrooms: 3,
    bathrooms: 2,
    floors: 2,
    yearBuilt: 2020,
    facing: 'North',
    city: 'Downtown Duhok',
    lat: 36.8676,
    lng: 43.0059,
    ownerName: 'Ahmad Hassan',
    ownerPhone: '+964 750 123 4567',
    images: [
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=400',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=400'
    ],
    addedBy: 2,
    dateAdded: '2024-01-15'
  },
  {
    id: 2,
    title: 'Family House Near University',
    type: 'House',
    status: 'Rent',
    price: 800,
    area: 200,
    areaNumber: 'B-5',
    rooms: 4,
    bedrooms: 2,
    bathrooms: 2,
    floors: 1,
    yearBuilt: 2018,
    facing: 'South',
    city: 'University District',
    lat: 36.8542,
    lng: 43.0189,
    ownerName: 'Sara Mohammed',
    ownerPhone: '+964 751 987 6543',
    images: [
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=400',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=400'
    ],
    addedBy: 2,
    dateAdded: '2024-01-20'
  },
  {
    id: 3,
    title: 'Prime Land in Downtown Duhok',
    type: 'Land',
    status: 'Sale',
    price: 150000,
    area: 500,
    areaNumber: 'A-2',
    rooms: 0,
    bedrooms: 0,
    bathrooms: 0,
    floors: 0,
    yearBuilt: null,
    facing: 'East',
    city: 'Downtown Duhok',
    lat: 36.8690,
    lng: 43.0045,
    ownerName: 'Mohammed Ali',
    ownerPhone: '+964 750 555 6666',
    images: [
      'https://images.unsplash.com/photo-1500382017468-7049ead1998e?w=400'
    ],
    addedBy: 2,
    dateAdded: '2024-01-25'
  },
  {
    id: 4,
    title: 'Agricultural Land in Akre',
    type: 'Land',
    status: 'Sale',
    price: 80000,
    area: 2000,
    rooms: 0,
    bedrooms: 0,
    bathrooms: 0,
    floors: 0,
    yearBuilt: null,
    facing: 'North',
    city: 'Akre',
    lat: 36.7265,
    lng: 43.4394,
    ownerName: 'Hassan Ibrahim',
    ownerPhone: '+964 751 222 3333',
    images: [
      'https://images.unsplash.com/photo-1625246333195-78d9c38ad576?w=400'
    ],
    addedBy: 2,
    dateAdded: '2024-02-01'
  },
  {
    id: 5,
    title: 'Residential Land in University District',
    type: 'Land',
    status: 'Sale',
    price: 120000,
    area: 400,
    rooms: 0,
    bedrooms: 0,
    bathrooms: 0,
    floors: 0,
    yearBuilt: null,
    facing: 'West',
    city: 'University District',
    lat: 36.8560,
    lng: 43.0170,
    ownerName: 'Fatima Omar',
    ownerPhone: '+964 750 999 8888',
    images: [
      'https://images.unsplash.com/photo-1500382017468-7049ead1998e?w=400'
    ],
    addedBy: 2,
    dateAdded: '2024-02-05'
  },
  {
    id: 6,
    title: 'Commercial Land in Zakho',
    type: 'Land',
    status: 'Sale',
    price: 200000,
    area: 1000,
    rooms: 0,
    bedrooms: 0,
    bathrooms: 0,
    floors: 0,
    yearBuilt: null,
    facing: 'South',
    city: 'Zakho',
    lat: 37.1024,
    lng: 42.7077,
    ownerName: 'Rashid Hassan',
    ownerPhone: '+964 751 777 6666',
    images: [
      'https://images.unsplash.com/photo-1625246333195-78d9c38ad576?w=400'
    ],
    addedBy: 2,
    dateAdded: '2024-02-10'
  },
  {
    id: 7,
    title: 'Hillside Land in Amedi',
    type: 'Land',
    status: 'Sale',
    price: 95000,
    area: 1500,
    rooms: 0,
    bedrooms: 0,
    bathrooms: 0,
    floors: 0,
    yearBuilt: null,
    facing: 'North',
    city: 'Amedi',
    lat: 36.8942,
    lng: 43.6854,
    ownerName: 'Ahmed Rashid',
    ownerPhone: '+964 750 444 5555',
    images: [
      'https://images.unsplash.com/photo-1625246333195-78d9c38ad576?w=400'
    ],
    addedBy: 2,
    dateAdded: '2024-02-15'
  },
  {
    id: 8,
    title: 'Land Near Market in Downtown Duhok',
    type: 'Land',
    status: 'Rent',
    price: 1500,
    area: 300,
    rooms: 0,
    bedrooms: 0,
    bathrooms: 0,
    floors: 0,
    yearBuilt: null,
    facing: 'East',
    city: 'Downtown Duhok',
    lat: 36.8705,
    lng: 43.0025,
    ownerName: 'Leila Ahmed',
    ownerPhone: '+964 751 333 4444',
    images: [
      'https://images.unsplash.com/photo-1500382017468-7049ead1998e?w=400'
    ],
    addedBy: 2,
    dateAdded: '2024-02-18'
  },
  {
    id: 9,
    title: 'Scenic Land in Akre',
    type: 'Land',
    status: 'Sale',
    price: 90000,
    area: 1800,
    rooms: 0,
    bedrooms: 0,
    bathrooms: 0,
    floors: 0,
    yearBuilt: null,
    facing: 'South',
    city: 'Akre',
    lat: 36.7280,
    lng: 43.4410,
    ownerName: 'Omar Karim',
    ownerPhone: '+964 750 555 6666',
    images: [
      'https://images.unsplash.com/photo-1625246333195-78d9c38ad576?w=400'
    ],
    addedBy: 2,
    dateAdded: '2024-02-20'
  }
]

// Helper functions for localStorage persistence
const getInitialArchivedProperties = () => {
  if (typeof window === 'undefined') return []
  const stored = localStorage.getItem('propertyStore_archivedProperties')
  try {
    return stored ? JSON.parse(stored) : []
  } catch (e) {
    console.error('Failed to load archived properties:', e)
    return []
  }
}

const getInitialFavorites = () => {
  if (typeof window === 'undefined') return {}
  const stored = localStorage.getItem('propertyStore_favorites')
  try {
    return stored ? JSON.parse(stored) : {}
  } catch (e) {
    console.error('Failed to load favorites:', e)
    return {}
  }
}

const saveToLocalStorage = (key, data) => {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (e) {
    console.error(`Failed to save to localStorage:`, e)
  }
}

export const usePropertyStore = create((set, get) => ({
      properties: mockProperties,
      selectedProperty: null,
      favorites: getInitialFavorites(), // Object mapping adminId -> array of favorited property IDs
      soldProperties: [], // Array of objects: {propertyId, lastPrice, soldDate}
      archivedProperties: getInitialArchivedProperties(), // Array of objects: {propertyId, propertyData, ownerHistory: [{ownerName, ownerPhone, soldPrice, soldDate}]}

      // Toggle favorite status for current user
      toggleFavorite: (propertyId, userId) => {
        set(state => {
          const adminId = userId || 'guest'
          const adminFavorites = state.favorites[adminId] || []
          const isFavorited = adminFavorites.includes(propertyId)
          const newFavorites = {
            ...state.favorites,
            [adminId]: isFavorited
              ? adminFavorites.filter(id => id !== propertyId)
              : [...adminFavorites, propertyId]
          }
          // Save to localStorage
          saveToLocalStorage('propertyStore_favorites', newFavorites)
          return { favorites: newFavorites }
        })
      },

      // Check if property is favorited by a specific user
      isFavorite: (propertyId, userId) => {
        const state = get()
        const adminId = userId || 'guest'
        const adminFavorites = state.favorites[adminId] || []
        return adminFavorites.includes(propertyId)
      },

      // Get favorite properties for a specific admin
      getFavoriteProperties: (userId, allProperties) => {
        const state = get()
        const adminId = userId || 'guest'
        const adminFavorites = state.favorites[adminId] || []
        return allProperties.filter(p => adminFavorites.includes(p.id))
      },

      // Mark property as sold with last price
      markAsSold: (propertyId, lastPrice) => {
        set(state => {
          const existingIndex = state.soldProperties.findIndex(item => item.propertyId === propertyId)
          if (existingIndex >= 0) {
            // Update existing sold record
            const updatedSold = [...state.soldProperties]
            updatedSold[existingIndex] = {
              propertyId,
              lastPrice: parseFloat(lastPrice),
              soldDate: new Date().toISOString().split('T')[0]
            }
            return { soldProperties: updatedSold }
          } else {
            // Add new sold record
            return {
              soldProperties: [...state.soldProperties, {
                propertyId,
                lastPrice: parseFloat(lastPrice),
                soldDate: new Date().toISOString().split('T')[0]
              }]
            }
          }
        })
      },

      // Unmark property as sold
      unmarkSold: (propertyId) => {
        set(state => ({
          soldProperties: state.soldProperties.filter(item => item.propertyId !== propertyId)
        }))
      },

      // Check if property is sold
      isSold: (propertyId) => {
        return get().soldProperties.some(item => item.propertyId === propertyId)
      },

      // Get sold data for property
      getSoldData: (propertyId) => {
        return get().soldProperties.find(item => item.propertyId === propertyId) || null
      },

      // Get properties based on user role
      getProperties: (user) => {
        const { properties } = get()
        if (!user) return []
        
        if (user.role === 'super_admin') {
          return properties
        } else {
          return properties.filter(property => property.addedBy === user.id)
        }
      },

      // Get land count by city
      getLandCountByCity: (user) => {
        const { properties } = get()
        const userProperties = user.role === 'super_admin' 
          ? properties 
          : properties.filter(p => p.addedBy === user.id)
        
        const landProperties = userProperties.filter(p => p.type === 'Land')
        const countByCity = {}
        
        landProperties.forEach(property => {
          const city = property.city || 'Unknown'
          countByCity[city] = (countByCity[city] || 0) + 1
        })
        
        return countByCity
      },

      // Get all land properties for a city
      getLandsByCity: (cityName, user) => {
        const { properties } = get()
        const userProperties = user.role === 'super_admin' 
          ? properties 
          : properties.filter(p => p.addedBy === user.id)
        
        return userProperties.filter(p => p.type === 'Land' && p.city === cityName)
      },

      // Get city data with land counts
      getCityLandStats: (user) => {
        const counts = get().getLandCountByCity(user)
        return cities.map(city => ({
          ...city,
          landCount: counts[city.name] || 0
        })).filter(city => city.landCount > 0)
      },

      // Get total property count by city (all types)
      getPropertyCountByCity: (user) => {
        const { properties } = get()
        const userProperties = user.role === 'super_admin' 
          ? properties 
          : properties.filter(p => p.addedBy === user.id)
        
        const countByCity = {}
        
        userProperties.forEach(property => {
          const city = property.city || 'Unknown'
          countByCity[city] = (countByCity[city] || 0) + 1
        })
        
        return countByCity
      },

      // Get property count by city and type
      getPropertyCountByCityAndType: (cityName, type, user) => {
        const { properties } = get()
        const userProperties = user.role === 'super_admin' 
          ? properties 
          : properties.filter(p => p.addedBy === user.id)
        
        return userProperties.filter(p => p.city === cityName && p.type === type).length
      },

      // Get city data with total property counts
      getCityPropertyStats: (user) => {
        const counts = get().getPropertyCountByCity(user)
        return cities.map(city => ({
          ...city,
          totalCount: counts[city.name] || 0
        })).filter(city => city.totalCount > 0)
      },

      // Get detailed city stats with breakdown by property type
      getCityDetailedStats: (user) => {
        const { properties } = get()
        const userProperties = user.role === 'super_admin' 
          ? properties 
          : properties.filter(p => p.addedBy === user.id)
        
        const statsMap = {}
        
        cities.forEach(city => {
          const cityProperties = userProperties.filter(p => p.city === city.name)
          if (cityProperties.length > 0) {
            statsMap[city.name] = {
              ...city,
              totalCount: cityProperties.length,
              houses: cityProperties.filter(p => p.type === 'House').length,
              villas: cityProperties.filter(p => p.type === 'Villa').length,
              lands: cityProperties.filter(p => p.type === 'Land').length,
              buildings: cityProperties.filter(p => p.type === 'Building').length
            }
          }
        })
        
        return Object.values(statsMap)
      },

      // Get all properties for a city (all types)
      getPropertiesByCity: (cityName, user) => {
        const { properties } = get()
        const userProperties = user.role === 'super_admin' 
          ? properties 
          : properties.filter(p => p.addedBy === user.id)
        
        return userProperties.filter(p => p.city === cityName)
      },

      // Get sold properties based on user role
      getSoldProperties: (user) => {
        const { properties, soldProperties } = get()
        if (!user) return []
        
        const userProperties = user.role === 'super_admin' 
          ? properties 
          : properties.filter(p => p.addedBy === user.id)
        
        return userProperties.filter(p => 
          soldProperties.some(sold => sold.propertyId === p.id)
        )
      },

      // Get count of sold properties for user
      getSoldCount: (user) => {
        if (!user) return 0
        return get().getSoldProperties(user).length
      },

      // Add new property
      addProperty: (propertyData, userId) => {
        const newProperty = {
          id: Date.now(),
          ...propertyData,
          addedBy: userId,
          dateAdded: new Date().toISOString().split('T')[0]
        }
        
        set(state => ({
          properties: [...state.properties, newProperty]
        }))
        
        return newProperty
      },

      // Update property
      updateProperty: (id, updates) => {
        set(state => ({
          properties: state.properties.map(property =>
            property.id === id ? { ...property, ...updates } : property
          )
        }))
      },

      // Delete property
      deleteProperty: (id) => {
        set(state => ({
          properties: state.properties.filter(property => property.id !== id)
        }))
      },

      // Set selected property
      setSelectedProperty: (property) => {
        set({ selectedProperty: property })
      },

      // Clear selected property
      clearSelectedProperty: () => {
        set({ selectedProperty: null })
      },

      // Get property by ID
      getPropertyById: (id) => {
        const { properties } = get()
        return properties.find(property => property.id === id)
      },

      // Archive a property with owner history
      archiveProperty: (propertyId, ownerName, ownerPhone, soldPrice) => {
        set(state => {
          const property = state.properties.find(p => p.id === propertyId)
          if (!property) return state

          const existingArchiveIndex = state.archivedProperties.findIndex(
            item => item.propertyId === propertyId
          )

          const newOwnerEntry = {
            ownerName,
            ownerPhone,
            soldPrice: parseFloat(soldPrice),
            soldDate: new Date().toISOString().split('T')[0]
          }

          if (existingArchiveIndex >= 0) {
            // Property already archived - add new owner to history
            const updatedArchived = [...state.archivedProperties]
            updatedArchived[existingArchiveIndex] = {
              ...updatedArchived[existingArchiveIndex],
              ownerHistory: [
                ...updatedArchived[existingArchiveIndex].ownerHistory,
                newOwnerEntry
              ]
            }
            return { archivedProperties: updatedArchived }
          } else {
            // First time archiving this property
            return {
              archivedProperties: [...state.archivedProperties, {
                propertyId,
                propertyData: { ...property },
                ownerHistory: [newOwnerEntry]
              }],
              // Remove from active listings if needed
              properties: state.properties.filter(p => p.id !== propertyId)
            }
          }
        })
      },

      // Restore archived property back to listings
      restoreProperty: (propertyId, newPrice, newOwnerName, newOwnerPhone) => {
        set(state => {
          const archivedItem = state.archivedProperties.find(
            item => item.propertyId === propertyId
          )

          if (!archivedItem) return state

          // Create restored property with updated info
          const restoredProperty = {
            ...archivedItem.propertyData,
            price: parseFloat(newPrice),
            ownerName: newOwnerName,
            ownerPhone: newOwnerPhone
          }

          return {
            properties: [...state.properties, restoredProperty],
            // Keep in archive for history tracking
            archivedProperties: state.archivedProperties
          }
        })
      },

      // Get archived properties for user
      getArchivedProperties: (user) => {
        const { archivedProperties } = get()
        if (!user) return []

        return archivedProperties.filter(item => 
          item.propertyData.addedBy === user.id || user.role === 'super_admin'
        )
      },

      // Get owner history for an archived property
      getArchiveHistory: (propertyId) => {
        const { archivedProperties } = get()
        const archived = archivedProperties.find(item => item.propertyId === propertyId)
        return archived ? archived.ownerHistory : []
      },

      // Get archived property details
      getArchivedPropertyData: (propertyId) => {
        const { archivedProperties } = get()
        const archived = archivedProperties.find(item => item.propertyId === propertyId)
        return archived ? archived.propertyData : null
      },

      // Count archived properties
      getArchivedCount: (user) => {
        if (!user) return 0
        return get().getArchivedProperties(user).length
      },
    })
)

// Admin management store - For Super Admin to manage admin accounts
export const useAdminStore = create((set, get) => ({
      admins: [
        {
          id: 1,
          name: 'Super Admin',
          email: 'super@realestate.com',
          role: 'super_admin',
          totalListings: 0,
          dateJoined: '2024-01-01',
          status: 'active'
        },
        {
          id: 2,
          name: 'Admin User',
          email: 'admin@realestate.com',
          role: 'admin',
          totalListings: 7,
          dateJoined: '2024-01-02',
          status: 'active'
        }
      ],

      // Get all admins with current listing counts
      getAdmins: () => {
        const { admins } = get()
        const { properties } = usePropertyStore.getState()
        
        return admins.map(admin => {
          // Count properties added by this admin
          const adminListings = properties.filter(p => p.addedBy === admin.id)
          
          return {
            ...admin,
            totalListings: adminListings.length,
            propertyCount: adminListings.length
          }
        })
      },

      // Get admin by ID
      getAdminById: (id) => {
        const { admins } = get()
        return admins.find(admin => admin.id === id)
      },

      // Add new admin (Super Admin only)
      addAdmin: (adminData) => {
        // In real app, this would be created on backend with secure password
        const newAdmin = {
          id: Date.now(),
          name: adminData.name,
          email: adminData.email,
          role: 'admin',
          totalListings: 0,
          dateJoined: new Date().toISOString().split('T')[0],
          status: 'active'
        }
        
        set(state => ({
          admins: [...state.admins, newAdmin]
        }))
        
        return newAdmin
      },

      // Update admin details (Super Admin only)
      updateAdmin: (id, updates) => {
        set(state => ({
          admins: state.admins.map(admin =>
            admin.id === id ? { ...admin, ...updates } : admin
          )
        }))
      },

      // Deactivate admin (Super Admin only)
      deactivateAdmin: (id) => {
        set(state => ({
          admins: state.admins.map(admin =>
            admin.id === id ? { ...admin, status: 'inactive' } : admin
          )
        }))
      },

      // Delete admin (Super Admin only)
      deleteAdmin: (id) => {
        set(state => ({
          admins: state.admins.filter(admin => admin.id !== id)
        }))
      },

      // Get active admins only
      getActiveAdmins: () => {
        return get().getAdmins().filter(admin => admin.status === 'active')
      }
    })
)