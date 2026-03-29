'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, Plus, User, Phone, X, Check } from 'lucide-react'
import { useOwnerStore } from '../lib/data'

/**
 * OwnerSearchSelect
 * -----------------
 * A searchable dropdown for selecting an existing owner profile
 * or quickly creating a new one inline.
 *
 * Props:
 *   value        – { id, name, phone } | null
 *   onChange     – (owner | null) => void
 *   t            – translation function
 *   required     – bool (default false)
 *   placeholder  – string override
 */
export default function OwnerSearchSelect({ value, onChange, t, required = false, placeholder }) {
  const { searchOwners, addOwner } = useOwnerStore()

  const [query, setQuery]             = useState('')
  const [results, setResults]         = useState([])
  const [open, setOpen]               = useState(false)
  const [busy, setBusy]               = useState(false)
  const [showCreate, setShowCreate]   = useState(false)
  const [newOwner, setNewOwner]       = useState({ name: '', phone: '' })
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
      const data = await searchOwners(q)
      setResults(data)
    } finally {
      setBusy(false)
    }
  }, [searchOwners])

  const handleQueryChange = (e) => {
    const q = e.target.value
    setQuery(q)
    setOpen(true)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => doSearch(q), 280)
  }

  const handleSelect = (owner) => {
    onChange(owner)
    setQuery(owner.name)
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
    if (!newOwner.name.trim()) { setCreateError(t ? t('errors.nameRequired') : 'Name required'); return }
    setCreateError('')
    setBusy(true)
    try {
      const created = await addOwner({ name: newOwner.name.trim(), phone: newOwner.phone.trim() || undefined })
      handleSelect(created)
      setShowCreate(false)
      setNewOwner({ name: '', phone: '' })
    } catch (err) {
      setCreateError(err?.response?.data?.message || (t ? t('errors.serverError') : 'Server error'))
    } finally {
      setBusy(false)
    }
  }

  // When a value is passed from outside (e.g. edit form load), sync query display
  useEffect(() => {
    if (value?.name && query !== value.name) {
      setQuery(value.name)
    }
    if (!value && query) {
      // don't auto-clear query on external null — user may still be typing
    }
  }, [value])

  const displayPlaceholder = placeholder || (t ? t('forms.searchOwner') : 'Search owner by name or phone…')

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

      {/* Selected owner info badge */}
      {value && (
        <div className="mt-1.5 flex items-center gap-2 px-3 py-1.5 bg-primary/5 border border-primary/15 rounded-lg text-xs">
          <User size={12} className="text-primary shrink-0" />
          <span className="font-semibold text-gray-800">{value.name}</span>
          {value.phone && (
            <>
              <Phone size={11} className="text-gray-400 shrink-0" />
              <span className="text-gray-500">{value.phone}</span>
            </>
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
              {t ? t('messages.noOwnersFound') : 'No owners found'}
            </div>
          )}

          {!busy && results.map(owner => (
            <button
              key={owner.id}
              type="button"
              onMouseDown={() => handleSelect(owner)}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 transition-colors text-start"
            >
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <User size={13} className="text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{owner.name}</p>
                {owner.phone && <p className="text-xs text-gray-500">{owner.phone}</p>}
              </div>
            </button>
          ))}

          {/* Create new owner */}
          {!showCreate ? (
            <button
              type="button"
              onMouseDown={() => { setShowCreate(true); setOpen(true) }}
              className="w-full flex items-center gap-2 px-3 py-2.5 border-t border-gray-100 text-primary hover:bg-primary/5 transition-colors text-xs font-semibold"
            >
              <Plus size={14} />
              {t ? t('actions.createNewOwner') : 'Create new owner'}
            </button>
          ) : (
            <form onSubmit={handleCreateSubmit} className="p-3 border-t border-gray-100 space-y-2">
              <p className="text-xs font-bold text-gray-700 mb-1">{t ? t('actions.createNewOwner') : 'New Owner'}</p>
              <input
                type="text"
                value={newOwner.name}
                onChange={e => setNewOwner(p => ({ ...p, name: e.target.value }))}
                placeholder={t ? t('forms.ownerName') : 'Owner name *'}
                className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                autoFocus
                required
              />
              <input
                type="text"
                value={newOwner.phone}
                onChange={e => setNewOwner(p => ({ ...p, phone: e.target.value }))}
                placeholder={t ? t('forms.ownerPhone') : 'Phone (optional)'}
                className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
              {createError && <p className="text-xs text-red-600">{createError}</p>}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 py-1.5 bg-primary text-white text-xs font-bold rounded-lg hover:bg-primary-600 transition-colors disabled:opacity-50"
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
