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

          // Backfill any missing action permissions that may not exist in old cached sessions
          if (user.permissions?.actions) {
            const actions = user.permissions.actions
            if (!('delete_contracts' in actions)) actions.delete_contracts = (user.role !== 'super_admin')
            if (!('restore_listings' in actions)) actions.restore_listings = true
            if (!('create_listings' in actions)) actions.create_listings = true
            if (!('edit_listings' in actions)) actions.edit_listings = true
            if (!('view_only' in actions)) actions.view_only = false
            localStorage.setItem('auth-user', JSON.stringify(user))
          }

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

        // Ensure user has permissions object (if it's missing from DB)
        if (!user.permissions) {
          if (user.role === 'super_admin') {
            user.permissions = {
              pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true, admins: true, trash: true },
              actions: { create_listings: true, edit_listings: true, delete_listings: true, create_contracts: true, edit_contracts: true, delete_contracts: false, restore_listings: true, view_only: false },
              systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
              contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
            }
          } else {
            user.permissions = {
              pages: { dashboard: true, listings: true, map: true, contracts: true, archive: true, clients: true, favorites: true },
              actions: { create_listings: true, edit_listings: true, delete_listings: false, create_contracts: true, edit_contracts: true, delete_contracts: true, restore_listings: true, view_only: false },
              systemLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true },
              contractLanguages: { badini: true, sorani: true, ar: true, en: true, tr: true }
            }
          }
        } else {
          // Backfill missing action permissions in existing session
          if (user.permissions.actions) {
            const a = user.permissions.actions
            if (!('restore_listings' in a)) a.restore_listings = true
            if (!('create_listings' in a)) a.create_listings = true
            if (!('edit_listings' in a)) a.edit_listings = true
            if (!('view_only' in a)) a.view_only = false
          }
        }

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

    // Check specific permission (action)
    can: (action) => {
      const state = get()
      if (!state.user) return false

      // delete_contracts must ALWAYS check the actual permission value (no super_admin bypass)
      // This is by design: only regular admins can delete contracts as an audit safeguard
      if (action === 'delete_contracts') {
        return state.user.permissions?.actions?.delete_contracts === true
      }

      // Super Admin bypasses all other permission checks
      if (state.user.role === 'super_admin') return true

      // If admin is set to view_only, block all write actions
      if (state.user.permissions?.actions?.view_only === true) {
        const readOnlyActions = ['view_only'] // The only "action" readable in view_only mode
        if (!readOnlyActions.includes(action)) return false
      }

      return state.user.permissions?.actions?.[action] === true
    },

    // Convenience helper: returns true if admin can perform ANY write operation
    canWrite: () => {
      const state = get()
      if (!state.user) return false
      if (state.user.role === 'super_admin') return true
      return state.user.permissions?.actions?.view_only !== true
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