import { create } from 'zustand'
import { useAdminStore } from './data'

// Load persisted mock users if available (dev-only mock auth)
let storedMockUsers = []
try {
  if (typeof window !== 'undefined') {
    const raw = localStorage.getItem('mock-users')
    if (raw) storedMockUsers = JSON.parse(raw)
  }
} catch (e) {
  console.error('Failed to parse mock-users from localStorage', e)
}

// Default mock users
const defaultMockUsers = [
  {
    id: 1,
    name: 'Super Admin',
    email: 'super@realestate.com',
    password: 'admin123',
    role: 'super_admin',
    createdAt: '2024-01-01'
  },
  {
    id: 2,
    name: 'Admin User',
    email: 'admin@realestate.com',
    password: 'admin123',
    role: 'admin',
    createdAt: '2024-01-05'
  }
]

const mockUsers = (storedMockUsers && storedMockUsers.length > 0) ? storedMockUsers : defaultMockUsers

export const useAuthStore = create(
  (set, get) => ({
    user: null,
    isLoading: false,
    error: null,
    isHydrated: false,

    // Initialize from localStorage - CRITICAL: Must complete before any routing
    hydrate: () => {
      if (typeof window === 'undefined') {
        set({ isHydrated: true })
        return
      }

      try {
        const storedUser = localStorage.getItem('auth-user')
        if (storedUser) {
          const user = JSON.parse(storedUser)
          // Validate user structure
          if (user && user.id && user.email && user.role) {
            set({ user, isHydrated: true })
            return
          }
        }
      } catch (e) {
        console.error('Failed to load stored user:', e)
        localStorage.removeItem('auth-user')
      }

      set({ isHydrated: true })
    },

    login: async (email, password) => {
      set({ isLoading: true, error: null })

      try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 800))
        // First check persisted mock users
        let users = mockUsers
        try {
          const raw = localStorage.getItem('mock-users')
          if (raw) users = JSON.parse(raw)
        } catch (e) {
          // ignore
        }

        const user = users.find(u => u.email === email && u.password === password)

        if (!user) {
          throw new Error('Invalid email or password')
        }

        // Remove password from user object
        const { password: _, ...userWithoutPassword } = user

        // Link with useAdminStore to get permissions for admins
        const adminStore = useAdminStore.getState()
        const adminData = adminStore.admins.find(a => a.email === email)
        if (adminData) {
          if (adminData.permissions) {
            userWithoutPassword.permissions = adminData.permissions
          }
          userWithoutPassword.systemLanguage = adminData.systemLanguage || 'en'
          userWithoutPassword.contractLanguage = adminData.contractLanguage || 'en'

          // Automatically set system language for the admin
          const langStore = (await import('./data')).useLanguageStore.getState()
          if (userWithoutPassword.systemLanguage) {
            langStore.setLanguage(userWithoutPassword.systemLanguage)
          }
        } else if (userWithoutPassword.role === 'super_admin') {
          // Grant full permissions to super admin
          userWithoutPassword.permissions = {
            pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
            actions: { create_contracts: true, edit_contracts: true, hide_contracts: true, delete_listings: true, view_only: false },
            systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
            contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
          }
          userWithoutPassword.systemLanguage = 'en'
          userWithoutPassword.contractLanguage = 'en'
        }

        // Save to localStorage
        if (typeof window !== 'undefined') {
          localStorage.setItem('auth-user', JSON.stringify(userWithoutPassword))
        }

        set({ user: userWithoutPassword, isLoading: false })
        return { success: true }
      } catch (error) {
        set({ error: error.message, isLoading: false })
        return { error: error.message }
      }
    },

    logout: () => {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth-user')
      }
      set({ user: null, error: null })
      // In real app, also call API to invalidate token
    },

    checkAuth: () => {
      // In real app, verify token with backend
      const state = get()
      if (state.user) {
        // Token is valid, user remains logged in
        return true
      }
      return false
    },

    clearError: () => set({ error: null }),

    // Check if user has required role for page access
    hasRole: (requiredRole) => {
      const state = get()
      if (!state.user) return false

      // Super admin can access everything
      if (state.user.role === 'super_admin') return true

      // Check if user has exact role or is super admin
      if (Array.isArray(requiredRole)) {
        return requiredRole.includes(state.user.role)
      }
      return state.user.role === requiredRole
    },

    // Check if user is Super Admin
    isSuperAdmin: () => {
      const state = get()
      return state.user?.role === 'super_admin'
    },

    // Check if user is Admin
    isAdmin: () => {
      const state = get()
      return state.user?.role === 'admin'
    },

    // Check specific permission
    can: (action) => {
      const state = get()
      if (!state.user) return false
      if (state.user.role === 'super_admin') return true
      return state.user.permissions?.actions?.[action] === true
    },

    // Check page access
    canSee: (page) => {
      const state = get()
      if (!state.user) return false
      if (state.user.role === 'super_admin') return true
      return state.user.permissions?.pages?.[page] === true
    },

    // Check language access (System)
    canUseLanguage: (lang) => {
      const state = get()
      if (!state.user) return false
      if (state.user.role === 'super_admin') return true
      return state.user.permissions?.systemLanguages?.[lang] === true
    },

    // Check language access (Contract Paper)
    canUseContractLanguage: (lang) => {
      const state = get()
      if (!state.user) return false
      if (state.user.role === 'super_admin') return true
      return state.user.permissions?.contractLanguages?.[lang] === true
    },

    // Add a local admin to mock users (dev fallback) and persist
    addLocalAdmin: ({ name, email, password, systemLanguage, contractLanguage, permissions }) => {
      const newAdmin = {
        id: Date.now(),
        name,
        email,
        password,
        role: 'admin',
        systemLanguage: systemLanguage || 'en',
        contractLanguage: contractLanguage || 'en',
        permissions: permissions || {
          pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
          actions: { create_contracts: true, edit_contracts: true, hide_contracts: true, delete_listings: false, view_only: false },
          systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
          contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
        },
        createdAt: new Date().toISOString().split('T')[0]
      }

      try {
        const raw = localStorage.getItem('mock-users')
        const list = raw ? JSON.parse(raw) : mockUsers.slice()
        list.push(newAdmin)
        localStorage.setItem('mock-users', JSON.stringify(list))
      } catch (e) {
        // Fallback: push to in-memory mockUsers
        try { mockUsers.push(newAdmin) } catch (e) { }
      }

      return newAdmin
    },

    // Helper to find a local user by email
    findLocalUserByEmail: (email) => {
      try {
        const raw = localStorage.getItem('mock-users')
        const list = raw ? JSON.parse(raw) : mockUsers
        return list.find(u => u.email === email)
      } catch (e) {
        return mockUsers.find(u => u.email === email)
      }
    }
  })
)