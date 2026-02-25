'use client'

import React from 'react'
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react'
import { useRouter } from 'next/navigation'

const AccessDenied = ({ pageName = 'this section' }) => {
    const router = useRouter()

    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in duration-500">
            <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6 shadow-xl shadow-red-100/50">
                <ShieldAlert size={48} className="text-red-600" />
            </div>

            <h1 className="text-3xl font-bold text-gray-900 mb-2">Access Denied</h1>
            <p className="text-gray-600 max-w-md mb-8">
                Oops! It looks like you don't have permission to access <span className="font-bold text-red-600 font-mono italic">{pageName}</span>.
                Please contact your System Administrator to request access.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
                <button
                    onClick={() => router.back()}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all shadow-sm"
                >
                    <ArrowLeft size={18} />
                    Go Back
                </button>

                <button
                    onClick={() => router.push('/dashboard')}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary-600 transition-all shadow-lg shadow-primary/20"
                >
                    <Home size={18} />
                    Return Dashboard
                </button>
            </div>

            <div className="mt-12 pt-8 border-t border-gray-100 w-full max-w-xs">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    Security Protocol 403-B
                </div>
            </div>
        </div>
    )
}

export default AccessDenied
