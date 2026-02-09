# Real Estate Office Management System - Frontend

A private real estate office management system built with Next.js 14, TailwindCSS, and Leaflet maps. This system is designed for internal use within real estate offices to manage property listings and interactive maps.

## 🚀 Features

### Authentication & Authorization
- **Secure Login System**: Role-based authentication with Super Admin and Admin roles
- **Protected Routes**: All pages require authentication
- **Permission Control**: 
  - Super Admin: Full system access, manage all properties and admins
  - Admin: Manage only their own properties and listings

### Interactive Map System
- **Leaflet.js Integration**: Interactive maps with OpenStreetMap tiles
- **Click-to-Add Properties**: Admins can click on the map to add new properties
- **Property Markers**: Red circle markers showing property locations
- **Detailed Popups**: Complete property information in map popups
- **Real-time Updates**: Properties sync automatically between map and listings

### Property Management
- **Comprehensive Property Data**: 
  - Basic info (title, type, status, price, area)
  - Property details (rooms, bedrooms, bathrooms, floors)
  - Owner information (name, phone)
  - Location data (coordinates, facing direction)
  - Construction details (year built)
- **Property Types**: House, Villa, Building, Land
- **Status Options**: For Sale, For Rent

### Modern Interface
- **Fast Aqar Style Design**: Inspired by popular real estate platforms
- **Responsive Design**: Mobile and tablet friendly
- **Color Scheme**:
  - Primary: Deep Blue (#1E40AF)
  - Accent: Red (#EF4444)  
  - Background: Light Gray (#F9FAFB)
- **Smooth Animations**: Hover effects and transitions

### Data Management
- **Property Listings**: Grid and list view options
- **Search & Filter**: Find properties by title, owner, type, status, price range
- **Admin Management**: Super Admin can manage administrator accounts
- **Statistics Dashboard**: Property counts, values, and admin metrics

## 🛠️ Technology Stack

- **Frontend Framework**: Next.js 14 with App Router
- **Styling**: TailwindCSS for responsive design
- **Maps**: Leaflet.js with React-Leaflet
- **State Management**: Zustand for lightweight state management
- **Icons**: Lucide React for modern iconography
- **Authentication**: JWT-based authentication (mock implementation)

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn package manager

### Setup Instructions

1. **Navigate to the frontend directory**:
   ```bash
   cd frontend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   # or
   yarn dev
   ```

4. **Open your browser**:
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🔑 Demo Credentials

### Super Admin
- **Email**: super@realestate.com  
- **Password**: admin123
- **Access**: Full system control, manage all properties and admins

### Admin  
- **Email**: admin@realestate.com
- **Password**: admin123  
- **Access**: Manage own properties only

## 📱 Usage Guide

### Getting Started
1. **Login**: Use the demo credentials to access the system
2. **Dashboard**: View overview statistics and recent properties
3. **Map**: Click on the map to add new properties (Admins only)
4. **Listings**: Browse and manage property listings
5. **Admins**: Manage administrator accounts (Super Admin only)

### Adding Properties
1. Go to the **Map** page
2. Click on desired location on the map
3. Fill out the property form in the modal
4. Save to create the property marker and listing

### Managing Properties
- **View Properties**: Use the Listings page to see all properties
- **Search & Filter**: Find specific properties using search and filters
- **View on Map**: Click \"View on Map\" to see property location
- **Delete Properties**: Super Admin and property owners can delete properties

### Admin Management (Super Admin Only)
- **Add Admins**: Create new administrator accounts
- **Edit Admins**: Update admin information and roles
- **Delete Admins**: Remove administrator access
- **View Statistics**: Monitor admin activity and property counts

## 🗂️ Project Structure

```
frontend/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── login/page.jsx     # Authentication page
│   │   ├── dashboard/page.jsx # Main dashboard
│   │   ├── map/page.jsx       # Interactive map
│   │   ├── listings/page.jsx  # Property listings
│   │   ├── admins/page.jsx    # Admin management
│   │   ├── layout.jsx         # Root layout with auth
│   │   ├── page.jsx           # Home redirect
│   │   └── globals.css        # Global styles
│   ├── components/            # Reusable components
│   │   ├── Sidebar.jsx        # Navigation sidebar
│   │   └── TopBar.jsx         # Header component
│   └── lib/                   # Utilities and stores
│       ├── auth.js            # Authentication store
│       └── data.js            # Data management stores
├── package.json               # Dependencies and scripts
├── tailwind.config.js         # TailwindCSS configuration
├── next.config.js             # Next.js configuration
└── README.md                  # This file
```

## 🎨 Design Philosophy

### Minimal & Professional
- Clean interface without unnecessary complexity
- Professional color scheme suitable for business use
- Intuitive navigation with clear visual hierarchy

### Mobile-First Responsive
- Optimized for all screen sizes
- Touch-friendly interface elements
- Collapsible sidebar for mobile devices

### Fast Aqar Inspired
- Property cards with essential information
- Map-centric property discovery
- Quick access to property details

## 🔧 Configuration

### Environment Variables
Create a `.env.local` file for production configurations:
```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_MAP_CENTER_LAT=36.8676
NEXT_PUBLIC_MAP_CENTER_LNG=43.0059
```

### Customization
- **Colors**: Modify `tailwind.config.js` to change the color scheme
- **Map Center**: Update coordinates in map component for different locations
- **Authentication**: Replace mock auth with real backend integration
- **Property Fields**: Add/modify property fields in the data store

## 🚀 Production Deployment

### Build for Production
```bash
npm run build
npm start
```

### Deployment Platforms
- **Vercel**: Optimized for Next.js applications
- **Netlify**: Static site deployment
- **Docker**: Containerized deployment option

## 🤝 Integration with Laravel Backend

This frontend is designed to work with your existing Laravel backend:

1. **API Endpoints**: Replace mock data stores with API calls to Laravel backend
2. **Authentication**: Integrate with Laravel Sanctum or Passport for real authentication
3. **File Uploads**: Connect property images to Laravel storage system
4. **Database**: Sync property and admin data with Laravel models

## 📄 License

Private project for real estate office use. Not intended for public distribution.

## 🆘 Support

For technical support or feature requests, contact the development team.

---

**Built with ❤️ for Private Real Estate Office Management**