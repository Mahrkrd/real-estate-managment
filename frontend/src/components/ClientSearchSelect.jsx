'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, Plus, User, Phone, X, Check } from 'lucide-react'
import { apiClient } from '../lib/api'
import { useClientStore } from '../lib/data'

/**
 * ClientSearchSelect
 * ------------------
 * A searchable dropdown for selecting an existing client profile
 * or quickly creating a new one inline.
 *
 * Props:
 *   value        – { id, name, phone, client_number } | null
 *   onChange     – (client | null) => void
 *   t            – translation function
 *   required     – bool (default false)
 *   placeholder  – string override
 */
export default function ClientSearchSelect({ value, onChange, t, required = false, placeholder }) {
  const { addClient } = useClientStore()

  const [query, setQuery]             = useState('')
  const [results, setResults]         = useState([])
  const [open, setOpen]               = useState(false)
  const [busy, setBusy]               = useState(false)
  const [showCreate, setShowCreate]   = useState(false)
  const [newClient, setNewClient]     = useState({ name: '', phone: '' })
  const [createError, setCreateError] = useState('')

  const inputRef    = useRef(null)
  const dropdownRef = useRef(null)
  const debounceRef = useRef(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target) &&
        inputRef.current   && !inputRef.current.contains(e.target)
      ) {
        setOpen(false)
        setShowCreate(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const doSearch = useCallback(async (q) => {
    if (!q.trim()) { setResults([]); return }
    setBusy(true)
    try {
      const response = await apiClient.get('/clients', { params: { search: q, per_page: 20 } })
      setResults(Array.isArray(response) ? response : (response.data || []))
    } finally {
      setBusy(false)
    }
  }, [])

  const handleQueryChange = (e) => {
    const q = e.target.value
    setQuery(q)
    setOpen(true)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => doSearch(q), 280)
  }

  const handleSelect = (client) => {
    onChange(client)
    setQuery(client.name)
    setOpen(false)
    setShowCreate(false)
  }

  const handleClear = () => {
    onChange(null)
    setQuery('')
    setResults([])
    setOpen(false)
    inputRef.current?.focus()
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    if (!newClient.name.trim()) { setCreateError(t ? t('errors.nameRequired') : 'Name required'); return }
    if (!newClient.phone.trim()) { setCreateError(t ? t('errors.phoneRequired') : 'Phone required'); return }
    setCreateError('')
    setBusy(true)
    try {
      const created = await addClient({ name: newClient.name.trim(), phone: newClient.phone.trim() })
      handleSelect(created)
      setShowCreate(false)
      setNewClient({ name: '', phone: '' })
    } catch (err) {
      const msg = err?.response?.data?.errors?.phone?.[0] || err?.response?.data?.message || (t ? t('errors.serverError') : 'Server error')
      setCreateError(msg)
    } finally {
      setBusy(false)
    }
  }

  // Sync query display when a value is passed from outside (e.g. edit form load)
  useEffect(() => {
    if (value?.name && query !== value.name) {
      setQuery(value.name)
    }
  }, [value])

  const displayPlaceholder = placeholder || (t ? t('forms.searchClient') : 'Search client by name or phone…')

  return (
    <div className="relative">
      {/* Search input row */}
      <div className="relative flex items-center">
        <Search size={15} className="absolute start-3 text-gray-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleQueryChange}
          onFocus={() => { if (query) setOpen(true) }}
          placeholder={displayPlaceholder}
          className="w-full ps-9 pe-8 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
          required={required && !value}
          autoComplete="off"
        />
        {value && (
          <button type="button" onClick={handleClear} className="absolute end-2.5 text-gray-400 hover:text-red-500 transition-colors">
            <X size={14} />
          </button>
        )}
        {value && !open && (
          <Check size={14} className="absolute end-7 text-emerald-500 pointer-events-none" />
        )}
      </div>

      {/* Selected client info badge */}
      {value && (
        <div className="mt-1.5 flex items-center gap-2 px-3 py-1.5 bg-blue-50 border border-blue-100 rounded-lg text-xs">
          <User size={12} className="text-blue-500 shrink-0" />
          <span className="font-semibold text-gray-800">{value.name}</span>
          {value.phone && (
            <>
              <Phone size={11} className="text-gray-400 shrink-0" />
              <span className="text-gray-500">{value.phone}</span>
            </>
          )}
          {value.client_number && (
            <span className="ms-auto text-gray-400">#{value.client_number}</span>
          )}
        </div>
      )}

      {/* Dropdown */}
      {open && (
        <div
          ref={dropdownRef}
          className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden"
        >
          {busy && (
            <div className="flex justify-center py-4">
              <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
          )}

          {!busy && results.length === 0 && query.trim() && (
            <div className="px-3 py-2.5 text-xs text-gray-500">
              {t ? t('messages.noClientsFound') : 'No clients found'}
            </div>
          )}

          {!busy && results.map(client => (
            <button
              key={client.id}
              type="button"
              onMouseDown={() => handleSelect(client)}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 transition-colors text-start"
            >
              <div className="w-7 h-7 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                <User size={13} className="text-blue-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900 truncate">{client.name}</p>
                {client.phone && <p className="text-xs text-gray-500">{client.phone}</p>}
              </div>
              {client.client_number && (
                <span className="text-xs text-gray-400 shrink-0">#{client.client_number}</span>
              )}
            </button>
          ))}

          {/* Create new client */}
          {!showCreate ? (
            <button
              type="button"
              onMouseDown={() => { setShowCreate(true); setOpen(true) }}
              className="w-full flex items-center gap-2 px-3 py-2.5 border-t border-gray-100 text-blue-600 hover:bg-blue-50 transition-colors text-xs font-semibold"
            >
              <Plus size={14} />
              {t ? t('actions.createNewClient') : 'Create new client'}
            </button>
          ) : (
            <form onSubmit={handleCreateSubmit} className="p-3 border-t border-gray-100 space-y-2">
              <p className="text-xs font-bold text-gray-700 mb-1">{t ? t('actions.createNewClient') : 'New Client'}</p>
              <input
                type="text"
                value={newClient.name}
                onChange={e => setNewClient(p => ({ ...p, name: e.target.value }))}
                placeholder={t ? t('forms.clientName') : 'Client name *'}
                className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                autoFocus
                required
              />
              <input
                type="text"
                value={newClient.phone}
                onChange={e => setNewClient(p => ({ ...p, phone: e.target.value }))}
                placeholder={t ? t('forms.clientPhone') : 'Phone *'}
                className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                required
              />
              {createError && <p className="text-xs text-red-600">{createError}</p>}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {busy ? '…' : (t ? t('actions.save') : 'Save')}
                </button>
                <button
                  type="button"
                  onMouseDown={() => setShowCreate(false)}
                  className="px-3 py-1.5 text-xs text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {t ? t('actions.cancel') : 'Cancel'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
