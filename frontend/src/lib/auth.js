import { create } from 'zustand'
import { useAdminStore } from './data'
import { apiClient } from './api'

export const useAuthStore = create(
  (set, get) => ({
    user: null,
    isLoading: false,
    error: null,
    isHydrated: false,

    hydrate: () => {
      if (typeof window === 'undefined') {
        set({ isHydrated: true })
        return
      }

      try {
        const storedUser = localStorage.getItem('auth-user')
        const token = localStorage.getItem('auth-token')

        if (storedUser && token) {
          const user = JSON.parse(storedUser)
          
          // Ensure delete_contracts permission exists (may be missing in old cached data)
          if (user.permissions?.actions && !('delete_contracts' in user.permissions.actions)) {
            user.permissions.actions.delete_contracts = (user.role !== 'super_admin')
            localStorage.setItem('auth-user', JSON.stringify(user))
          }
          
          set({ user, isHydrated: true })
        } else {
          set({ isHydrated: true })
        }
      } catch (e) {
        console.error('Failed to load stored user:', e)
        localStorage.removeItem('auth-user')
        localStorage.removeItem('auth-token')
        set({ isHydrated: true })
      }
    },

    login: async (email, password) => {
      set({ isLoading: true, error: null })
      try {
        // Fetch CSRF cookie for session-based auth
        await fetch('/sanctum/csrf-cookie', {
          method: 'GET',
          credentials: 'include',
        });

        const response = await apiClient.post('/login', { email, password });
        const { user, token } = response;

        // Ensure user has permissions object (if it's missing from DB)
        if (!user.permissions) {
          if (user.role === 'super_admin') {
            user.permissions = {
              pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
              actions: { create_contracts: true, edit_contracts: true, delete_listings: true, delete_contracts: false, view_only: false },
              systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
              contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
            }
          } else {
            user.permissions = {
              pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
              actions: { create_contracts: true, edit_contracts: true, delete_listings: false, delete_contracts: true, view_only: false },
              systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
              contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
            }
          }
        }

        if (typeof window !== 'undefined') {
          localStorage.setItem('auth-user', JSON.stringify(user))
          localStorage.setItem('auth-token', token)
        }

        set({ user, isLoading: false })
        return { success: true }
      } catch (error) {
        set({ error: error.message, isLoading: false })
        return { error: error.message }
      }
    },

    logout: async () => {
      try {
        await apiClient.post('/logout');
      } catch (e) {
        console.error('Logout API failed:', e);
      }

      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth-user')
        localStorage.removeItem('auth-token')
      }
      set({ user: null, error: null })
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
      // delete_contracts must always check the actual permission value (no role bypass)
      if (action === 'delete_contracts') {
        return state.user.permissions?.actions?.delete_contracts === true
      }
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
    }
  })
)