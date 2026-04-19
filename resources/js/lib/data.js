import { create } from 'zustand'
import { apiClient } from './api'
import badiniTranslations from '../locales/ku-badini.json'
import arTranslations from '../locales/ar.json'
import enTranslations from '../locales/en.json'

// Translation strings loaded from JSON files
const translations = {
  badini: badiniTranslations,
  ar: arTranslations,
  en: enTranslations
}

// Language store
export const useLanguageStore = create((set, get) => {
  // Get initial language from localStorage or default to Badini
  const getInitialLanguage = () => {
    const stored = localStorage.getItem('selectedLanguage')
    return stored || 'badini'
  }

  const initialLang = getInitialLanguage()
  const initialDir = initialLang === 'en' ? 'ltr' : 'rtl'

  return {
    language: initialLang,
    dir: initialDir,
    setLanguage: (lang) => {
      localStorage.setItem('selectedLanguage', lang)
      set({
        language: lang,
        dir: lang === 'en' ? 'ltr' : 'rtl'
      })
    },
    getDir: () => {
      return get().dir
    },
    t: (key, replacements = {}) => {
      const state = get()
      return state.tForLang(state.language, key, replacements)
    },
    tForLang: (lang, key, replacements = {}) => {
      const currentTranslations = translations[lang] || translations.badini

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
      return translations[state.language] || translations.badini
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

// ─── Listing Type Store ───────────────────────────────────────────────────────
// Single shared store for all listing types fetched once from the API.
// Usage: const { types, fetchTypes, getFieldsFor, isLoaded } = useListingTypeStore()
export const useListingTypeStore = create((set, get) => ({
  types:    [],
  isLoaded: false,

  fetchTypes: async () => {
    if (get().isLoaded) return get().types
    try {
      const res = await apiClient.get('/listing-types')
      const data = Array.isArray(res) ? res : (res?.data || [])
      set({ types: data, isLoaded: true })
      return data
    } catch (e) {
      console.error('Failed to load listing types', e)
      return []
    }
  },

  // Returns which fields are relevant for a given type name or id.
  // Falls back to showing all fields for unknown types.
  getFieldsFor: (typeNameOrId) => {
    const { types } = get()
    const found = types.find(t =>
      t.name === typeNameOrId || t.id === typeNameOrId || t.slug === typeNameOrId
    )
    return found?.allowed_fields || [
      'area','price','bedrooms','bathrooms','rooms','floors',
      'facing','furnished','year_built','balcony','unit_number','area_number'
    ]
  },

  // Convenience: does the given type allow a specific field?
  typeAllows: (typeNameOrId, field) => {
    return get().getFieldsFor(typeNameOrId).includes(field)
  },

  // Get only main listing types (not subunits like Apartment/Office inside Building)
  getMainTypes: () => {
    return get().types.filter(t => !t.is_subunit)
  },

  // Get sub-unit types that can be added inside a building
  getSubunitTypes: () => {
    return get().types.filter(t => t.is_subunit)
  },
}))

// Backward-compat helper: group types by category for dropdowns
export const groupTypesByCategory = (types) => {
  const groups = { residential: [], commercial: [], land: [] }
  types.forEach(t => {
    if (groups[t.category]) groups[t.category].push(t)
    else groups.residential.push(t)
  })
  return groups
}



// Helper functions for localStorage persistence
const getInitialArchivedProperties = () => {
  const stored = localStorage.getItem('propertyStore_archivedProperties')
  try {
    return stored ? JSON.parse(stored) : []
  } catch (e) {
    console.error('Failed to load archived properties:', e)
    return []
  }
}

const getInitialFavorites = () => {
  const stored = localStorage.getItem('propertyStore_favorites')
  try {
    return stored ? JSON.parse(stored) : {}
  } catch (e) {
    console.error('Failed to load favorites:', e)
    return {}
  }
}

const getInitialBuildingFavorites = () => {
  const stored = localStorage.getItem('propertyStore_buildingFavorites')
  try {
    return stored ? JSON.parse(stored) : {}
  } catch (e) {
    return {}
  }
}

const saveToLocalStorage = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (e) {
    console.error(`Failed to save to localStorage:`, e)
  }
}

// Helper: normalize a single listing object from the API (snake_case → camelCase)
export const normalizeProperty = (item) => {
  const normalizedApartmentListings = (item.apartment_listings || []).map(apt => normalizeProperty(apt))
  const activeApartmentListings = normalizedApartmentListings.filter(a => a.listingStatus !== 'archived' && a.listingStatus !== 'rented')
  const archivedApartmentListings = normalizedApartmentListings.filter(a => a.listingStatus === 'archived' || a.listingStatus === 'rented')

  const normalized = {
    ...item,
    addedBy: item.admin_id,
    ownerName: item.owner_name || '',
    ownerPhone: item.owner_phone || '',
    yearBuilt: item.year_built || null,
    areaNumber: item.area_number || '',
    fullAddress: item.full_address || '',
    listingStatus: item.listing_status || 'active',
    isFavorite: item.is_favorite || false,
    buildingId: item.parent_listing_id || null,
    price: parseFloat(item.price) || 0,
    area: parseFloat(item.area) || 0,
    dateAdded: item.created_at ? item.created_at.split('T')[0] : null,
    updatedAt: item.updated_at ? item.updated_at.split('T')[0] : null,
    image: item.images && item.images.length > 0 ? item.images[0] : null,
    salesHistory: item.sales_history || [],
    projectId: item.project_id || null,
    apartment_listings_count: item.apartment_listings_count || normalizedApartmentListings.length,
    activeApartmentCount: item.active_apartment_listings_count ?? activeApartmentListings.length,
    archivedApartmentCount: item.archived_apartment_listings_count || archivedApartmentListings.length,
    // Apartments are now real listings — normalize each one recursively
    apartmentListings: normalizedApartmentListings,
    // Contracts linked to this listing (with owner/buyerOwner info)
    contracts: item.contracts || [],
    // Current owner (after transaction) — for showing who currently owns the property
    ownerId: item.owner_id ?? null,
    owner: item.owner
      ? { id: item.owner.id, name: item.owner.name, phone: item.owner.phone ?? item.owner.default_phone ?? '' }
      : null,
    // Seller (original owner) FK and relation — for showing who sold the property to the current owner
    sellerOwnerId: item.seller_owner_id ?? null,
    sellerOwner: item.seller_owner
      ? { id: item.seller_owner.id, name: item.seller_owner.name, phone: item.seller_owner.phone ?? item.seller_owner.default_phone ?? '' }
      : null,
    // Parent building info for apartments — essential for folder cards
    parentListing: item.parent_listing ? {
      id: item.parent_listing.id,
      title: item.parent_listing.title,
      city: item.parent_listing.city,
      fullAddress: item.parent_listing.full_address,
      ownerName: item.parent_listing.owner_name || '',
      ownerPhone: item.parent_listing.owner_phone || '',
      area: item.parent_listing.area || 0,
      images: Array.isArray(item.parent_listing.images) ? item.parent_listing.images : [],
      image: (item.parent_listing.images && item.parent_listing.images.length > 0) ? item.parent_listing.images[0] : (item.parent_listing.image || null),
      archivedApartmentCount: item.parent_listing.archived_apartment_listings_count || 0,
      activeApartmentCount: item.parent_listing.active_apartment_listings_count || 0,
    } : null,
  }

  // Auto-sync sold properties state if history exists
  if (normalized.listingStatus === 'archived' && normalized.salesHistory.length > 0) {
    const lastSale = normalized.salesHistory[normalized.salesHistory.length - 1];
    // We can't use set() here directly as this is a helper, 
    // but the caller functions handle updating the state arrays.
  }

  return normalized
}

export const usePropertyStore = create((set, get) => ({
  properties: [],
  archivedProperties: [],
  totalProperties: 0,
  totalArchived: 0,
  isLoading: false,
  error: null,
  selectedProperty: null,
  favorites: getInitialFavorites(),
  buildingFavorites: getInitialBuildingFavorites(),
  soldProperties: [],
  refreshListings: 0,
  triggerListingsRefresh: () => set(state => ({ refreshListings: state.refreshListings + 1 })),

  // Internal helper: fetch all pages from a paginated endpoint
  _fetchAllPages: async (endpoint, params = {}) => {
    let page = 1;
    let allItems = [];
    let lastPage = 1;
    do {
      // apiClient.get() returns parsed JSON directly: { data: [...], last_page: N, ... }
      const body = await apiClient.get(endpoint, { params: { ...params, page, per_page: -1 } });
      if (Array.isArray(body)) return body; // handle plain-array responses gracefully
      allItems = [...allItems, ...(body.data || [])];
      lastPage = body.last_page || 1;
      page++;
    } while (page <= lastPage);
    return allItems;
  },

  fetchPaginatedProperties: async (params = {}) => {
    set({ isLoading: true });
    try {
      // apiClient.get() returns the parsed JSON body directly.
      // Backend returns: { data: [...], total: N, per_page: N, current_page: N, last_page: N }
      const body = await apiClient.get('/listings', { params });
      const normalizedData = (body.data || []).map(normalizeProperty);
      set({ properties: normalizedData, isLoading: false });
      return {
        data: normalizedData,
        total: body.total || 0,
        perPage: body.per_page || params.per_page,
        currentPage: body.current_page || 1,
        lastPage: body.last_page || 1
      };
    } catch (error) {
      set({ error: error.message, isLoading: false });
      return { data: [], total: 0, perPage: params.per_page || 12, currentPage: 1, lastPage: 1 };
    }
  },

  fetchProperties: async (params = {}) => {
    set({ isLoading: true });
    try {
      // If we are fetching without pagination explicitly (dashboard mode), get all pages
      let normalizedData = [];
      let total = 0;

      if (!params.page && !params.per_page) {
        normalizedData = await get()._fetchAllPages('/listings', params);
        normalizedData = normalizedData.map(normalizeProperty);
        total = normalizedData.length;
      } else {
        const body = await apiClient.get('/listings', { params });
        normalizedData = (body.data || []).map(normalizeProperty);
        total = body.total || normalizedData.length;
      }

      // Sync soldProperties from sales history
      const soldInfo = normalizedData
        .filter(p => (p.listingStatus === 'archived' || p.listingStatus === 'rented') && p.salesHistory.length > 0)
        .map(p => {
          const s = p.salesHistory[p.salesHistory.length - 1];
          return {
            propertyId: p.id,
            lastPrice: parseFloat(s.sold_price || p.price),
            soldDate: s.sold_date || p.updatedAt || p.dateAdded
          };
        });

      set(state => ({
        properties: normalizedData,
        soldProperties: [...state.soldProperties, ...soldInfo].filter((v, i, a) => a.findLastIndex(t => t.propertyId === v.propertyId) === i),
        totalProperties: total,
        isLoading: false
      }));
      return {
        data: normalizedData,
        total: total
      };
    } catch (error) {
      set({ error: error.message, isLoading: false });
      return { data: [], total: 0 };
    }
  },

  // Dedicated method for Super Admin to fetch all main listings (excludes project data).
  // Project listings are isolated to the /projects endpoint and should never appear here.
  fetchAllProperties: async () => {
    set({ isLoading: true });
    try {
      const normalizedData = await get()._fetchAllPages('/listings', {
        listing_status: 'available,archived,rented'
      });
      const normalized = normalizedData.map(normalizeProperty);
      set({
        properties: normalized,
        totalProperties: normalized.length,
        isLoading: false
      });
      return normalized;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      return [];
    }
  },

  fetchArchivedProperties: async (params = {}) => {
    set({ isLoading: true });
    try {
      // Use consolidated listing_status call
      const updatedParams = {
        ...params,
        listing_status: 'archived,rented'
      };

      let normalizedData = [];
      let total = 0;

      if (!params.page && !params.per_page) {
        normalizedData = await get()._fetchAllPages('/listings', updatedParams);
        normalizedData = normalizedData.map(normalizeProperty);
        total = normalizedData.length;
      } else {
        const body = await apiClient.get('/listings', { params: updatedParams });
        normalizedData = (body.data || []).map(normalizeProperty);
        total = body.total || normalizedData.length;
      }

      // Sync soldProperties from sales history
      const soldInfo = normalizedData
        .filter(p => (p.listingStatus === 'archived' || p.listingStatus === 'rented') && p.salesHistory.length > 0)
        .map(p => {
          const s = p.salesHistory[p.salesHistory.length - 1];
          return {
            propertyId: p.id,
            lastPrice: parseFloat(s.sold_price || p.price),
            soldDate: s.sold_date || p.updatedAt || p.dateAdded
          };
        });

      set(state => ({
        archivedProperties: normalizedData,
        soldProperties: [...state.soldProperties, ...soldInfo].filter((v, i, a) => a.findLastIndex(t => t.propertyId === v.propertyId) === i),
        totalArchived: total,
        isLoading: false
      }));

      return {
        data: normalizedData,
        total: total
      };
    } catch (error) {
      set({ error: error.message, isLoading: false });
      return { data: [], total: 0 };
    }
  },

  fetchApartmentsPaginated: async (id, page = 1, perPage = 16, isPhysicalBuilding = false, activeOnly = false, archivedOnly = false) => {
    try {
      const params = { page, per_page: perPage };
      if (isPhysicalBuilding) params.building_id = id;
      else params.parent_listing_id = id;
      
      // Filter by status if requested
      if (activeOnly) {
        params.listing_status = 'available';
      } else if (archivedOnly) {
        params.listing_status = 'archived,rented';
      }

      // apiClient.get() returns the parsed JSON body directly.
      // Backend returns: { data: [...], total: N, per_page: N, current_page: N, last_page: N }
      const body = await apiClient.get('/listings', { params });

      // body.data is the array of apartments
      const normalizedData = (body.data || []).map(normalizeProperty);

      return {
        data: normalizedData,
        total: body.total || 0,
        currentPage: body.current_page || page,
        lastPage: body.last_page || 1
      };
    } catch (error) {
      console.error('Failed to fetch paginated apartments:', error);
      throw error;
    }
  },

  addProperty: async (propertyData) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post('/listings', propertyData);
      const newProp = normalizeProperty(response);
      set(state => ({
        properties: [newProp, ...state.properties],
        isLoading: false
      }));
      get().triggerListingsRefresh();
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
      const updatedProp = normalizeProperty(response);
      set(state => ({
        properties: state.properties.map(p => p.id === id ? updatedProp : p),
        isLoading: false
      }));
      get().triggerListingsRefresh();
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
      get().triggerListingsRefresh();
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  addApartment: async (listingId, apartmentData) => {
    const response = await apiClient.post(`/listings/${listingId}/apartments`, apartmentData);
    const normalized = normalizeProperty(response);
    set(state => ({
      properties: state.properties.map(p => p.id === listingId ? normalized : p)
    }));
    return normalized;
  },

  removeApartment: async (listingId, aptId) => {
    const response = await apiClient.delete(`/listings/${listingId}/apartments/${aptId}`);
    const normalized = normalizeProperty(response);
    set(state => ({
      properties: state.properties.map(p => p.id === listingId ? normalized : p)
    }));
    return normalized;
  },

  toggleFavorite: async (propertyId, userId) => {
    const adminId = userId || 'guest';
    // Optimistic update
    set(state => {
      const adminFavorites = state.favorites[adminId] || [];
      const isFavorited = adminFavorites.includes(propertyId);
      const newFavorites = {
        ...state.favorites,
        [adminId]: isFavorited
          ? adminFavorites.filter(id => id !== propertyId)
          : [...adminFavorites, propertyId]
      };
      saveToLocalStorage('propertyStore_favorites', newFavorites);
      return { favorites: newFavorites };
    });
    // Sync with backend
    try {
      await apiClient.post(`/favorites/${propertyId}`);
    } catch (e) {
      console.error('Failed to sync favorite:', e);
    }
  },

  isFavorite: (propertyId, userId) => {
    const adminId = userId || 'guest';
    const adminFavorites = get().favorites[adminId] || [];
    return adminFavorites.includes(propertyId);
  },

  // Load favorites from backend and merge into store
  loadFavorites: async (userId, userRole) => {
    try {
      const response = await apiClient.get('/favorites');

      // Super admin: backend returns { super_admin: true, grouped: { admin_id: [ids] } }
      if (userRole === 'super_admin' || (response && response.super_admin)) {
        const grouped = response.grouped || {};
        const newFavorites = { ...get().favorites, ...grouped };
        saveToLocalStorage('propertyStore_favorites', newFavorites);
        set({ favorites: newFavorites });
        return;
      }

      // Regular admin: backend returns a flat array of listing IDs
      const ids = response;
      const adminId = userId || 'guest';
      const newFavorites = { ...get().favorites, [adminId]: ids };
      saveToLocalStorage('propertyStore_favorites', newFavorites);
      set({ favorites: newFavorites });
    } catch (e) {
      console.error('Failed to load favorites from server:', e);
    }
  },

  getFavoriteProperties: (userId, allProperties) => {
    const adminId = userId || 'guest';
    const adminFavorites = get().favorites[adminId] || [];
    return allProperties.filter(p => adminFavorites.includes(p.id));
  },

  // ── Building-level favorites (project buildings, localStorage-only) ──
  isBuildingFavorite: (buildingId, userId) => {
    const adminId = userId || 'guest'
    return (get().buildingFavorites[adminId] || []).includes(buildingId)
  },

  toggleBuildingFavorite: (buildingId, userId) => {
    const adminId = userId || 'guest'
    set(state => {
      const existing = state.buildingFavorites[adminId] || []
      const isFav = existing.includes(buildingId)
      const next = {
        ...state.buildingFavorites,
        [adminId]: isFav
          ? existing.filter(id => id !== buildingId)
          : [...existing, buildingId]
      }
      saveToLocalStorage('propertyStore_buildingFavorites', next)
      return { buildingFavorites: next }
    })
  },

  // Merge is_favorite flags from a project API response into the listing favorites store.
  // This ensures isFavorite(listingId) works correctly without a separate API round-trip.
  syncProjectFavorites: (projectData, userId) => {
    const adminId = userId || 'guest'
    const favIds = []
    ;(projectData.listings || []).forEach(l => { if (l.is_favorite) favIds.push(l.id) })
    ;(projectData.buildings || []).forEach(b => {
      ;(b.listings || []).forEach(l => { if (l.is_favorite) favIds.push(l.id) })
    })
    if (favIds.length === 0) return
    set(state => {
      const existing = state.favorites[adminId] || []
      const merged = Array.from(new Set([...existing, ...favIds]))
      const newFavorites = { ...state.favorites, [adminId]: merged }
      saveToLocalStorage('propertyStore_favorites', newFavorites)
      return { favorites: newFavorites }
    })
  },

  markAsSold: (propertyId, lastPrice) => {
    set(state => {
      const existingIndex = state.soldProperties.findIndex(item => item.propertyId === propertyId);
      const updatedSold = [...state.soldProperties];
      const record = {
        propertyId,
        lastPrice: parseFloat(lastPrice),
        soldDate: new Date().toISOString().split('T')[0]
      };
      if (existingIndex >= 0) updatedSold[existingIndex] = record;
      else updatedSold.push(record);
      return { soldProperties: updatedSold };
    });
  },

  unmarkSold: (propertyId) => {
    set(state => ({
      soldProperties: state.soldProperties.filter(item => item.propertyId !== propertyId)
    }));
  },

  isSold: (propertyId) => {
    return get().soldProperties.some(item => item.propertyId === propertyId);
  },

  getSoldData: (propertyId) => {
    return get().soldProperties.find(item => item.propertyId === propertyId) || null;
  },

  getProperties: (user, targetAdminId = null) => {
    const { properties } = get();
    if (!user) return [];

    let base;
    if (user.role === 'super_admin') {
      if (targetAdminId) {
        base = properties.filter(p => String(p.addedBy) === String(targetAdminId));
      } else {
        base = properties;
      }
    } else {
      base = properties.filter(p => p.addedBy === user.id);
    }

    const filtered = base.filter(p =>
      !p.parentListing &&
      !p.parent_listing_id &&
      !p.project_id &&
      p.listingStatus !== 'archived' &&
      p.listingStatus !== 'rented'
    );
    return filtered.sort((a, b) => new Date(b.createdAt || b.dateAdded) - new Date(a.createdAt || a.dateAdded));
  },

  /**
   * Count REAL listings only (buildings excluded, apartments inside buildings included).
   * Business rule: a building is just a container, not a listing.
   * Returns { active, archived, forSale, forRent, total }
   */
  getRealListingCount: (user, targetAdminId = null) => {
    const { properties } = get();
    if (!user) return { active: 0, archived: 0, forSale: 0, forRent: 0, total: 0 };

    let base;
    if (user.role === 'super_admin') {
      if (targetAdminId) {
        base = properties.filter(p => String(p.addedBy) === String(targetAdminId));
      } else {
        base = properties;
      }
    } else {
      base = properties.filter(p => p.addedBy === user.id);
    }

    // Exclude project listings
    base = base.filter(p => !p.project_id);

    let active = 0, archived = 0, forSale = 0, forRent = 0;

    base.forEach(p => {
      if (p.type === 'Building') {
        // Building itself is NOT counted — it's just a container.
        // Count its apartment listings (children) instead.
        const apartments = p.apartmentListings || [];
        apartments.forEach(apt => {
          const status = apt.listingStatus || apt.listing_status;
          if (status === 'archived' || status === 'rented') {
            archived++;
          } else {
            active++;
            if (apt.status === 'Sale') forSale++;
            if (apt.status === 'Rent') forRent++;
          }
        });
      } else if (!p.parent_listing_id && !p.parentListing) {
        // Standalone listing (not a child of a building)
        if (p.listingStatus === 'archived' || p.listingStatus === 'rented') {
          archived++;
        } else {
          active++;
          if (p.status === 'Sale') forSale++;
          if (p.status === 'Rent') forRent++;
        }
      }
      // Items with parent_listing_id are children already counted via their building's
      // apartmentListings — skip to avoid double-counting.
    });

    return { active, archived, forSale, forRent, total: active + archived };
  },

  getLandCountByCity: (user) => {
    const { properties } = get();
    const userProperties = user.role === 'super_admin' ? properties : properties.filter(p => p.addedBy === user.id);
    const countByCity = {};
    userProperties.filter(p => p.type === 'Land' && p.listingStatus !== 'archived' && p.listingStatus !== 'rented').forEach(p => {
      const city = p.city || 'Unknown';
      countByCity[city] = (countByCity[city] || 0) + 1;
    });
    return countByCity;
  },

  getLandsByCity: (cityName, user) => {
    const { properties } = get();
    const userProperties = user.role === 'super_admin' ? properties : properties.filter(p => p.addedBy === user.id);
    return userProperties.filter(p => p.type === 'Land' && p.city === cityName && p.listingStatus !== 'archived' && p.listingStatus !== 'rented');
  },

  getCityLandStats: (user) => {
    const counts = get().getLandCountByCity(user);
    return cities.map(city => ({ ...city, landCount: counts[city.name] || 0 })).filter(c => c.landCount > 0);
  },

  getPropertyCountByCity: (user) => {
    const { properties } = get();
    const userProperties = user.role === 'super_admin' ? properties : properties.filter(p => p.addedBy === user.id);
    const countByCity = {};
    userProperties.filter(p =>
      !p.parentListing &&
      !p.parent_listing_id &&
      p.listingStatus !== 'archived' &&
      p.listingStatus !== 'rented'
    ).forEach(p => {
      const city = p.city || 'Unknown';
      countByCity[city] = (countByCity[city] || 0) + 1;
    });
    return countByCity;
  },

  getPropertyCountByCityAndType: (cityName, type, user) => {
    const { properties } = get();
    const userProperties = user.role === 'super_admin' ? properties : properties.filter(p => p.addedBy === user.id);
    return userProperties.filter(p =>
      p.city === cityName &&
      p.type === type &&
      !p.parentListing &&
      !p.parent_listing_id &&
      p.listingStatus !== 'archived' &&
      p.listingStatus !== 'rented'
    ).length;
  },

  getCityPropertyStats: (user) => {
    const counts = get().getPropertyCountByCity(user);
    return cities.map(city => ({ ...city, totalCount: counts[city.name] || 0 })).filter(c => c.totalCount > 0);
  },

  getCityDetailedStats: (user) => {
    const { properties } = get();
    const userProperties = user.role === 'super_admin' ? properties : properties.filter(p => p.addedBy === user.id);
    const statsMap = {};
    cities.forEach(city => {
      const cityProperties = userProperties.filter(p =>
        p.city === city.name &&
        !p.parentListing &&
        !p.parent_listing_id &&
        p.listingStatus !== 'archived' &&
        p.listingStatus !== 'rented'
      );
      if (cityProperties.length > 0) {
        statsMap[city.name] = {
          ...city,
          totalCount: cityProperties.length,
          houses: cityProperties.filter(p => p.type === 'House').length,
          villas: cityProperties.filter(p => p.type === 'Villa').length,
          lands: cityProperties.filter(p => p.type === 'Land').length,
          buildings: cityProperties.filter(p => p.type === 'Building').length
        };
      }
    });
    return Object.values(statsMap);
  },

  getPropertiesByCity: (cityName, user) => {
    const { properties } = get();
    const userProperties = user.role === 'super_admin' ? properties : properties.filter(p => p.addedBy === user.id);
    return userProperties.filter(p =>
      p.city === cityName &&
      !p.parentListing &&
      !p.parent_listing_id &&
      p.listingStatus !== 'archived' &&
      p.listingStatus !== 'rented'
    );
  },

  getSoldProperties: (user) => {
    const { properties, soldProperties } = get();
    if (!user) return [];
    const userProperties = user.role === 'super_admin' ? properties : properties.filter(p => p.addedBy === user.id);
    return userProperties.filter(p => soldProperties.some(sold => sold.propertyId === p.id));
  },

  getSoldCount: (user) => {
    if (!user) return 0;
    return get().getSoldProperties(user).length;
  },

  setSelectedProperty: (property) => {
    set({ selectedProperty: property });
  },

  clearSelectedProperty: () => {
    set({ selectedProperty: null });
  },

  getPropertyById: (id) => {
    const numId = typeof id === 'string' ? parseInt(id, 10) : id;
    return get().properties.find(p => p.id === numId || p.id === id);
  },

  archiveProperty: async (propertyId, soldPrice, buyerOwnerId) => {
    try {
      const body = {
        listing_status: 'archived',
        price: parseFloat(soldPrice)
      };
      // When a buyer owner_id is provided the backend will:
      //  • set owner_id to the buyer
      //  • auto-capture the original owner_id as seller_owner_id
      // This makes the listing visible in BOTH the seller's and buyer's archive profiles.
      if (buyerOwnerId) body.owner_id = buyerOwnerId;
      await apiClient.put(`/listings/${propertyId}`, body);
      await get().fetchProperties();
      get().triggerListingsRefresh();
    } catch (e) {
      console.error('Failed to archive property:', e);
    }
  },

  rentProperty: async (propertyId, landlordName, tenantName, monthlyRent, tenantOwnerId = null) => {
    try {
      const body = {
        listing_status: 'rented',
        owner_name: landlordName,
        price: parseFloat(monthlyRent) || 0
      };
      // When a tenant owner_id is provided it is stored as seller_owner_id so the
      // archived listing appears in BOTH the landlord's and tenant's archive profiles.
      if (tenantOwnerId) body.seller_owner_id = tenantOwnerId;
      await apiClient.put(`/listings/${propertyId}`, body);
      await get().fetchProperties();
      get().triggerListingsRefresh();
    } catch (e) {
      console.error('Failed to mark property as rented:', e);
    }
  },

  restoreProperty: async (propertyId, newPrice, newOwnerName, newOwnerPhone, newOwnerId = null) => {
    const body = {
      listing_status: 'available',
      price: parseFloat(newPrice),
      owner_name: newOwnerName,
      owner_phone: newOwnerPhone,
    };
    if (newOwnerId) body.owner_id = newOwnerId;
    await apiClient.put(`/listings/${propertyId}`, body);
    await get().fetchProperties();
    get().triggerListingsRefresh();
  },

  getArchivedProperties: (user, targetAdminId = null) => {
    const { properties } = get();
    if (!user) return [];

    let base;
    if (user.role === 'super_admin') {
      if (targetAdminId) {
        base = properties.filter(p => String(p.addedBy) === String(targetAdminId));
      } else {
        base = properties;
      }
    } else {
      base = properties.filter(p => p.addedBy === user.id);
    }

    return base.filter(p => p.listingStatus === 'archived' || p.listingStatus === 'rented').map(p => ({
      propertyId: p.id,
      propertyData: p,
      ownerHistory: (p.salesHistory || []).map(sale => ({
        ownerName: sale.owner_name,
        ownerPhone: sale.owner_phone,
        soldPrice: sale.sold_price,
        soldDate: sale.sold_date
      })),
      restored: false
    }))
  },

  getArchiveHistory: () => [],

  getArchivedPropertyData: (propertyId) => {
    const { properties } = get()
    return properties.find(p => p.id === propertyId) || null
  },

  getArchivedCount: (user, targetAdminId = null) => {
    if (!user) return 0
    return get().getArchivedProperties(user, targetAdminId).length
  },
})
)

// ========================================
// CONTRACT ARCHIVE STORE
// ========================================



export const useContractStore = create((set, get) => ({
  contracts: [],
  totalItems: 0,
  lastPage: 1,
  currentPage: 1,
  isLoading: false,
  error: null,
  refreshContracts: 0,
  triggerContractsRefresh: () => set(state => ({ refreshContracts: state.refreshContracts + 1 })),

  fetchContracts: async (params = {}) => {
    set({ isLoading: true });
    try {
      const isPaginated = params.page !== undefined;
      let normalizedData = [];
      let total = 0;
      let last = 1;

      if (isPaginated) {
        // Fetch single page
        const response = await apiClient.get('/contracts', { params });
        const body = response.data !== undefined ? response : { data: response };
        const items = Array.isArray(body.data) ? body.data : (Array.isArray(response) ? response : []);
        normalizedData = items.map(c => get()._normalizeContract(c));
        total = body.total || normalizedData.length;
        last = body.last_page || 1;
        set({
          contracts: normalizedData,
          totalItems: total,
          lastPage: last,
          currentPage: body.current_page || params.page,
          isLoading: false
        });
      } else {
        // Fetch all pages (Legacy/All-mode)
        let page = 1, allItems = [], lastPage = 1;
        do {
          const response = await apiClient.get('/contracts', { params: { ...params, page, per_page: -1 } });
          const body = response.data !== undefined ? response : { data: response };
          const pageItems = Array.isArray(body.data) ? body.data : (Array.isArray(response) ? response : []);
          allItems = [...allItems, ...pageItems];
          lastPage = body.last_page || 1;
          page++;
        } while (page <= lastPage && page <= 50); // safety cap
        normalizedData = allItems.map(c => get()._normalizeContract(c));
        set({
          contracts: normalizedData,
          totalItems: normalizedData.length,
          lastPage: 1,
          isLoading: false
        });
      }
      return normalizedData;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      return [];
    }
  },

  // Paginated fetch — returns { data, total, lastPage } without overwriting global store
  fetchPaginatedContracts: async (params = {}) => {
    try {
      const response = await apiClient.get('/contracts', { params })
      const body = response.data !== undefined ? response : { data: response }
      const items = Array.isArray(body.data) ? body.data : (Array.isArray(response) ? response : [])
      const normalized = items.map(c => useContractStore.getState()._normalizeContract(c))
      return {
        data: normalized,
        total: body.total || normalized.length,
        currentPage: body.current_page || params.page || 1,
        lastPage: body.last_page || 1,
      }
    } catch (error) {
      return { data: [], total: 0, currentPage: 1, lastPage: 1 }
    }
  },

  _normalizeContract: (c) => ({
    ...c,
    clientId: c.client_id || c.clientId,
    createdBy: c.admin_id,
    createdByName: c.admin ? c.admin.name : (c.created_by_name || 'Admin'),
    createdAt: c.created_at || c.createdAt,
    contractNumber: c.contract_number,
    contractLang: c.language || c.contractLang,
    sellerName: c.seller_name,
    sellerPhone: c.seller_phone,
    buyerName: c.buyer_name,
    buyerPhone: c.buyer_phone,
    salePrice: c.sale_price,
    contractDate: c.contract_date,
    type: c.contract_type || c.type,
    propertyTitle: c.listing?.title || c.propertyTitle || c.property_title || '',
    propertyType: c.listing?.type || c.propertyType || c.property_type || '',
    projectId: c.listing?.project_id || c.projectId || null,
    projectName: c.listing?.project?.name || c.projectName || null,
    isHidden: Boolean(c.is_hidden || c.isHidden),
    dateAdded: c.contract_date ? c.contract_date.split('T')[0] : null,
    // Preserve the creator admin's office branding so super admin sees the correct data
    adminOfficeName: c.admin?.office_name || null,
    adminPhone1: c.admin?.phone_1 || null,
    adminPhone2: c.admin?.phone_2 || null,
    adminManagerName: c.admin?.manager_name || null,
    adminAddress: c.admin?.address || null,
    adminOfficeLogo: c.admin?.office_logo || null,
    financeContract: c.finance_contract || c.financeContract ? {
      ...(c.finance_contract || c.financeContract),
      ...((c.finance_contract || c.financeContract)?.receipt_data || {})
    } : null,
    landContract: c.land_contract || c.landContract || null,
    ...((c.land_contract || c.landContract)?.contract_data || {}),
    rentContract: c.rent_contract || c.rentContract || null,
    ...((c.rent_contract || c.rentContract)?.contract_data || {}),
  }),

  addContract: async (contractData) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post('/contracts', contractData);
      // Normalize the response the same way fetchContracts does
      const normalized = get()._normalizeContract(response);
      set(state => ({
        contracts: [normalized, ...state.contracts],
        isLoading: false,
        refreshContracts: state.refreshContracts + 1
      }));
      return normalized;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // Fetch the next contract number from the backend.
  // The backend counts ALL contracts for this admin (including hidden/cancelled ones),
  // so the number is always accurate — never reuses a previously-issued number.
  // Returns a Promise<string>.
  getNextContractNumber: async () => {
    try {
      const data = await apiClient.get('/contracts/next-number')
      return data.next_number
    } catch (e) {
      // Fallback: compute locally from the store (may be slightly off if hidden contracts exist)
      const { contracts } = get()
      const year = new Date().getFullYear()
      let maxNum = 0
      contracts.forEach(c => {
        const num = c.contractNumber || c.contract_number || ''
        const match = String(num).match(new RegExp(`^CNT-${year}-(\\d+)$`))
        if (match) {
          const n = parseInt(match[1], 10)
          if (n > maxNum) maxNum = n
        }
      })
      return `CNT-${year}-${String(maxNum + 1).padStart(5, '0')}`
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
      // Normalize returned contract the same way as fetchContracts
      const normalized = get()._normalizeContract(response);
      set(state => ({
        contracts: state.contracts.map(c => c.id === id ? normalized : c),
        isLoading: false,
        refreshContracts: state.refreshContracts + 1
      }));
      return normalized;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  deleteContract: async (id) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.delete(`/contracts/${id}`);

      set(state => ({
        contracts: state.contracts.filter(c => String(c.id) !== String(id)),
        isLoading: false,
        refreshContracts: state.refreshContracts + 1
      }));

      // Trigger a property refresh so any restored listing reappears on listings page
      window.dispatchEvent(new CustomEvent('contract-deleted', {
        detail: { listing_restored: response?.listing_restored ?? false }
      }))
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  getContracts: (user, includeHidden = false, targetAdminId = null) => {
    const { contracts } = get()
    if (!user) return []
    const baseContracts = includeHidden ? contracts : contracts.filter(c => !c.is_hidden && !c.isHidden)

    let filtered;
    if (user.role === 'super_admin') {
      if (targetAdminId) {
        filtered = baseContracts.filter(c => String(c.createdBy) === String(targetAdminId));
      } else {
        filtered = baseContracts;
      }
    } else {
      filtered = baseContracts.filter(c => String(c.createdBy) === String(user.id));
    }

    return filtered.sort((a, b) => new Date(b.contractDate || b.createdAt) - new Date(a.contractDate || a.createdAt))
  },

  getContractById: (id) => {
    return get().contracts.find(c => String(c.id) === String(id))
  },

  getContractCount: (user, targetAdminId = null) => {
    return get().getContracts(user, false, targetAdminId).length
  },

  getTotalContractValue: (user, targetAdminId = null) => {
    const contracts = get().getContracts(user, false, targetAdminId)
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

  // Hide contract (soft-hide via API — only last contract allowed)
  hideContract: async (id) => {
    set({ isLoading: true });
    try {
      const result = await apiClient.post(`/contracts/${id}/hide`);
      // Refresh contracts from server to get updated is_hidden state
      await get().fetchContracts();
      set({ isLoading: false });
      return { success: true, data: result };
    } catch (error) {
      set({ error: error.message, isLoading: false });
      return { success: false, message: error.response?.data?.message || error.message };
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
      let page = 1, allItems = [], lastPage = 1
      do {
        const response = await apiClient.get('/admins', { params: { page, per_page: -1 } })
        const body = response
        const pageItems = Array.isArray(body) ? body : (body.data || [])
        allItems = [...allItems, ...pageItems]
        lastPage = body.last_page || 1
        if (Array.isArray(body)) break // non-paginated fallback
        page++
      } while (page <= lastPage)
      const normalizedData = allItems.map(admin => {
        const langs = admin.languages
          ? (typeof admin.languages === 'string' ? JSON.parse(admin.languages) : admin.languages)
          : []
        const cLangs = admin.contract_languages
          ? (typeof admin.contract_languages === 'string' ? JSON.parse(admin.contract_languages) : admin.contract_languages)
          : []
        return {
          ...admin,
          dateJoined: admin.created_at ? admin.created_at.split('T')[0] : '2024-01-01',
          languages: langs,
          defaultLanguage: admin.default_language || 'badini',
          contract_languages: cLangs,
          defaultContractLanguage: admin.default_contract_language || 'badini'
        }
      })
      set({ admins: normalizedData, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  // Paginated fetch — returns { data, total, lastPage } without overwriting global store
  fetchPaginatedAdmins: async (params = {}) => {
    try {
      const response = await apiClient.get('/admins', { params })
      const body = response
      const items = Array.isArray(body) ? body : (body.data || [])
      const normalized = items.map(admin => {
        const langs = admin.languages
          ? (typeof admin.languages === 'string' ? JSON.parse(admin.languages) : admin.languages)
          : []
        const cLangs = admin.contract_languages
          ? (typeof admin.contract_languages === 'string' ? JSON.parse(admin.contract_languages) : admin.contract_languages)
          : []
        return {
          ...admin,
          dateJoined: admin.created_at ? admin.created_at.split('T')[0] : '2024-01-01',
          languages: langs,
          defaultLanguage: admin.default_language || 'badini',
          contract_languages: cLangs,
          defaultContractLanguage: admin.default_contract_language || 'badini'
        }
      })
      return {
        data: normalized,
        total: body.total || normalized.length,
        currentPage: body.current_page || 1,
        lastPage: body.last_page || 1,
      }
    } catch (error) {
      return { data: [], total: 0, currentPage: 1, lastPage: 1 }
    }
  },

  // Get all admins with current listing counts (using backend real_listings_count)
  getAdmins: () => {
    const { admins } = get()

    return admins.map(admin => {
      // Use backend-computed real_listings_count (excludes buildings, includes apartments)
      const realCount = admin.active_real_listings_count ?? admin.real_listings_count ?? 0

      return {
        ...admin,
        totalListings: realCount,
        propertyCount: realCount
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
  },

  // Suspend admin account (data preserved, can't login)
  suspendAdmin: async (id) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post(`/admins/${id}/suspend`);
      set(state => ({
        admins: state.admins.map(admin => admin.id === id ? response.admin : admin),
        isLoading: false
      }));
      return response;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // Activate (reactivate) a suspended admin account
  activateAdmin: async (id) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post(`/admins/${id}/activate`);
      set(state => ({
        admins: state.admins.map(admin => admin.id === id ? response.admin : admin),
        isLoading: false
      }));
      return response;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  // Upgrade admin plan (trial->yearly or renew yearly)
  upgradeAdmin: async (id) => {
    set({ isLoading: true });
    try {
      const response = await apiClient.post(`/admins/${id}/upgrade`, { plan: 'yearly' });
      set(state => ({
        admins: state.admins.map(admin => admin.id === id ? response.admin : admin),
        isLoading: false
      }));
      return response;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  }
}))

// ─── Building Store ───────────────────────────────────
// A building is a physical structure with one map marker.
// Each building can contain multiple listings/apartments.
const normalizeBuilding = (b) => {
  const allListings = (b.listings || []).map(normalizeProperty)
  const activeListings = allListings.filter(l => l.listingStatus !== 'archived' && l.listingStatus !== 'rented')
  return {
    ...b,
    addedBy: b.admin_id,
    fullAddress: b.full_address || '',
    areaNumber: b.area_number || '',
    totalFloors: b.total_floors || 1,
    yearBuilt: b.year_built || null,
    dateAdded: b.created_at ? b.created_at.split('T')[0] : null,
    images: b.images || [],
    listings: activeListings,
    listings_count: activeListings.length,
    salesHistory: (b.sales_history || []).map(sale => ({
      ownerName: sale.owner_name,
      ownerPhone: sale.owner_phone,
      soldPrice: sale.sold_price,
      soldDate: sale.sold_date
    })),
  }
}

export const useBuildingStore = create((set, get) => ({
  buildings: [],
  isLoading: false,
  error: null,

  fetchBuildings: async () => {
    set({ isLoading: true })
    try {
      const response = await apiClient.get('/buildings')
      const items = Array.isArray(response) ? response : (response.data || response)
      set({ buildings: items.map(normalizeBuilding), isLoading: false })
    } catch (error) {
      set({ error: error.message, isLoading: false })
    }
  },

  addBuilding: async (data) => {
    set({ isLoading: true })
    try {
      const response = await apiClient.post('/buildings', data)
      const normalized = normalizeBuilding(response)
      set(state => ({ buildings: [normalized, ...state.buildings], isLoading: false }))
      return normalized
    } catch (error) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  updateBuilding: async (id, updates) => {
    set({ isLoading: true })
    try {
      const response = await apiClient.put(`/buildings/${id}`, updates)
      const normalized = normalizeBuilding(response)
      set(state => ({
        buildings: state.buildings.map(b => b.id === id ? normalized : b),
        isLoading: false,
      }))
      return normalized
    } catch (error) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  deleteBuilding: async (id) => {
    set({ isLoading: true })
    try {
      await apiClient.delete(`/buildings/${id}`)
      set(state => ({ buildings: state.buildings.filter(b => b.id !== id), isLoading: false }))
    } catch (error) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  addListingToBuilding: async (buildingId, listingData) => {
    set({ isLoading: true })
    try {
      const response = await apiClient.post(`/buildings/${buildingId}/listings`, listingData)
      const normalized = normalizeBuilding(response)
      set(state => ({
        buildings: state.buildings.map(b => b.id === buildingId ? normalized : b),
        isLoading: false,
      }))
      get().triggerListingsRefresh()
      return normalized
    } catch (error) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  getBuildingById: (id) => get().buildings.find(b => b.id === id),

  getBuildings: (user, targetAdminId = null) => {
    const { buildings } = get();
    if (!user) return [];

    if (user.role === 'super_admin') {
      if (targetAdminId) {
        return buildings.filter(b => String(b.addedBy) === String(targetAdminId));
      }
      return buildings;
    }

    return buildings.filter(b => String(b.addedBy) === String(user.id));
  }
}))

// ──────────────────────────────────────────────────────────────
// Project Store
// ──────────────────────────────────────────────────────────────
function normalizeProjectListing(l) {
  return {
    id: l.id,
    title: l.title,
    type: l.type,
    status: l.status,
    listingStatus: l.listing_status || l.listingStatus || 'active',
    price: parseFloat(l.price) || 0,
    area: parseFloat(l.area) || 0,
    city: l.city || '',
    images: l.images || [],
    ownerName: l.owner_name || l.ownerName || '',
    ownerPhone: l.owner_phone || l.ownerPhone || '',
    ownerId: l.owner_id || l.ownerId || null,
    owner: l.owner || null,
    rooms: l.rooms || 0,
    bedrooms: l.bedrooms || 0,
    bathrooms: l.bathrooms || 0,
    floors: l.floors || 0,
    unitNumber: l.unit_number || '',
    facing: l.facing || '',
    yearBuilt: l.year_built || l.yearBuilt || null,
    areaNumber: l.area_number || '',
    description: l.description || '',
    lat: l.lat ? parseFloat(l.lat) : null,
    lng: l.lng ? parseFloat(l.lng) : null,
    addedBy: l.admin_id,
    projectId: l.project_id,
    buildingId: l.building_id,
    parentListingId: l.parent_listing_id,
    is_favorite: l.is_favorite || false,
    isFavorite: l.is_favorite || false,
    salesHistory: (l.sales_history || l.salesHistory || []),
    dateAdded: l.created_at ? l.created_at.split('T')[0] : null,
  }
}

function normalizeProjectBuilding(b) {
  // Normalize listings first and filter to only active ones
  const allListings = (b.listings || []).map(normalizeProjectListing)
  const activeListings = allListings.filter(l => l.listingStatus !== 'archived' && l.listingStatus !== 'rented')
  
  return {
    id: b.id,
    name: b.name,
    city: b.city || '',
    country: b.country || '',
    district: b.district || '',
    fullAddress: b.full_address || '',
    areaNumber: b.area_number || '',
    totalFloors: b.total_floors || 0,
    yearBuilt: b.year_built || null,
    ownerName: b.owner_name || b.ownerName || '',
    ownerPhone: b.owner_phone || b.ownerPhone || '',
    ownerId: b.owner_id || b.ownerId || null,
    owner: b.owner || null,
    description: b.description || '',
    images: b.images || [],
    status: b.status || 'available',
    priority: b.priority || 0,
    lat: b.lat ? parseFloat(b.lat) : null,
    lng: b.lng ? parseFloat(b.lng) : null,
    addedBy: b.admin_id,
    projectId: b.project_id,
    // Count only active listings (not archived or rented)
    listingsCount: activeListings.length,
    archivedListingsCount: allListings.length - activeListings.length,
    listings: activeListings,
    dateAdded: b.created_at ? b.created_at.split('T')[0] : null,
  }
}

function normalizeProject(item) {
  const listings = (item.listings || []).map(normalizeProjectListing)
  const buildings = (item.buildings || []).map(normalizeProjectBuilding)

  // Count real active listings only: buildings are containers, NOT listings; archived excluded.
  // Real listings = standalone non-building active listings + active listings inside buildings.
  const directRealListings = listings.filter(l => l.type !== 'Building' && l.listingStatus !== 'archived' && l.listingStatus !== 'rented')
  const buildingActiveTotal = buildings.reduce((sum, b) => sum + (b.listingsCount || 0), 0)
  const realListingsCount = directRealListings.length + buildingActiveTotal

  return {
    id: item.id,
    name: item.name,
    description: item.description || '',
    lat: item.lat ? parseFloat(item.lat) : null,
    lng: item.lng ? parseFloat(item.lng) : null,
    images: item.images || [],
    developerName: item.developer_name || '',
    city: item.city || '',
    country: item.country || '',
    status: item.status || 'active',
    addedBy: item.admin_id,
    // Use backend count (excludes buildings), fallback to computed real count
    listingsCount: item.listings_count ?? realListingsCount,
    listings,
    buildings,
    owners: item.owners || [],
    createdAt: item.created_at,
  }
}

export const useProjectStore = create((set, get) => ({
  projects: [],
  isLoading: false,
  error: null,

  fetchProjects: async () => {
    set({ isLoading: true, error: null })
    try {
      const data = await apiClient.get('/projects')
      const raw = Array.isArray(data) ? data : data.data || []
      const normalized = raw.map(normalizeProject)
      set({ projects: normalized, isLoading: false })
    } catch (err) {
      set({ isLoading: false, error: err.message })
    }
  },

  // Paginated fetch — returns { data, total, lastPage } without overwriting global store
  fetchPaginatedProjects: async (params = {}) => {
    try {
      const body = await apiClient.get('/projects', { params })
      const raw = Array.isArray(body) ? body : (body.data || [])
      const normalized = raw.map(normalizeProject)
      return {
        data: normalized,
        total: body.total || normalized.length,
        currentPage: body.current_page || 1,
        lastPage: body.last_page || 1,
      }
    } catch (err) {
      return { data: [], total: 0, currentPage: 1, lastPage: 1 }
    }
  },

  fetchProject: async (id) => {
    set({ isLoading: true, error: null })
    try {
      const data = await apiClient.get(`/projects/${id}`)
      return normalizeProject(data)
    } catch (err) {
      set({ isLoading: false, error: err.message })
      throw err
    } finally {
      set({ isLoading: false })
    }
  },

  createProject: async (projectData) => {
    const data = await apiClient.post('/projects', projectData)
    const normalized = normalizeProject(data)
    set(state => ({ projects: [normalized, ...state.projects] }))
    return normalized
  },

  updateProject: async (id, projectData) => {
    const data = await apiClient.put(`/projects/${id}`, projectData)
    const normalized = normalizeProject(data)
    set(state => ({
      projects: state.projects.map(p => p.id === id ? normalized : p)
    }))
    return normalized
  },

  deleteProject: async (id) => {
    await apiClient.delete(`/projects/${id}`)
    set(state => ({ projects: state.projects.filter(p => p.id !== id) }))
  },

  assignListing: async (projectId, listingId) => {
    await apiClient.post(`/projects/${projectId}/listings/${listingId}`, {})
  },

  removeListing: async (projectId, listingId) => {
    await apiClient.delete(`/projects/${projectId}/listings/${listingId}`)
  },

  attachOwner: async (projectId, ownerId) => {
    const data = await apiClient.post(`/projects/${projectId}/owners/${ownerId}`, {})
    return data
  },

  detachOwner: async (projectId, ownerId) => {
    await apiClient.delete(`/projects/${projectId}/owners/${ownerId}`)
  },

  addProjectBuilding: async (projectId, buildingData) => {
    const data = await apiClient.post(`/projects/${projectId}/buildings`, buildingData)
    return normalizeProjectBuilding(data)
  },
}))

// ──────────────────────────────────────────────────────────────
// Owner Store
// ──────────────────────────────────────────────────────────────
export const useOwnerStore = create((set, get) => ({
  owners: [],
  isLoading: false,
  error: null,
  filterOptions: null, // { total_owners, main_owners, projects: [...] }
  refreshOwners: 0,
  triggerOwnersRefresh: () => set(state => ({ refreshOwners: state.refreshOwners + 1 })),

  fetchOwners: async (params = {}) => {
    set({ isLoading: true })
    try {
      const response = await apiClient.get('/owners', { params: { per_page: -1, ...params } })
      const items = Array.isArray(response) ? response : (response.data || [])
      set({ owners: items, isLoading: false })
      return items
    } catch (error) {
      set({ error: error.message, isLoading: false })
      return []
    }
  },

  // Paginated fetch — returns { data, total, lastPage } without overwriting global store
  fetchPaginatedOwners: async (params = {}) => {
    try {
      const response = await apiClient.get('/owners', { params })
      const items = Array.isArray(response) ? response : (response.data || [])
      return {
        data: items,
        total: response.total || items.length,
        currentPage: response.current_page || 1,
        lastPage: response.last_page || 1,
      }
    } catch (error) {
      return { data: [], total: 0, currentPage: 1, lastPage: 1 }
    }
  },

  searchOwners: async (query, params = {}) => {
    try {
      const response = await apiClient.get('/owners', { params: { search: query, per_page: -1, ...params } })
      return Array.isArray(response) ? response : (response.data || [])
    } catch (error) {
      return []
    }
  },

  fetchProjectOwners: async (projectId) => {
    if (!projectId) return []
    try {
      const response = await apiClient.get('/owners', { params: { project_id: projectId, per_page: -1 } })
      return Array.isArray(response) ? response : (response.data || [])
    } catch (error) {
      return []
    }
  },

  fetchFilterOptions: async () => {
    try {
      const response = await apiClient.get('/owners/filter-options')
      const data = response?.data || response
      set({ filterOptions: data })
      return data
    } catch (error) {
      return null
    }
  },

  getOwnerById: async (id) => {
    if (!id) return null

    const cachedOwner = (get().owners || []).find(o => String(o.id) === String(id))
    if (cachedOwner) return cachedOwner

    try {
      const response = await apiClient.get(`/owners/${id}`)
      const owner = response?.data || response

      if (owner?.id) {
        set(state => ({
          owners: state.owners.some(o => String(o.id) === String(owner.id))
            ? state.owners.map(o => String(o.id) === String(owner.id) ? owner : o)
            : [owner, ...state.owners],
        }))
      }

      return owner || null
    } catch (error) {
      return null
    }
  },

  addOwner: async (ownerData) => {
    set({ isLoading: true })
    try {
      const response = await apiClient.post('/owners', ownerData)
      // Handle {success, data} wrapper from controller
      const owner = response?.data || response
      set(state => ({ owners: [owner, ...state.owners], isLoading: false, refreshOwners: state.refreshOwners + 1 }))
      return owner
    } catch (error) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  updateOwner: async (id, updates) => {
    set({ isLoading: true })
    try {
      const response = await apiClient.put(`/owners/${id}`, updates)
      const owner = response?.data || response
      set(state => ({
        owners: state.owners.map(o => o.id === id ? owner : o),
        isLoading: false,
        refreshOwners: state.refreshOwners + 1,
      }))
      return owner
    } catch (error) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  deleteOwner: async (id) => {
    set({ isLoading: true })
    try {
      await apiClient.delete(`/owners/${id}`)
      set(state => ({
        owners: state.owners.filter(o => String(o.id) !== String(id)),
        isLoading: false,
        refreshOwners: state.refreshOwners + 1,
      }))
    } catch (error) {
      set({ error: error.message, isLoading: false })
      throw error
    }
  },

  linkOwnerToProject: async (ownerId, projectId) => {
    try {
      const response = await apiClient.post(`/owners/${ownerId}/link-project`, { project_id: projectId })
      const owner = response?.data || response
      if (owner?.id) {
        set(state => ({
          owners: state.owners.map(o => String(o.id) === String(ownerId) ? owner : o),
        }))
      }
      return owner
    } catch (error) {
      throw error
    }
  },

  unlinkOwnerFromProject: async (ownerId, projectId) => {
    try {
      const response = await apiClient.delete(`/owners/${ownerId}/unlink-project/${projectId}`)
      const owner = response?.data || response
      if (owner?.id) {
        set(state => ({
          owners: state.owners.map(o => String(o.id) === String(ownerId) ? owner : o),
        }))
      }
      return owner
    } catch (error) {
      throw error
    }
  },
}))
