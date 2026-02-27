import { create } from 'zustand'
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

// Mock property data with multiple images
const mockProperties = [
  {
    id: 1,
    title: 'Luxury Modern Villa - Downtown Duhok',
    type: 'Villa',
    status: 'Sale',
    price: 350000,
    area: 400,
    areaNumber: 'A-1001',
    rooms: 6,
    bedrooms: 4,
    bathrooms: 3,
    floors: 2,
    yearBuilt: 2022,
    facing: 'North',
    city: 'Downtown Duhok',
    lat: 36.8676,
    lng: 43.0059,
    description: 'Stunning modern villa with panoramic views, spacious gardens, and premium finishes. Perfect for families seeking luxury and comfort.',
    ownerName: 'Ahmad Hassan Al-Rasheed',
    ownerPhone: '+964 750 123 4567',
    images: [
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600',
      'https://images.unsplash.com/photo-1570129477492-45c003cedd07?w=600',
      'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=600',
      'https://images.unsplash.com/photo-1600566753086-00c9c2b0b358?w=600',
      'https://images.unsplash.com/photo-1576941089067-e96d80dd4d10?w=600',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600',
      'https://images.unsplash.com/photo-1600607688969-4e11a41bf1bf?w=600',
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600'
    ],
    addedBy: 2,
    dateAdded: '2024-01-15'
  },
  {
    id: 2,
    title: 'Spacious Family Home - University Area',
    type: 'House',
    status: 'Rent',
    price: 1200,
    area: 250,
    areaNumber: 'B-2005',
    rooms: 5,
    bedrooms: 3,
    bathrooms: 2,
    floors: 1,
    yearBuilt: 2019,
    facing: 'South',
    city: 'University District',
    lat: 36.8542,
    lng: 43.0189,
    description: 'Well-maintained family home near university with excellent amenities, secure surroundings, and modern utilities. Ideal for expat families.',
    ownerName: 'Sara Mohammed Abdullah',
    ownerPhone: '+964 751 987 6543',
    images: [
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600',
      'https://images.unsplash.com/photo-1570129477492-45c003cedd07?w=600',
      'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=600',
      'https://images.unsplash.com/photo-1600566753086-00c9c2b0b358?w=600',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600',
      'https://images.unsplash.com/photo-1576941089067-e96d80dd4d10?w=600',
      'https://images.unsplash.com/photo-1600607688969-4e11a41bf1bf?w=600'
    ],
    addedBy: 2,
    dateAdded: '2024-01-20'
  },
  {
    id: 3,
    title: 'Premium Apartment Complex - Downtown',
    type: 'Apartment',
    status: 'Sale',
    price: 280000,
    area: 180,
    areaNumber: 'C-3010',
    rooms: 4,
    bedrooms: 2,
    bathrooms: 2,
    floors: 5,
    yearBuilt: 2021,
    facing: 'East',
    city: 'Downtown Duhok',
    lat: 36.8690,
    lng: 43.0045,
    description: 'Modern apartment in upscale complex with 24-hour security, parking, gym, and rooftop lounge. Close to shopping and dining.',
    ownerName: 'Mohammed Ali Hassan',
    ownerPhone: '+964 750 555 6666',
    images: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600',
      'https://images.unsplash.com/photo-1512917774080-9a485dc8d008?w=600',
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600',
      'https://images.unsplash.com/photo-1496307653316-b0dbc20e27b3?w=600',
      'https://images.unsplash.com/photo-1543959588470-64cb83e1b8a7?w=600',
      'https://images.unsplash.com/photo-1519052537078-e6302a4968d4?w=600',
      'https://images.unsplash.com/photo-1554995207-c18360217e41?w=600',
      'https://images.unsplash.com/photo-1520932057778-2f9fcc77af5d?w=600',
      'https://images.unsplash.com/photo-1515263487990-61b07816b324?w=600',
      'https://images.unsplash.com/photo-1536155365196-11520cea8e98?w=600'
    ],
    addedBy: 2,
    dateAdded: '2024-01-25'
  },
  {
    id: 4,
    title: 'Prime Commercial Building - Akre',
    type: 'Building',
    status: 'Sale',
    price: 450000,
    area: 600,
    areaNumber: 'D-4001',
    rooms: 12,
    bedrooms: 0,
    bathrooms: 4,
    floors: 4,
    yearBuilt: 2020,
    facing: 'North',
    city: 'Akre',
    lat: 36.7265,
    lng: 43.4394,
    description: 'Multi-story commercial building with retail outlets, offices, and parking. High foot traffic area with excellent ROI potential.',
    ownerName: 'Hassan Ibrahim Mahmoud',
    ownerPhone: '+964 751 222 3333',
    images: [
      'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600',
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600',
      'https://images.unsplash.com/photo-1486323534023-a419a2a475cc?w=600',
      'https://images.unsplash.com/photo-1486406146850-481cad720f4f?w=600',
      'https://images.unsplash.com/photo-1486323534034-3c57f3cf498e?w=600',
      'https://images.unsplash.com/photo-1486403391857-5d4a4e31aa59?w=600',
      'https://images.unsplash.com/photo-1486323534049-1a91e9d457da?w=600',
      'https://images.unsplash.com/photo-1486323533589-6a40adc60433?w=600',
      'https://images.unsplash.com/photo-1486323534019-a14f6abb26ea?w=600',
      'https://images.unsplash.com/photo-1486323533522-36de0f3baba6?w=600'
    ],
    addedBy: 2,
    dateAdded: '2024-02-01'
  },
  {
    id: 5,
    title: 'Development Land - University District',
    type: 'Land',
    status: 'Sale',
    price: 175000,
    area: 800,
    areaNumber: 'E-5002',
    rooms: 0,
    bedrooms: 0,
    bathrooms: 0,
    floors: 0,
    yearBuilt: null,
    facing: 'West',
    city: 'University District',
    lat: 36.8560,
    lng: 43.0170,
    description: 'Large vacant land ideal for residential or commercial development. Close to university with high appreciation potential.',
    ownerName: 'Fatima Omar Mohammed',
    ownerPhone: '+964 750 999 8888',
    images: [
      'https://images.unsplash.com/photo-1500382017468-7049ead1998e?w=600',
      'https://images.unsplash.com/photo-1625246333195-78d9c38ad576?w=600',
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600',
      'https://images.unsplash.com/photo-1500595046891-716986d342d7?w=600',
      'https://images.unsplash.com/photo-1500603720222-65db513eee2b?w=600',
      'https://images.unsplash.com/photo-1500451993987-c71033394307?w=600',
      'https://images.unsplash.com/photo-1500451333852-f4d14326834d?w=600',
      'https://images.unsplash.com/photo-1500451993987-531573787d49?w=600',
      'https://images.unsplash.com/photo-1500403320340-351cc3c3dd0c?w=600',
      'https://images.unsplash.com/photo-1500320315663-c8bb62b63360?w=600'
    ],
    addedBy: 2,
    dateAdded: '2024-02-05'
  },
  {
    id: 6,
    title: 'Boutique Hotel Building - Zakho',
    type: 'Building',
    status: 'Sale',
    price: 520000,
    area: 1200,
    areaNumber: 'F-6003',
    rooms: 30,
    bedrooms: 0,
    bathrooms: 20,
    floors: 6,
    yearBuilt: 2018,
    facing: 'South',
    city: 'Zakho',
    lat: 37.1024,
    lng: 42.7077,
    description: 'Fully operational boutique hotel with restaurant, bar, spa, and event spaces. Strong rental income with tourism growth potential.',
    ownerName: 'Rashid Hassan Saleh',
    ownerPhone: '+964 751 777 6666',
    images: [
      'https://images.unsplash.com/photo-1562832135-14a3bdc3d612?w=600',
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600',
      'https://images.unsplash.com/photo-1564078309130-c8e74ad4d970?w=600',
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600',
      'https://images.unsplash.com/photo-1631049535286-40d1c5514ffa?w=600',
      'https://images.unsplash.com/photo-1631049534406-cfda655dc267?w=600',
      'https://images.unsplash.com/photo-1566615419606-52b61eea2bde?w=600',
      'https://images.unsplash.com/photo-1560448204-e02f11cb3801?w=600',
      'https://images.unsplash.com/photo-1566605274945-5115f9b39752?w=600',
      'https://images.unsplash.com/photo-1565182999555-2dd203b0f112?w=600'
    ],
    addedBy: 2,
    dateAdded: '2024-02-10'
  },
  {
    id: 7,
    title: 'Mountain View Villa - Amedi',
    type: 'Villa',
    status: 'Sale',
    price: 380000,
    area: 450,
    areaNumber: 'G-7004',
    rooms: 7,
    bedrooms: 4,
    bathrooms: 3,
    floors: 2,
    yearBuilt: 2021,
    facing: 'North',
    city: 'Amedi',
    lat: 36.8942,
    lng: 43.6854,
    description: 'Spectacular villa with breathtaking mountain views, infinity pool, terraced gardens, and smart home automation throughout.',
    ownerName: 'Ahmed Rashid Omar',
    ownerPhone: '+964 750 444 5555',
    images: [
      'https://images.unsplash.com/photo-1570129477492-45c003cedd07?w=600',
      'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=600',
      'https://images.unsplash.com/photo-1600566753086-00c9c2b0b358?w=600',
      'https://images.unsplash.com/photo-1576941089067-e96d80dd4d10?w=600',
      'https://images.unsplash.com/photo-1600607688969-4e11a41bf1bf?w=600',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600',
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600'
    ],
    addedBy: 2,
    dateAdded: '2024-02-15'
  },
  {
    id: 8,
    title: 'Spacious Rental House - Downtown Duhok',
    type: 'House',
    status: 'Rent',
    price: 1500,
    area: 300,
    areaNumber: 'H-8005',
    rooms: 5,
    bedrooms: 3,
    bathrooms: 2,
    floors: 1,
    yearBuilt: 2017,
    facing: 'East',
    city: 'Downtown Duhok',
    lat: 36.8705,
    lng: 43.0025,
    description: 'Large family home in premium location with garden, garage, and all modern conveniences. Perfect for discerning tenants.',
    ownerName: 'Leila Ahmed Ibrahim',
    ownerPhone: '+964 751 333 4444',
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600',
      'https://images.unsplash.com/photo-1570129477492-45c003cedd07?w=600',
      'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=600',
      'https://images.unsplash.com/photo-1600566753086-00c9c2b0b358?w=600',
      'https://images.unsplash.com/photo-1576941089067-e96d80dd4d10?w=600',
      'https://images.unsplash.com/photo-1600607688969-4e11a41bf1bf?w=600',
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600'
    ],
    addedBy: 2,
    dateAdded: '2024-02-18'
  },
  {
    id: 9,
    title: 'Gated Community Estate - Akre',
    type: 'Villa',
    status: 'Sale',
    price: 410000,
    area: 500,
    areaNumber: 'I-9006',
    rooms: 8,
    bedrooms: 5,
    bathrooms: 4,
    floors: 2,
    yearBuilt: 2022,
    facing: 'South',
    city: 'Akre',
    lat: 36.7280,
    lng: 43.4410,
    description: 'Exclusive gated villa with private security, community amenities, championship golf course access, and tennis courts nearby.',
    ownerName: 'Omar Karim Abdullah',
    ownerPhone: '+964 750 555 6666',
    images: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600',
      'https://images.unsplash.com/photo-1570129477492-45c003cedd07?w=600',
      'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=600',
      'https://images.unsplash.com/photo-1600566753086-00c9c2b0b358?w=600',
      'https://images.unsplash.com/photo-1576941089067-e96d80dd4d10?w=600',
      'https://images.unsplash.com/photo-1600607688969-4e11a41bf1bf?w=600',
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600',
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600'
    ],
    addedBy: 2,
    dateAdded: '2024-02-20'
  },
  {
    id: 10,
    title: 'Modern Studio Apartments - University Area',
    type: 'Apartment',
    status: 'Rent',
    price: 650,
    area: 120,
    areaNumber: 'J-10007',
    rooms: 2,
    bedrooms: 1,
    bathrooms: 1,
    floors: 3,
    yearBuilt: 2020,
    facing: 'West',
    city: 'University District',
    lat: 36.8520,
    lng: 43.0210,
    description: 'Furnished studio apartment ideal for students and young professionals. Walking distance to university, shops, and restaurants.',
    ownerName: 'Noor Majid Hassan',
    ownerPhone: '+964 750 666 7777',
    images: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600',
      'https://images.unsplash.com/photo-1512917774080-9a485dc8d008?w=600',
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600',
      'https://images.unsplash.com/photo-1496307653316-b0dbc20e27b3?w=600',
      'https://images.unsplash.com/photo-1543959588470-64cb83e1b8a7?w=600',
      'https://images.unsplash.com/photo-1519052537078-e6302a4968d4?w=600',
      'https://images.unsplash.com/photo-1554995207-c18360217e41?w=600',
      'https://images.unsplash.com/photo-1520932057778-2f9fcc77af5d?w=600',
      'https://images.unsplash.com/photo-1515263487990-61b07816b324?w=600',
      'https://images.unsplash.com/photo-1536155365196-11520cea8e98?w=600'
    ],
    addedBy: 2,
    dateAdded: '2024-02-25'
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
        // Property already has an archive entry — append owner history,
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

