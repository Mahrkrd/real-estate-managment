import { create } from 'zustand'
import { useAdminStore, usePropertyStore } from './data'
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

          set({ user, isHydrated: true })
          // Sync favorites from backend on page reload
          usePropertyStore.getState().loadFavorites(user.id)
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

        if (typeof window !== 'undefined') {
          localStorage.setItem('auth-user', JSON.stringify(user))
          localStorage.setItem('auth-token', token)
        }

        set({ user, isLoading: false })
        // Load favorites from backend after login
        usePropertyStore.getState().loadFavorites(user.id)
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

    updateSettings: async (settingsData) => {
      set({ isLoading: true, error: null })
      try {
        const response = await apiClient.post('/me/settings', settingsData)
        const updatedUser = response.user

        // merge existing permissions correctly with the updated user info
        const currentUser = get().user
        if (currentUser && currentUser.permissions) {
          updatedUser.permissions = currentUser.permissions
        }

        if (typeof window !== 'undefined') {
          localStorage.setItem('auth-user', JSON.stringify(updatedUser))
        }

        set({ user: updatedUser, isLoading: false })
        return { success: true }
      } catch (error) {
        set({ error: error.message, isLoading: false })
        return { error: error.message }
      }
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

    // Check specific permission (action) - all actions allowed (permission system removed)
    can: (action) => {
      const state = get()
      if (!state.user) return false
      return true
    },

    // Convenience helper: returns true if admin can perform ANY write operation
    canWrite: () => {
      const state = get()
      if (!state.user) return false
      return true
    },

    // Check page access - all pages accessible (permission system removed)
    canSee: (page) => {
      const state = get()
      if (!state.user) return false
      return true
    },

    // Check if admin has access to a specific language
    canUseLanguage: (lang) => {
      const state = get()
      if (!state.user) return false
      if (state.user.role === 'super_admin') return true
      const languages = state.user.languages || []
      // If no system languages assigned, default to badini only
      if (languages.length === 0) return lang === 'badini'
      return languages.includes(lang)
    },

    // Check if admin has access to a specific contract language
    canUseContractLanguage: (lang) => {
      const state = get()
      if (!state.user) return false
      if (state.user.role === 'super_admin') return true
      const contractLanguages = state.user.contract_languages || []
      // If no contract languages have been assigned, default to badini only
      if (contractLanguages.length === 0) return lang === 'badini'
      return contractLanguages.includes(lang)
    },

    // Get admin's available system languages
    getLanguages: () => {
      const state = get()
      if (!state.user) return []
      if (state.user.role === 'super_admin') return ['badini', 'ar']
      const langs = state.user.languages || []
      return langs.length > 0 ? langs : ['badini']
    },

    // Get admin's available contract languages
    getContractLanguages: () => {
      const state = get()
      if (!state.user) return []
      if (state.user.role === 'super_admin') return ['badini', 'en', 'ar']
      const langs = state.user.contract_languages || []
      return langs.length > 0 ? langs : ['badini']
    },

    // Get admin's default system language
    getDefaultLanguage: () => {
      const state = get()
      if (!state.user) return 'badini'
      return state.user.default_language || 'badini'
    },

    // Get admin's default contract language
    getDefaultContractLanguage: () => {
      const state = get()
      if (!state.user) return 'badini'
      return state.user.default_contract_language || 'badini'
    }
  })
)