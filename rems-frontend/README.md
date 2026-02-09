# REMS Frontend - Real Estate Management System

A premium, luxury real estate website frontend built with Next.js 14, TailwindCSS, and Framer Motion.

## 🚀 Features

- **Modern Design**: Dark navy theme with amber/gold accents
- **Responsive**: Mobile-first, works on all devices
- **Animated**: Smooth Framer Motion animations throughout
- **Interactive Map**: Property markers with animated popups
- **Favorites System**: Save properties with localStorage
- **Filter Panel**: Filter by type, price, city, status
- **Property Details**: Image carousel, tabs, and contact form

## 📁 Project Structure

```
rems-frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with Navbar/Footer
│   │   ├── page.tsx            # Home page
│   │   ├── properties/
│   │   │   ├── page.tsx        # Properties list with filters
│   │   │   └── [id]/page.tsx   # Property details
│   │   ├── map/page.tsx        # Interactive map
│   │   ├── favorites/page.tsx  # Saved properties
│   │   ├── about/page.tsx      # About us
│   │   └── contact/page.tsx    # Contact form
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Navbar.tsx      # Navigation with language switcher
│   │   │   └── Footer.tsx      # Footer with links
│   │   ├── property/
│   │   │   ├── PropertyCard.tsx    # Property card component
│   │   │   ├── PropertyCarousel.tsx # Image carousel
│   │   │   └── FilterPanel.tsx     # Slide-in filters
│   │   └── ui/
│   │       ├── Button.tsx      # Styled button variants
│   │       └── Toast.tsx       # Toast notifications
│   └── lib/
│       ├── types.ts            # TypeScript interfaces
│       ├── data.ts             # Mock property data
│       └── useFavorites.ts     # Favorites hook
├── package.json
├── tailwind.config.ts
├── next.config.js
└── tsconfig.json
```

## 🎨 Color Palette

| Element | Color | Hex |
|---------|-------|-----|
| Primary | Navy Blue | #1E3A8A |
| Accent | Amber/Gold | #F59E0B |
| Background | Dark Navy | #0F172A |
| Card Background | Light Navy | #1E293B |
| Text | Light Gray | #F3F4F6 |
| Success | Green | #10B981 |
| Danger | Red | #EF4444 |

## 🛠️ Installation

1. Navigate to the project folder:
```bash
cd rems-frontend
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📦 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: TailwindCSS
- **Animations**: Framer Motion
- **Icons**: Heroicons
- **State**: React hooks + localStorage

## 🗺️ Pages

1. **Home**: Hero section, featured properties, stats, CTA
2. **Properties**: Grid/list view with filters
3. **Property Details**: Carousel, tabs (Overview/Amenities/Location)
4. **Map**: Interactive map with property markers
5. **Favorites**: Saved properties
6. **About**: Company info, values, team
7. **Contact**: Contact form and info

## ✨ Animations

- Page transitions: fade + slide-up
- Property cards: scale + shadow on hover
- Filter panel: slide-in from right
- Carousel: drag/swipe with spring physics
- Buttons: scale on hover/tap
- Toast notifications: slide + fade

## 📱 Responsive Breakpoints

- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

---

Built with ❤️ for REMS
