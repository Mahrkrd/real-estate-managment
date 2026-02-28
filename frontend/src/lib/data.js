import { create } from 'zustand'
import { apiClient } from './api'
import enTranslations from '../locales/en.json'
import arTranslations from '../locales/ar.json'
import soraniTranslations from '../locales/ku-sorani.json'
import badiniTranslations from '../locales/ku-badini.json'
import trTranslations from '../locales/tr.json'

// Translation strings loaded from JSON files
const translations = {
  en: enTranslations,
  ar: arTranslations,
  sorani: soraniTranslations,
  badini: badiniTranslations,
  tr: trTranslations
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
    t: (key, replacements = {}) => {
      const state = get()
      return state.tForLang(state.language, key, replacements)
    },
    tForLang: (lang, key, replacements = {}) => {
      const currentTranslations = translations[lang] || translations.en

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

      if (typeof value === 'string') {
        Object.keys(replacements).forEach(k => {
          value = value.replace(`{${k}}`, replacements[k])
        })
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

// NOTE: All property data comes from the MySQL database via API.
// No mock/static data arrays are used anywhere in this store.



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
  properties: [],
  isLoading: false,
  error: null,
  selectedProperty: null,
  favorites: getInitialFavorites(),
  soldProperties: [],
  archivedProperties: getInitialArchivedProperties(),

  fetchProperties: async (params = {}) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.get('/listings', { params });
      const rawData = response.data || response;
      const normalizedData = Array.isArray(rawData) ? rawData.map(item => ({
        ...item,
        // Map snake_case (backend) → camelCase (frontend)
        addedBy: item.admin_id,
        ownerName: item.owner_name || '',
        ownerPhone: item.owner_phone || '',
        yearBuilt: item.year_built || null,
        areaNumber: item.area_number || '',
        fullAddress: item.full_address || '',
        listingStatus: item.listing_status || 'active',
        price: parseFloat(item.price) || 0,
        area: parseFloat(item.area) || 0,
        dateAdded: item.created_at ? item.created_at.split('T')[0] : null,
        image: item.images && item.images.length > 0 ? item.images[0] : null
      })) : [];
      set({ properties: normalizedData, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  addProperty: async (propertyData) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post('/listings', propertyData);
      const newProp = {
        ...response,
        addedBy: response.admin_id,
        ownerName: response.owner_name || '',
        ownerPhone: response.owner_phone || '',
        yearBuilt: response.year_built || null,
        areaNumber: response.area_number || '',
        fullAddress: response.full_address || '',
        listingStatus: response.listing_status || 'active',
        price: parseFloat(response.price) || 0,
        area: parseFloat(response.area) || 0,
        dateAdded: response.created_at ? response.created_at.split('T')[0] : null,
        image: response.images && response.images.length > 0 ? response.images[0] : null
      };
      set(state => ({
        properties: [newProp, ...state.properties],
        isLoading: false
      }));
      return newProp;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  updateProperty: async (id, updates) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.put(`/listings/${id}`, updates);
      const updatedProp = {
        ...response,
        addedBy: response.admin_id,
        ownerName: response.owner_name || '',
        ownerPhone: response.owner_phone || '',
        yearBuilt: response.year_built || null,
        areaNumber: response.area_number || '',
        fullAddress: response.full_address || '',
        listingStatus: response.listing_status || 'active',
        price: parseFloat(response.price) || 0,
        area: parseFloat(response.area) || 0,
        dateAdded: response.created_at ? response.created_at.split('T')[0] : null,
        image: response.images && response.images.length > 0 ? response.images[0] : null
      };
      set(state => ({
        properties: state.properties.map(p => p.id === id ? updatedProp : p),
        isLoading: false
      }));
      return updatedProp;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  deleteProperty: async (id) => {
    set({ isLoading: true });
    try {
      await apiClient.delete(`/listings/${id}`);
      set(state => ({
        properties: state.properties.filter(p => p.id !== id),
        isLoading: false
      }));
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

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

  // NOTE: addProperty, updateProperty, deleteProperty are defined above as async API functions.
  // Do NOT re-define them here as local-only functions â€” that would override the API versions.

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
    const numId = typeof id === 'string' ? parseInt(id, 10) : id
    return properties.find(property => property.id === numId || property.id === id)
  },

  // Archive a property with owner history
  // Supports infinite archive/restore cycles by appending ownerHistory,
  // updating a snapshot of propertyData, marking current archived state,
  // removing the property from active listings, and persisting archive.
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
        // Property already has an archive entry â€” append owner history,
        // update the archived snapshot, mark as currently archived,
        // and remove from active listings.
        const updatedArchived = [...state.archivedProperties]
        const existing = updatedArchived[existingArchiveIndex]

        updatedArchived[existingArchiveIndex] = {
          ...existing,
          propertyData: { ...property },
          ownerHistory: [...(existing.ownerHistory || []), newOwnerEntry],
          restored: false
        }

        const updatedProperties = state.properties.filter(p => p.id !== propertyId)

        // Persist archived properties
        try {
          saveToLocalStorage('propertyStore_archivedProperties', updatedArchived)
        } catch (e) {
          console.error('Failed to persist archived properties after archive', e)
        }

        return { archivedProperties: updatedArchived, properties: updatedProperties }
      } else {
        // First time archiving this property
        const newArchived = [...state.archivedProperties, {
          propertyId,
          propertyData: { ...property },
          ownerHistory: [newOwnerEntry],
          restored: false
        }]

        // Persist archived properties
        try {
          saveToLocalStorage('propertyStore_archivedProperties', newArchived)
        } catch (e) {
          console.error('Failed to persist archived properties after archive', e)
        }

        return {
          archivedProperties: newArchived,
          properties: state.properties.filter(p => p.id !== propertyId)
        }
      }
    })
  },

  // Restore archived property back to listings
  // Keeps ownerHistory intact and marks the archived record as restored.
  // Avoids creating duplicate properties on repeated restores.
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

      // Mark archived item as restored (preserve its ownerHistory for audit)
      const updatedArchived = state.archivedProperties.map(item =>
        item.propertyId === propertyId ? { ...item, restored: true } : item
      )

      // Remove any existing duplicate property (avoid duplicates on repeated restores)
      const existingIndex = state.properties.findIndex(p => p.id === restoredProperty.id)
      let updatedProperties = [...state.properties]
      if (existingIndex >= 0) {
        updatedProperties[existingIndex] = restoredProperty
      } else {
        updatedProperties = [...state.properties, restoredProperty]
      }

      // Persist archived properties to localStorage
      try {
        saveToLocalStorage('propertyStore_archivedProperties', updatedArchived)
      } catch (e) {
        console.error('Failed to persist archived properties after restore', e)
      }

      return {
        properties: updatedProperties,
        archivedProperties: updatedArchived
      }
    })
  },

  // Get archived properties for user (exclude restored items)
  getArchivedProperties: (user) => {
    const { archivedProperties } = get()
    if (!user) return []

    return archivedProperties.filter(item => (
      (item.propertyData.addedBy === user.id || user.role === 'super_admin') && !item.restored
    ))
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

// ========================================
// CONTRACT ARCHIVE STORE
// ========================================



export const useContractStore = create((set, get) => ({
  contracts: [],
  isLoading: false,
  error: null,

  fetchContracts: async (params = {}) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.get('/contracts', { params });
      const rawData = response.data || response;
      const normalizedData = Array.isArray(rawData) ? rawData.map(c => ({
        ...c,
        createdBy: c.admin_id,
        createdByName: c.admin ? c.admin.name : (c.created_by_name || 'Admin'),
        contractNumber: c.contract_number,
        sellerName: c.seller_name,
        sellerPhone: c.seller_phone,
        buyerName: c.buyer_name,
        buyerPhone: c.buyer_phone,
        salePrice: c.sale_price,
        contractDate: c.contract_date,
        type: c.contract_type || c.type,
        dateAdded: c.contract_date ? c.contract_date.split('T')[0] : null
      })) : [];
      set({ contracts: normalizedData, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  addContract: async (contractData) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post('/contracts', contractData);
      set(state => ({
        contracts: [response, ...state.contracts],
        isLoading: false
      }));
      return response;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  copyContractGroup: async (id, userId) => {
    const existing = get().getContractById(id);
    if (!existing) throw new Error('Contract not found');
    const { id: oldId, created_at, updated_at, admin, client, listing, land_contract, finance_contract, ...rest } = existing;
    // Map snake_case fields back for the post request
    const payload = {
      ...rest,
      admin_id: userId,
      contract_number: (rest.contractNumber || 'C') + '-copy-' + Math.floor(Math.random() * 1000)
    };
    return await get().addContract(payload);
  },

  updateContract: async (id, updates) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.put(`/contracts/${id}`, updates);
      set(state => ({
        contracts: state.contracts.map(c => c.id === id ? response : c),
        isLoading: false
      }));
      return response;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  deleteContract: async (id) => {
    set({ isLoading: true });
    try {
      await apiClient.delete(`/contracts/${id}`);
      set(state => ({
        contracts: state.contracts.filter(c => c.id !== id),
        isLoading: false
      }));
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  getContracts: (user, includeHidden = false) => {
    const { contracts } = get()
    if (!user) return []
    const baseContracts = includeHidden ? contracts : contracts.filter(c => c.status !== 'hidden')
    if (user.role === 'super_admin') return baseContracts
    return baseContracts.filter(c => String(c.createdBy) === String(user.id))
  },

  getContractById: (id) => {
    return get().contracts.find(c => String(c.id) === String(id))
  },

  getContractCount: (user) => {
    return get().getContracts(user).length
  },

  getTotalContractValue: (user) => {
    const contracts = get().getContracts(user)
    return contracts.reduce((total, contract) => total + (parseFloat(contract.sale_price || contract.salePrice) || 0), 0)
  },

  // Search contracts with filters
  searchContracts: (user, query = '', filters = {}) => {
    const all = get().getContracts(user, filters.includeHidden)
    let results = [...all]

    if (query) {
      const q = query.toLowerCase()
      results = results.filter(c =>
        (c.seller_name && c.seller_name.toLowerCase().includes(q)) ||
        (c.buyer_name && c.buyer_name.toLowerCase().includes(q)) ||
        (c.contract_number && c.contract_number.toLowerCase().includes(q)) ||
        (c.seller_phone && c.seller_phone.toLowerCase().includes(q)) ||
        (c.buyer_phone && c.buyer_phone.toLowerCase().includes(q))
      )
    }

    if (filters.date) {
      results = results.filter(c => c.contract_date && c.contract_date.startsWith(filters.date))
    }

    return results
  },

  // Hide or delete contract
  permanentlyHideContract: async (id, userId) => {
    try {
      await get().deleteContract(id)
      return { success: true }
    } catch (error) {
      return { success: false, message: error.message }
    }
  },

  // Clear all for local state reset (if needed)
  clearAllContracts: () => {
    set({ contracts: [] })
  }
}))


// Admin management store - For Super Admin to manage admin accounts
export const useAdminStore = create((set, get) => ({
  admins: [],
  isLoading: false,
  error: null,

  fetchAdmins: async () => {
    set({ isLoading: true });
    try {
      const response = await apiClient.get('/admins');
      const rawData = response.data || response;
      const normalizedData = Array.isArray(rawData) ? rawData.map(admin => ({
        ...admin,
        dateJoined: admin.created_at ? admin.created_at.split('T')[0] : '2024-01-01',
        systemLanguage: admin.system_language || 'en',
        contractLanguage: admin.contract_language || 'en'
      })) : [];
      set({ admins: normalizedData, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  // Get all admins with current listing counts
  getAdmins: () => {
    const { admins } = get()
    const { properties } = usePropertyStore.getState()

    return admins.map(admin => {
      // Count properties added by this admin
      const adminListings = properties.filter(p => String(p.addedBy) === String(admin.id))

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
  addAdmin: async (adminData) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post('/admins', adminData);
      set(state => ({
        admins: [...state.admins, response],
        isLoading: false
      }));
      return response;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // Update admin details
  updateAdmin: async (id, updates) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.put(`/admins/${id}`, updates);
      set(state => ({
        admins: state.admins.map(admin => admin.id === id ? response : admin),
        isLoading: false
      }));
      return response;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // Delete admin
  deleteAdmin: async (id) => {
    set({ isLoading: true });
    try {
      await apiClient.delete(`/admins/${id}`);
      set(state => ({
        admins: state.admins.filter(admin => admin.id !== id),
        isLoading: false
      }));
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  }
}))

// Client profiles store: keyed by normalized phone number
export const useClientStore = create((set, get) => ({
  clients: [],
  isLoading: false,
  error: null,

  fetchClients: async (params = {}) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.get('/clients', { params });
      const rawData = response.data || response;
      set({ clients: Array.isArray(rawData) ? rawData : [], isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  getAllClients: () => get().clients,

  getClientByPhone: (phone) => {
    const p = String(phone).replace(/[^0-9+]/g, '');
    return get().clients.find(c => String(c.phone).replace(/[^0-9+]/g, '') === p);
  },

  addClient: async (clientData) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post('/clients', clientData);
      set(state => ({ clients: [response, ...state.clients], isLoading: false }));
      return response;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  updateClient: async (id, updates) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.put(`/clients/${id}`, updates);
      set(state => ({
        clients: state.clients.map(c => c.id === id ? response : c),
        isLoading: false
      }));
      return response;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  deleteClient: async (id) => {
    set({ isLoading: true });
    try {
      await apiClient.delete(`/clients/${id}`);
      set(state => ({
        clients: state.clients.filter(c => c.id !== id),
        isLoading: false
      }));
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  clearAllClients: () => {
    set({ clients: [] })
  }
}))
