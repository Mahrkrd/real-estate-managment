'use client'
import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import { useClientStore } from '../../lib/data'

export default function Page() {
  const clients = useClientStore(s => s.clients)
  const importFromContracts = useClientStore(s => s.importFromContracts)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return clients
    return clients.filter(c => (c.name || '').toLowerCase().includes(q) || (c.phone || '').toLowerCase().includes(q))
  }, [clients, query])

  const handleImport = () => {
    try {
      const raw = localStorage.getItem('contracts_v1') || localStorage.getItem('contracts')
      const contracts = raw ? JSON.parse(raw) : []
      importFromContracts(contracts)
      alert('Imported ' + (contracts.length || 0) + ' contracts')
    } catch (e) {
      console.error(e)
      alert('Failed to import contracts')
    }
  }

  return (
    <div className="p-4 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">Client Profiles</h1>
        <div className="space-x-2">
          <button onClick={handleImport} className="px-3 py-1 bg-blue-600 text-white rounded">Import Contracts</button>
        </div>
      </div>

      <div className="mb-4">
        <input aria-label="Search clients" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name or phone" className="w-full p-2 border rounded" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(client => (
          <div key={client.id} className="border rounded p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-medium text-lg">{client.name || '—'}</div>
                <div className="text-sm text-gray-600">{client.phone}</div>
              </div>
              <div className="text-right">
                <div className="text-sm">Purchases</div>
                <div className="font-semibold text-xl">{(client.purchases || []).length}</div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <Link href={`/client-profile/${encodeURIComponent(client.id)}`} className="text-sm text-blue-600">View Profile</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
