import { create } from 'zustand'

// Mock users data - Private system for Super Admin + Admin only
const mockUsers = [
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
        
        const user = mockUsers.find(u => u.email === email && u.password === password)
        
        if (!user) {
          throw new Error('Invalid email or password')
        }

        // Remove password from user object
        const { password: _, ...userWithoutPassword } = user
        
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
    }
  })
)