// Helper function for contracts localStorage
const getInitialContracts = () => {
  if (typeof window === 'undefined') return []
  const stored = localStorage.getItem('contractStore_contracts')
  try {
    return stored ? JSON.parse(stored) : []
  } catch (e) {
    console.error('Failed to load contracts:', e)
    return []
  }
}

export const useContractStore = create((set, get) => ({
  contracts: getInitialContracts(),

  // Generate the next sequential contract number PER USER.
  // Rules:
  //   - Each user has their own independent counter starting from 1.
  //   - The counter is LIFETIME — it never resets, even when the year changes.
  //   - Only the year PREFIX in the display changes to reflect the current device year.
  //   - Example: User A → ژ.2026-1, ژ.2026-2, then ژ.2027-3 (counter continues, year prefix updates)
  //   - User B starts independently from ژ.2026-1 regardless of User A's count.
  getNextContractNumber: (userId) => {
    if (!userId) return 1
    const contracts = get().contracts

    // Find all contracts previously created by this specific user
    const userContracts = contracts.filter(c => String(c.createdBy) === String(userId))

    // If no contracts, start at 1
    if (userContracts.length === 0) {
      return 1
    }

    // Find all active numbers to ensure a truly continuous sequence with no gaps
    const activeNumbers = userContracts
      .filter(c => c.status !== 'hidden')
      .map(c => parseInt(c.contractNumber, 10))
      .filter(num => !isNaN(num))
      .sort((a, b) => a - b)

    // Find first available number starting from 1
    let nextNum = 1
    for (let i = 0; i < activeNumbers.length; i++) {
      if (activeNumbers[i] === nextNum) {
        nextNum++
      } else if (activeNumbers[i] > nextNum) {
        break // Found a gap!
      }
    }
    return nextNum
  },



  // Add a new contract
  addContract: (contractData, userId) => {
    // Auto-generate number if not provided or if it's a new main contract
    const contractNumber = contractData.contractNumber || get().getNextContractNumber(userId)

    // Create contract object
    const newContract = {
      id: Date.now(),
      contractNumber,
      // contract `type` (defaults to 'sale')
      type: contractData.type || 'sale',
      contractStep: contractData.contractStep || 1,
      ...contractData,
      createdBy: userId,
      createdAt: new Date().toISOString(),
      dateAdded: new Date().toISOString().split('T')[0],
      clientId: null
    }

    // Ensure client exists and link contract to client (by clientId or phone)
    try {
      if (typeof useClientStore !== 'undefined' && useClientStore && useClientStore.getState) {
        const cs = useClientStore.getState()

        // Try explicit clientId (could be phone or id), then fall back to phone fields
        let client = null
        const clientIdRaw = contractData.clientId || contractData.clientPhone || contractData.phone || ''
        if (clientIdRaw) {
          // get by id first
          client = cs.clients.find(c => String(c.id) === String(clientIdRaw)) || cs.getClientByPhone(clientIdRaw)
        }

        // If still no client, try buyerPhone
        if (!client) {
          const phoneRaw = (contractData.buyerPhone || '')
          const phone = phoneRaw ? String(phoneRaw) : ''
          if (phone) client = cs.getClientByPhone(phone)
        }

        // If still not found, create new client if we have any phone/id
        if (!client) {
          const phoneCreate = clientIdRaw || (contractData.buyerPhone || '')
          if (phoneCreate) {
            client = cs.addClient({ name: contractData.buyerName || contractData.clientName || '', phone: phoneCreate })
          }
        }

        if (client && client.id) {
          newContract.clientId = client.id
          // Link established. No need to duplicate contract data into client.purchases.
          // UIS now read directly from useContractStore based on clientId.
        }
      }
    } catch (e) {
      console.error('Failed to link contract to client:', e)
    }

    // Save contract (with clientId if available)
    set(state => {
      const updatedContracts = [...state.contracts, newContract]
      saveToLocalStorage('contractStore_contracts', updatedContracts)
      return { contracts: updatedContracts }
    })

    return newContract
  },

  // Update an existing contract
  updateContract: (contractId, updates) => {
    set(state => {
      const updatedContracts = state.contracts.map(contract =>
        String(contract.id) === String(contractId) ? { ...contract, ...updates, updatedAt: new Date().toISOString() } : contract
      )
      saveToLocalStorage('contractStore_contracts', updatedContracts)
      return { contracts: updatedContracts }
    })
  },

  // Copy/Duplicate an entire contract group
  copyContractGroup: (contractId, userId) => {
    let newRecord = null
    set(state => {
      const original = state.contracts.find(c => c.id === contractId)
      if (!original) return state

      const nextNumber = state.getNextContractNumber(userId)
      const newId = Date.now()

      newRecord = {
        ...original,
        id: newId,
        contractNumber: nextNumber,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: userId,
        // The nested financeContract is copied naturally as part of the object
      }

      const updatedContracts = [...state.contracts, newRecord]
      saveToLocalStorage('contractStore_contracts', updatedContracts)
      return { contracts: updatedContracts }
    })
    return newRecord
  },

  // Permanently Hide a contract (ONLY allowed for the absolute latest active contract)
  permanentlyHideContract: (contractId, userId) => {
    const { contracts } = get()

    // 1. Find the target contract
    const target = contracts.find(c => String(c.id) === String(contractId))
    if (!target) return { success: false, message: 'Contract not found' }

    // 2. Security Check: Only the latest active contract can be hidden
    // We check against the user's specific sequence
    const userContracts = contracts.filter(c => String(c.createdBy) === String(target.createdBy) && c.status !== 'hidden')
    const maxActiveNum = Math.max(...userContracts.map(c => parseInt(c.contractNumber, 10) || 0), 0)

    if (parseInt(target.contractNumber, 10) < maxActiveNum) {
      return { success: false, message: 'Only the most recent contract can be hidden.' }
    }

    set(state => {
      const updatedContracts = state.contracts.map(contract =>
        String(contract.id) === String(contractId)
          ? { ...contract, status: 'hidden', updatedAt: new Date().toISOString() }
          : contract
      )
      saveToLocalStorage('contractStore_contracts', updatedContracts)
      return { contracts: updatedContracts }
    })

    return { success: true }
  },

  // Get contracts for user (role-based)
  getContracts: (user, includeHidden = false) => {
    const { contracts } = get()
    if (!user) return []

    // Only filter if includeHidden is false
    const baseContracts = includeHidden ? contracts : contracts.filter(c => c.status !== 'hidden')

    // Super admin sees all requested base contracts
    if (user.role === 'super_admin') {
      return baseContracts
    }

    // Admin sees only their own requested base contracts
    return baseContracts.filter(contract => contract.createdBy === user.id)
  },

  // Get contract by ID
  getContractById: (contractId) => {
    const { contracts } = get()
    return contracts.find(contract => contract.id === contractId)
  },

  // Search contracts by multiple criteria
  searchContracts: (user, searchQuery, filters = {}) => {
    let results = get().getContracts(user, filters.includeHidden)

    const query = searchQuery?.toLowerCase().trim()

    if (query) {
      results = results.filter(contract => {
        const sellerName = contract.sellerName?.toLowerCase() || ''
        const sellerPhone = contract.sellerPhone?.toLowerCase() || ''
        const buyerName = contract.buyerName?.toLowerCase() || ''
        const buyerPhone = contract.buyerPhone?.toLowerCase() || ''
        const propertyTitle = contract.propertyTitle?.toLowerCase() || ''
        const contractNumber = contract.contractNumber?.toLowerCase() || ''

        return sellerName.includes(query) ||
          sellerPhone.includes(query) ||
          buyerName.includes(query) ||
          buyerPhone.includes(query) ||
          propertyTitle.includes(query) ||
          contractNumber.includes(query)
      })
    }

    // Filter by date range
    if (filters.startDate) {
      results = results.filter(contract =>
        new Date(contract.contractDate) >= new Date(filters.startDate)
      )
    }

    if (filters.endDate) {
      results = results.filter(contract =>
        new Date(contract.contractDate) <= new Date(filters.endDate)
      )
    }

    // Filter by specific date
    if (filters.date) {
      results = results.filter(contract =>
        contract.contractDate === filters.date
      )
    }

    return results
  },

  // Get contract count for user
  getContractCount: (user) => {
    if (!user) return 0
    return get().getContracts(user).length
  },

  // Get total sale value of all contracts
  getTotalContractValue: (user) => {
    const contracts = get().getContracts(user)
    return contracts.reduce((total, contract) => total + (parseFloat(contract.salePrice) || 0), 0)
  }
}))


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
      status: 'active',
      systemLanguage: 'en',
      contractLanguage: 'en',
      permissions: {
        pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
        actions: { create_contracts: true, edit_contracts: true, hide_contracts: true, delete_listings: true, view_only: false },
        systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
        contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
      }
    },
    {
      id: 2,
      name: 'Admin User',
      email: 'admin@realestate.com',
      role: 'admin',
      totalListings: 7,
      dateJoined: '2024-01-02',
      status: 'active',
      systemLanguage: 'en',
      contractLanguage: 'en',
      permissions: {
        pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
        actions: { create_contracts: true, edit_contracts: true, hide_contracts: true, delete_listings: true, view_only: false },
        systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
        contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
      }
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
      status: 'active',
      systemLanguage: adminData.systemLanguage || 'en',
      contractLanguage: adminData.contractLanguage || 'en',
      permissions: adminData.permissions || {
        pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
        actions: { create_contracts: true, edit_contracts: true, hide_contracts: true, delete_listings: false, view_only: false },
        systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
        contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
      }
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

// Client profiles store: keyed by normalized phone number
export const useClientStore = create((set, get) => {
  const getInitialClients = () => {
    if (typeof window === 'undefined') return []
    const raw = localStorage.getItem('clients_v1')
    return raw ? JSON.parse(raw) : []
  }

  const saveClients = (clients) => {
    if (typeof window === 'undefined') return
    localStorage.setItem('clients_v1', JSON.stringify(clients))
  }

  const normalizePhone = (phone = '') => {
    return String(phone).replace(/[^0-9+]/g, '')
  }

  return {
    clients: getInitialClients(),

    getAllClients: () => get().clients,

    getClientByPhone: (phone) => {
      const p = normalizePhone(phone)
      return get().clients.find(c => normalizePhone(c.phone) === p)
    },

    addClient: (client) => {
      const phone = normalizePhone(client.phone || client.id || '')
      if (!phone) return null

      let added = null
      set(state => {
        const exists = state.clients.find(c => normalizePhone(c.phone) === phone)
        if (exists) {
          added = exists
          return state
        }

        const activeNumbers = state.clients.map(c => parseInt(c.clientNumber, 10)).filter(num => !isNaN(num)).sort((a, b) => a - b)
        let nextId = 1
        for (let i = 0; i < activeNumbers.length; i++) {
          if (activeNumbers[i] === nextId) nextId++
          else if (activeNumbers[i] > nextId) break
        }

        const newClient = {
          id: phone,
          clientNumber: nextId,
          name: client.name || '',
          phone,
          address: client.address || '',
          notes: client.notes || '',
          purchases: client.purchases || []
        }

        const next = [...state.clients, newClient]
        saveClients(next)
        added = newClient
        return { clients: next }
      })

      return added
    },

    addPurchaseToClient: (phone, purchase) => {
      const p = normalizePhone(phone)
      if (!p) return

      set(state => {
        const clients = [...state.clients]
        let client = clients.find(c => normalizePhone(c.phone) === p)
        if (!client) {
          const activeNumbers = clients.map(c => parseInt(c.clientNumber, 10)).filter(num => !isNaN(num)).sort((a, b) => a - b)
          let nextId = 1
          for (let i = 0; i < activeNumbers.length; i++) {
            if (activeNumbers[i] === nextId) nextId++
            else if (activeNumbers[i] > nextId) break
          }
          client = { id: p, clientNumber: nextId, name: (purchase.clientName || ''), phone: p, purchases: [] }
          clients.push(client)
        }

        client.purchases = [...(client.purchases || []), purchase]

        const next = clients.map(c => (c.id === client.id ? client : c))
        saveClients(next)
        return { clients: next }
      })
    },

    importFromContracts: (contracts) => {
      if (!Array.isArray(contracts)) return
      contracts.forEach(contract => {
        const phone = normalizePhone(contract.buyerPhone || contract.clientPhone || contract.phone || '')
        if (!phone) return

        const purchase = {
          propertyId: contract.propertyId || (contract.property && contract.property.id) || null,
          propertyTitle: contract.propertyTitle || (contract.property && contract.property.title) || '',
          finalPrice: contract.finalPrice || contract.price || null,
          date: contract.date || contract.createdAt || new Date().toISOString(),
          contractId: contract.id || null,
          contractPdf: contract.contractPdf || null
        }

        get().addPurchaseToClient(phone, purchase)
      })
    },

    // Clear all clients (SUPER ADMIN ONLY)
  }
})
