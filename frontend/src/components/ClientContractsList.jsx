"use client"
import React from 'react'
import { useContractStore, useClientStore } from '../lib/data'
import { useSearchParams, useRouter } from 'next/navigation'

export default function ClientContractsList({ clientId }) {
  const router = useRouter()
  const client = useClientStore(s => s.getClientByPhone(clientId))
  const searchParams = useSearchParams && useSearchParams()
  const filterType = searchParams ? searchParams.get('type') : null

  const contracts = useContractStore(s => s.contracts.filter(c => {
    if (String(c.clientId) !== String(clientId)) return false
    if (filterType) {
      const ct = c.type || c.contractType || 'sale'
      return ct === filterType
    }
    return true
  }))

  if (!client) return <div className="p-6">Client not found.</div>

  // No inline contract view — clicking View should redirect to archive

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="bg-white rounded-2xl shadow p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Contracts for {client.name || client.phone}</h1>
            <div className="text-sm text-gray-600">Total: {contracts.length} contracts</div>
          </div>
          <div>
            <a href={`/clients/${client.id}/contracts/a4`} className="px-3 py-2 bg-emerald-600 text-white rounded">Print All (A4)</a>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow overflow-auto">
        <table className="w-full text-left table-auto">
          <thead>
            <tr className="border-b">
              <th className="p-3">Contract ID</th>
              <th className="p-3">Property</th>
              <th className="p-3">Type</th>
              <th className="p-3">Price</th>
              <th className="p-3">Date</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map(ct => (
              <tr key={ct.id} className="border-b hover:bg-gray-50">
                <td className="p-3 align-top">{ct.id}</td>
                <td className="p-3 align-top">{ct.propertyTitle || ct.propertyId || '—'}</td>
                <td className="p-3 align-top">{ct.type || ct.contractType || (ct.salePrice ? 'Sale' : 'Rent')}</td>
                <td className="p-3 align-top">{ct.salePrice != null ? ct.salePrice : '—'}</td>
                <td className="p-3 align-top">{ct.createdAt ? new Date(ct.createdAt).toLocaleDateString() : '—'}</td>
                <td className="p-3 align-top">{ct.status || 'active'}</td>
                <td className="p-3 align-top">
                  <button onClick={(e) => { e.preventDefault(); router.push(`/contracts-archive?contract=${ct.id}`) }} className="text-sm text-blue-600 underline">View</button>
                </td>
              </tr>
            ))}
            {contracts.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-sm text-gray-600">No contracts for this client.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* Inline view removed — redirects to /contracts-archive on View */}
    </div>
  )
}
