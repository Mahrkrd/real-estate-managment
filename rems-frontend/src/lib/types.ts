export interface Property {
  id: string
  title: string
  description: string
  price: number
  type: 'House' | 'Villa' | 'Apartment' | 'Building' | 'Land'
  status: 'sale' | 'rent'
  city: string
  address: string
  bedrooms: number
  bathrooms: number
  area: number
  floors?: number
  yearBuilt: number
  direction?: string
  amenities: string[]
  images: string[]
  coordinates: {
    lat: number
    lng: number
  }
  featured?: boolean
  createdAt: string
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
