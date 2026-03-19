import React, { useState, useEffect, useRef } from 'react'
import { Building2 } from 'lucide-react'

/**
 * Normalizes a logo URL to ensure it's a full absolute URL.
 * Handles relative paths, missing protocol, or backend-relative storage URLs.
 */
function normalizeLogoUrl(url) {
    if (!url || typeof url !== 'string') return null

    // Already a data URL — use as-is
    if (url.startsWith('data:')) return url

    // Already an absolute URL
    if (url.startsWith('http://') || url.startsWith('https://')) return url

    // Relative path like "/storage/listings/xxx.jpg" — prefix with backend URL
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://real-estate-managment.test'
    const cleanBase = backendUrl.replace(/\/+$/, '')
    const cleanPath = url.startsWith('/') ? url : '/' + url
    return `${cleanBase}${cleanPath}`
}

/**
 * Shared contract logo component used across all contract paper types.
 * - Normalizes the logo URL for consistent loading
 * - Converts to base64 data URL on load for PDF/print reliability
 * - Falls back to a Building2 icon if the image fails to load
 */
export default function ContractLogo({ logoUrl, className = '' }) {
    const [src, setSrc] = useState(null)
    const [isLoading, setIsLoading] = useState(true)
    const [failed, setFailed] = useState(false)
    const imgRef = useRef(null)

    const normalized = normalizeLogoUrl(logoUrl)

    useEffect(() => {
        if (!normalized) {
            setFailed(true)
            setIsLoading(false)
            return
        }

        // If it's already a data URL, use directly
        if (normalized.startsWith('data:')) {
            setSrc(normalized)
            setFailed(false)
            setIsLoading(false)
            return
        }

        // Try to load and convert to base64 for PDF/print reliability
        setIsLoading(true)
        setFailed(false)

        const img = new Image()
        img.crossOrigin = 'anonymous'
        
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas')
                canvas.width = img.naturalWidth
                canvas.height = img.naturalHeight
                const ctx = canvas.getContext('2d')
                ctx.drawImage(img, 0, 0)
                const dataUrl = canvas.toDataURL('image/png')
                setSrc(dataUrl)
                setIsLoading(false)
            } catch (err) {
                console.warn('Failed to convert logo to base64, using original URL:', err)
                // Canvas tainted by CORS — use the original URL as fallback
                setSrc(normalized)
                setIsLoading(false)
            }
        }
        
        img.onerror = () => {
            console.error('Failed to load logo image:', normalized)
            setFailed(true)
            setIsLoading(false)
        }
        
        img.src = normalized
    }, [normalized])

    if (failed || !normalized) {
        return (
            <div className={`contract-logo-container ${className}`}>
                <Building2 className="w-12 h-12 text-gray-300" />
            </div>
        )
    }

    // Show loading placeholder while converting to base64
    if (isLoading || !src) {
        return (
            <div className={`contract-logo-container ${className}`}>
                <div className="w-12 h-12 text-gray-400 flex items-center justify-center">
                    <Building2 className="w-10 h-10 opacity-30 animate-pulse" />
                </div>
            </div>
        )
    }

    return (
        <div className={`contract-logo-container ${className}`}>
            <img
                ref={imgRef}
                src={src}
                alt=""
                className="w-full h-full object-contain"
                onError={() => setFailed(true)}
            />
        </div>
    )
}
 