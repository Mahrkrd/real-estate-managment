# Product Requirements Document (PRD)
## Private Local Real Estate Office System

### Overview
A private internal system for real estate offices inspired by Fast Aqar (Duhok style). This is NOT a public marketplace but an internal tool used exclusively within one real estate office to manage and display properties (houses, villas, lands).

### Core Requirements

#### 🔐 Authentication System
- **Single Login Page**: `/login`
- **User Roles**: 
  - `super_admin`: Full system access
  - `admin`: Limited access to own content
- **No Registration**: No public/guest access
- **Protected Routes**: All pages require authentication

#### 👨‍💼 User Permissions
- **Super Admin**:
  - View and manage all admins
  - View ALL property listings
  - View ALL map markers
  - Full system control
  
- **Admin**:
  - Create/post ONLY their own listings
  - Add ONLY their own map markers
  - View only their own content

#### 📱 Pages Structure (Minimal Files)
- `pages/login.jsx` - Authentication page
- `pages/dashboard.jsx` - Main dashboard overview
- `pages/map.jsx` - Interactive property map
- `pages/listings.jsx` - Property listings grid
- `pages/admins.jsx` - User management (Super Admin only)

**Rule**: All logic contained within these pages. No extra folders/services/hooks.

#### 🎨 Design & Color Scheme
- **Primary Color**: Deep Blue (#1E40AF) - sidebar, header, buttons
- **Secondary/Accent**: Red (#EF4444) - map markers, alerts, CTA buttons
- **Background**: Light Gray (#F9FAFB)
- **Cards/Popups**: White (#FFFFFF)
- **Text**: Dark Gray (#111827)
- **Map Markers**: Red (Admin properties), Blue (Super Admin properties)
- **Typography**: Sans-serif (Inter, Poppins, or Roboto)
- **UI Elements**: rounded-2xl, shadow-lg, hover effects

#### 🗺️ Map Functionality
- **Technology**: Leaflet.js + OpenStreetMap tiles
- **Markers**: Red circle markers for properties
- **Clustering**: Marker clustering for performance
- **Zoom Controls**: Smooth zoom functionality
- **Marker Popups**: Complete property details on click
  - Property image
  - Owner name & phone
  - Price and area size
  - Coordinates (lat/lng)
  - Year built
  - Property type (House/Villa/Building)
  - Room details (total rooms, bedrooms, bathrooms)
  - Floors and facing direction
  - Status (Sale/Rent)

#### 📋 Add Property Workflow
1. Admin clicks on map location
2. Marker appears automatically
3. Modern modal/panel opens
4. Admin enters all property data
5. Save → marker persists, property added, listing auto-created

#### 🏠 Listings Page
- Property cards in Fast Aqar style
- Super Admin sees all properties
- Admin sees only own properties
- Card click → zoom to map location / open popup
- Auto-sync with map markers

#### 👥 Admin Management
- Super Admin exclusive access
- Table view showing:
  - Admin name
  - Email address
  - Role
  - Total listings count

### Technical Implementation

#### 🛠️ Technology Stack
- **Frontend**: Next.js 14+ with App Router
- **Styling**: TailwindCSS
- **Maps**: Leaflet.js with React-Leaflet
- **State Management**: React Context API or Zustand
- **Authentication**: JWT or session-based
- **Responsive**: Mobile and tablet friendly

#### 📁 Project Structure
```
src/
  app/
    login/
      page.jsx
    dashboard/
      page.jsx
    map/
      page.jsx
    listings/
      page.jsx
    admins/
      page.jsx
    layout.jsx
    globals.css
  components/
    Sidebar.jsx
    TopBar.jsx
  lib/
    auth.js
    data.js
```

### User Experience Goals
- **Clean & Professional**: Minimal, modern interface
- **Touch-Friendly**: Optimized for mobile/tablet use
- **Fast Performance**: Smooth interactions and fast loading
- **Intuitive Navigation**: Clear sidebar navigation
- **Responsive Design**: Works on all device sizes

### Success Metrics
- Easy property addition via map interface
- Quick property browsing and search
- Efficient admin workflow
- Minimal learning curve for office staff
- Reliable property data management

### Future Considerations
- Property search and filtering
- Export functionality for reports
- Property image galleries
- Advanced property analytics
- Integration with external real estate APIs

---

**Target Audience**: Real estate office staff and administrators
**Primary Use Case**: Internal property management and visualization
**Development Priority**: Simplicity, reliability, and ease of use