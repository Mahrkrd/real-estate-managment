import { Property } from './types'

export const properties: Property[] = [
  {
    id: '1',
    title: 'Luxury Villa in Dream City',
    description: 'Stunning 5-bedroom luxury villa with panoramic views, featuring modern architecture, private pool, landscaped garden, and premium finishes throughout. Perfect for families seeking elegance and comfort.',
    price: 850000,
    type: 'Villa',
    status: 'sale',
    city: 'Erbil',
    address: 'Dream City, 100m Street, Villa 45',
    bedrooms: 5,
    bathrooms: 4,
    area: 450,
    floors: 2,
    yearBuilt: 2022,
    direction: 'South',
    amenities: ['Swimming Pool', 'Garden', 'Garage', 'Security System', 'Central AC', 'Smart Home'],
    images: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800',
      'https://images.unsplash.com/photo-1613977257363-707ba9348227?w=800',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800',
    ],
    coordinates: { lat: 36.191113, lng: 44.009167 },
    featured: true,
    createdAt: '2024-01-15',
  },
  {
    id: '2',
    title: 'Modern Apartment in Italian Village',
    description: 'Contemporary 3-bedroom apartment in the heart of Italian Village. Features open-plan living, floor-to-ceiling windows, modern kitchen, and access to community amenities.',
    price: 2500,
    type: 'Apartment',
    status: 'rent',
    city: 'Erbil',
    address: 'Italian Village, Block B, Apt 12',
    bedrooms: 3,
    bathrooms: 2,
    area: 180,
    floors: 1,
    yearBuilt: 2021,
    direction: 'East',
    amenities: ['Balcony', 'Gym Access', 'Parking', 'Central AC', '24/7 Security'],
    images: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800',
    ],
    coordinates: { lat: 36.208333, lng: 44.015278 },
    featured: true,
    createdAt: '2024-02-01',
  },
  {
    id: '3',
    title: 'Family House in Empire City',
    description: 'Spacious 4-bedroom family house with large backyard, perfect for growing families. Features include modern kitchen, separate living areas, and a 2-car garage.',
    price: 320000,
    type: 'House',
    status: 'sale',
    city: 'Erbil',
    address: 'Empire City, Street 40, House 78',
    bedrooms: 4,
    bathrooms: 3,
    area: 280,
    floors: 2,
    yearBuilt: 2020,
    direction: 'West',
    amenities: ['Backyard', 'Garage', 'Central AC', 'Storage Room'],
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800',
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=800',
      'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?w=800',
    ],
    coordinates: { lat: 36.185556, lng: 44.020833 },
    featured: false,
    createdAt: '2024-01-20',
  },
  {
    id: '4',
    title: 'Premium Building in City Center',
    description: 'Commercial building in prime location with 6 floors, ideal for offices or mixed-use development. Modern infrastructure and high visibility.',
    price: 2500000,
    type: 'Building',
    status: 'sale',
    city: 'Sulaymaniyah',
    address: 'City Center, Main Street',
    bedrooms: 0,
    bathrooms: 12,
    area: 1200,
    floors: 6,
    yearBuilt: 2019,
    direction: 'North',
    amenities: ['Elevator', 'Parking Lot', 'Central AC', 'Fire System', 'Generator'],
    images: [
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800',
      'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800',
      'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800',
    ],
    coordinates: { lat: 35.557778, lng: 45.435833 },
    featured: true,
    createdAt: '2024-01-10',
  },
  {
    id: '5',
    title: 'Cozy Studio in Ankawa',
    description: 'Perfect studio apartment for singles or couples. Fully furnished with modern amenities, located in the vibrant Ankawa district.',
    price: 800,
    type: 'Apartment',
    status: 'rent',
    city: 'Erbil',
    address: 'Ankawa, Street 60, Building 15',
    bedrooms: 1,
    bathrooms: 1,
    area: 65,
    floors: 1,
    yearBuilt: 2023,
    direction: 'South',
    amenities: ['Furnished', 'Balcony', 'Parking', 'Internet'],
    images: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800',
    ],
    coordinates: { lat: 36.222222, lng: 44.008333 },
    featured: false,
    createdAt: '2024-02-10',
  },
  {
    id: '6',
    title: 'Investment Land in Duhok',
    description: 'Prime investment opportunity - 2000 sqm land in developing area of Duhok. Perfect for residential or commercial development.',
    price: 450000,
    type: 'Land',
    status: 'sale',
    city: 'Duhok',
    address: 'Malta District, Plot 234',
    bedrooms: 0,
    bathrooms: 0,
    area: 2000,
    yearBuilt: 0,
    direction: 'North',
    amenities: ['Corner Lot', 'Paved Road Access', 'Utilities Available'],
    images: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
      'https://images.unsplash.com/photo-1628624747186-a941c476b7ef?w=800',
    ],
    coordinates: { lat: 36.867778, lng: 42.950833 },
    featured: false,
    createdAt: '2024-01-25',
  },
  {
    id: '7',
    title: 'Executive Villa in Kirkuk',
    description: 'Prestigious executive villa with premium finishes, private cinema room, and expansive outdoor entertainment area.',
    price: 1200000,
    type: 'Villa',
    status: 'sale',
    city: 'Kirkuk',
    address: 'Rahimawa District, Villa 12',
    bedrooms: 6,
    bathrooms: 5,
    area: 600,
    floors: 3,
    yearBuilt: 2021,
    direction: 'East',
    amenities: ['Swimming Pool', 'Cinema Room', 'Garden', 'Smart Home', 'Security'],
    images: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=800',
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800',
    ],
    coordinates: { lat: 35.468056, lng: 44.391944 },
    featured: true,
    createdAt: '2024-02-05',
  },
  {
    id: '8',
    title: 'Penthouse in Baghdad',
    description: 'Luxurious penthouse with stunning city views, private rooftop terrace, and top-of-the-line finishes throughout.',
    price: 5000,
    type: 'Apartment',
    status: 'rent',
    city: 'Baghdad',
    address: 'Mansour District, Tower A, Floor 20',
    bedrooms: 4,
    bathrooms: 3,
    area: 350,
    floors: 1,
    yearBuilt: 2022,
    direction: 'South',
    amenities: ['Rooftop Terrace', 'Private Elevator', 'Concierge', 'Gym', 'Parking'],
    images: [
      'https://images.unsplash.com/photo-1600607687644-aac4c3eac7f4?w=800',
      'https://images.unsplash.com/photo-1600566752355-35792bedcfea?w=800',
    ],
    coordinates: { lat: 33.312778, lng: 44.361111 },
    featured: true,
    createdAt: '2024-02-12',
  },
]

export function getPropertyById(id: string): Property | undefined {
  return properties.find((p) => p.id === id)
}

export function getFeaturedProperties(): Property[] {
  return properties.filter((p) => p.featured)
}

export function filterProperties(filters: {
  type?: string
  status?: string
  city?: string
  minPrice?: number
  maxPrice?: number
  minArea?: number
  maxArea?: number
}): Property[] {
  return properties.filter((property) => {
    if (filters.type && filters.type !== 'All' && property.type !== filters.type) {
      return false
    }
    if (filters.status && filters.status !== 'All' && property.status !== filters.status.toLowerCase()) {
      return false
    }
    if (filters.city && filters.city !== 'All' && property.city !== filters.city) {
      return false
    }
    if (filters.minPrice && property.price < filters.minPrice) {
      return false
    }
    if (filters.maxPrice && property.price > filters.maxPrice) {
      return false
    }
    if (filters.minArea && property.area < filters.minArea) {
      return false
    }
    if (filters.maxArea && property.area > filters.maxArea) {
      return false
    }
    return true
  })
}
