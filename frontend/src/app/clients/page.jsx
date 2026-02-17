 'use client'
import React, { useState, useMemo } from 'react'
import { useClientStore } from '../../lib/data'
import Link from 'next/link'

export default function Page() {
  const clients = useClientStore(s => s.clients)
  const addClient = useClientStore(s => s.addClient)
  const getClientByPhone = useClientStore(s => s.getClientByPhone)

  const [form, setForm] = useState({ name: '', phone: '', address: '', notes: '' })
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return clients
    return clients.filter(c => (c.phone || '').toLowerCase().includes(q) || (c.name || '').toLowerCase().includes(q))
  }, [clients, query])

  const handleChange = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const handleAdd = (e) => {
    e.preventDefault()
    if (!form.phone) {
      alert('Phone is required')
      return
    }

    const existing = getClientByPhone(form.phone)
    if (existing) {
      // update optional fields if empty in store
      alert('Client already exists — opening their profile instead.')
      setForm({ name: '', phone: '', address: '', notes: '' })
      return
    }

    addClient({ name: form.name, phone: form.phone, purchases: [], address: form.address, notes: form.notes })
    setForm({ name: '', phone: '', address: '', notes: '' })
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Client Profile</h1>
      </div>

      <div className="bg-white rounded-2xl shadow p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">Clients</h2>
            <p className="text-sm text-gray-600">Search or add clients quickly</p>
          </div>

          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input value={form.phone} onChange={e => handleChange('phone', e.target.value)} placeholder="Phone (unique)" className="p-2 border rounded" />
            <input value={form.name} onChange={e => handleChange('name', e.target.value)} placeholder="Full name" className="p-2 border rounded" />
            <button type="submit" className="px-4 py-2 bg-primary text-white rounded">Add / Open</button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full text-center text-gray-600">No clients found.</div>
        ) : (
          filtered.map(c => (
            <div key={c.id} className="bg-white rounded-2xl shadow p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-medium text-lg">{c.name || '—'}</div>
                  <div className="text-sm text-gray-600">{c.phone}</div>
                  {c.address && <div className="text-sm text-gray-600 mt-1">{c.address}</div>}
                </div>
                <div className="text-right">
                  <div className="text-sm">Purchases</div>
                  <div className="font-semibold text-xl">{(c.purchases || []).length}</div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between space-x-2">
                <div>
                  <Link href={`/client-profile/${encodeURIComponent(c.id)}`} className="text-sm text-blue-600">View Profile</Link>
                </div>
                <div>
                  <Link href={`/clients/${encodeURIComponent(c.id)}/contracts`} className="text-sm text-primary font-semibold">View Contracts</Link>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
