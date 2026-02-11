'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuthStore } from '../../../../lib/auth'
import { usePropertyStore } from '../../../../lib/data'
import { 
  ArrowLeft, 
  Printer, 
  CheckCircle2,
  Building2,
  Phone,
  User,
  Hash,
  DollarSign,
  FileText,
  MapPin,
  Bed,
  Bath,
  Square
} from 'lucide-react'

export default function SaleContractPage() {
  const router = useRouter()
  const params = useParams()
  const propertyId = params.id
  const contractRef = useRef(null)
  
  const { user } = useAuthStore()
  const { getPropertyById, archiveProperty } = usePropertyStore()
  
  const [property, setProperty] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notFound, setNotFound] = useState(false)
  
  const [contractData, setContractData] = useState({
    // Company Info
    companyName: 'قفیسنگەها مکتب',
    companyOwner: 'بابی یوسفی',
    companyPhone1: '0751 744 7374',
    companyPhone2: '0750 429 5601',
    
    // Contract Info
    contractNumber: '',
    contractDate: new Date().toISOString().split('T')[0],
    
    // Seller Info
    sellerName: '',
    sellerPhone: '',
    
    // Buyer Info
    buyerName: '',
    buyerPhone: '',
    
    // Property Details
    propertyType: 'House',
    houseNumber: '',
    sectorNumber: '',
    sectorName: '',
    parcelNumber: '',
    registrationNumber: '',
    areaDonum: '',
    areaMeter: '',
    chainNumber: '',
    district: '',
    unitType: 'meter',
    
    // Sale Info
    salePrice: '',
    paidAmount: '',
    remainingAmount: '',
    paymentDeadline: '',
    vacateDate: '',
    
    // Additional Terms
    notes: '',
    
    // Contract Term Fields
    guarantor: '',           // Term 4 - کەفل
    commissionPercent: '',   // Term 7 - commission percentage
    witnessDetails: ''       // Term 9 - witness info
  })

  useEffect(() => {
    if (propertyId) {
      const numId = parseInt(propertyId, 10)
      const prop = getPropertyById(numId)
      if (prop) {
        setProperty(prop)
        setNotFound(false)
        setContractData(prev => ({
          ...prev,
          contractNumber: `${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
          sellerName: prop.ownerName || '',
          sellerPhone: prop.ownerPhone || '',
          propertyType: prop.type || 'House',
          houseNumber: prop.areaNumber || '',
          sectorName: prop.city || '',
          areaMeter: prop.area?.toString() || '',
          salePrice: prop.price?.toString() || ''
        }))
      } else {
        setNotFound(true)
      }
    }
  }, [propertyId, getPropertyById])

  const handleInputChange = (field, value) => {
    setContractData(prev => {
      const newData = { ...prev, [field]: value }
      
      // Auto-calculate remaining amount
      if (field === 'salePrice' || field === 'paidAmount') {
        const sale = parseFloat(field === 'salePrice' ? value : newData.salePrice) || 0
        const paid = parseFloat(field === 'paidAmount' ? value : newData.paidAmount) || 0
        newData.remainingAmount = Math.max(0, sale - paid).toString()
      }
      
      return newData
    })
  }

  const handlePrint = () => {
    const printContent = contractRef.current
    const printWindow = window.open('', '_blank')
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ku">
        <head>
          <meta charset="UTF-8">
          <title>هەڵبەستا فروشتن - Sale Contract</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            @page { size: A4; margin: 10mm; }
            body { 
              font-family: 'Segoe UI', Tahoma, sans-serif; 
              direction: rtl;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            ${printStyles}
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `)
    
    printWindow.document.close()
    printWindow.focus()
    
    setTimeout(() => {
      printWindow.print()
      printWindow.close()
    }, 500)
  }

  const handleSubmit = () => {
    if (!contractData.buyerName || !contractData.buyerPhone || !contractData.salePrice) {
      alert('Please fill in all required fields')
      return
    }

    setIsSubmitting(true)
    
    // Archive the property with sale info
    const numId = parseInt(propertyId, 10)
    archiveProperty(
      numId,
      contractData.buyerName,
      contractData.buyerPhone,
      contractData.salePrice
    )
    
    // Navigate to archive/sales page
    setTimeout(() => {
      router.push('/archive')
    }, 500)
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '___________'
    const date = new Date(dateStr)
    return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`
  }

  const formatCurrency = (amount) => {
    if (!amount) return '___________'
    return Number(amount).toLocaleString()
  }

  const isFormValid = contractData.buyerName && 
                       contractData.buyerPhone && 
                       contractData.salePrice && 
                       contractData.paidAmount

  if (notFound) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-red-100 rounded-full">
            <FileText className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Property Not Found</h3>
          <p className="text-gray-500 mb-4">The property you're looking for doesn't exist or has been removed.</p>
          <button
            onClick={() => router.push('/listings')}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Back to Listings
          </button>
        </div>
      </div>
    )
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading property...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => router.back()} 
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Sale Contract - هەڵبەستا فروشتن
                </h1>
                <p className="text-emerald-100 text-sm">
                  {property.title} • ${property.price?.toLocaleString()}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={handlePrint}
                disabled={!isFormValid}
                className="px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span className="hidden sm:inline">Print</span>
              </button>
              <button
                onClick={handleSubmit}
                disabled={!isFormValid || isSubmitting}
                className="px-5 py-2 bg-white text-emerald-700 rounded-lg hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting ? 'Processing...' : 'Complete Sale'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Split Layout */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Left Side - Form */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-5 flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                Contract Details
              </h2>

              {/* Property Preview Card */}
              <div className="bg-gray-50 rounded-xl p-4 mb-6 flex gap-4">
                {property.images?.[0] && (
                  <img 
                    src={property.images[0]} 
                    alt={property.title}
                    className="w-20 h-20 rounded-lg object-cover"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 truncate">{property.title}</h3>
                  <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                    <MapPin size={12} />
                    <span>{property.city}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
                    <span className="flex items-center gap-1"><Bed size={12} /> {property.bedrooms}</span>
                    <span className="flex items-center gap-1"><Bath size={12} /> {property.bathrooms}</span>
                    <span className="flex items-center gap-1"><Square size={12} /> {property.area}m²</span>
                  </div>
                </div>
              </div>

              {/* Contract Info */}
              <div className="space-y-5">
                {/* Company Info */}
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-4 border border-emerald-100">
                  <h4 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    Office Info (زانیاری مەکتەب)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Office Name</label>
                      <input
                        type="text"
                        value={contractData.companyName}
                        onChange={(e) => handleInputChange('companyName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                        dir="rtl"
                        placeholder="قفیسنگەها مکتب"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Owner Name</label>
                      <input
                        type="text"
                        value={contractData.companyOwner}
                        onChange={(e) => handleInputChange('companyOwner', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                        dir="rtl"
                        placeholder="بابی یوسفی"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Phone 1</label>
                      <input
                        type="tel"
                        value={contractData.companyPhone1}
                        onChange={(e) => handleInputChange('companyPhone1', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                        placeholder="0751 744 7374"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Phone 2</label>
                      <input
                        type="tel"
                        value={contractData.companyPhone2}
                        onChange={(e) => handleInputChange('companyPhone2', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                        placeholder="0750 429 5601"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">Contract #</label>
                    <input
                      type="text"
                      value={contractData.contractNumber}
                      onChange={(e) => handleInputChange('contractNumber', e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">Date</label>
                    <input
                      type="date"
                      value={contractData.contractDate}
                      onChange={(e) => handleInputChange('contractDate', e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-sm"
                    />
                  </div>
                </div>

                {/* Seller */}
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                  <h4 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Seller (فروشیار)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Name *</label>
                      <input
                        type="text"
                        value={contractData.sellerName}
                        onChange={(e) => handleInputChange('sellerName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm"
                        placeholder="Seller's name"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
                      <input
                        type="tel"
                        value={contractData.sellerPhone}
                        onChange={(e) => handleInputChange('sellerPhone', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm"
                        placeholder="+964 750 000 0000"
                      />
                    </div>
                  </div>
                </div>

                {/* Buyer */}
                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                  <h4 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Buyer (بکر) *
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Name *</label>
                      <input
                        type="text"
                        value={contractData.buyerName}
                        onChange={(e) => handleInputChange('buyerName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                        placeholder="Buyer's name"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Phone *</label>
                      <input
                        type="tel"
                        value={contractData.buyerPhone}
                        onChange={(e) => handleInputChange('buyerPhone', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                        placeholder="+964 750 000 0000"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Property Details */}
                <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                  <h4 className="text-sm font-semibold text-amber-700 mb-3 flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    Property Details (زانیاری موڵک)
                  </h4>
                  
                  {/* Unit Type Selection */}
                  <div className="flex gap-4 mb-4 bg-white p-3 rounded-lg border border-amber-200">
                    <label className="text-sm font-medium text-gray-700">Unit Type:</label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="unitType"
                        value="donum"
                        checked={contractData.unitType === 'donum'}
                        onChange={(e) => handleInputChange('unitType', e.target.value)}
                        className="w-4 h-4 text-amber-600"
                      />
                      <span className="text-sm">دونەم (Donum)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="unitType"
                        value="nolk"
                        checked={contractData.unitType === 'nolk'}
                        onChange={(e) => handleInputChange('unitType', e.target.value)}
                        className="w-4 h-4 text-amber-600"
                      />
                      <span className="text-sm">نولک (Nolk)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="unitType"
                        value="meter"
                        checked={contractData.unitType === 'meter'}
                        onChange={(e) => handleInputChange('unitType', e.target.value)}
                        className="w-4 h-4 text-amber-600"
                      />
                      <span className="text-sm">مەتر (m²)</span>
                    </label>
                  </div>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Type (جوری)</label>
                      <select
                        value={contractData.propertyType}
                        onChange={(e) => handleInputChange('propertyType', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white text-sm"
                      >
                        <option value="House">House</option>
                        <option value="Villa">Villa</option>
                        <option value="Building">Building</option>
                        <option value="Land">Land</option>
                        <option value="Apartment">Apartment</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">House # (ژ.خانی)</label>
                      <input
                        type="text"
                        value={contractData.houseNumber}
                        onChange={(e) => handleInputChange('houseNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Chain # (زنجیره)</label>
                      <input
                        type="text"
                        value={contractData.chainNumber}
                        onChange={(e) => handleInputChange('chainNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">District (تاخ)</label>
                      <input
                        type="text"
                        value={contractData.district}
                        onChange={(e) => handleInputChange('district', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Parcel # (پارچە)</label>
                      <input
                        type="text"
                        value={contractData.parcelNumber}
                        onChange={(e) => handleInputChange('parcelNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Sector # (ژ.کمرتی)</label>
                      <input
                        type="text"
                        value={contractData.sectorNumber}
                        onChange={(e) => handleInputChange('sectorNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Sector Name (ناڤی کمرتی)</label>
                      <input
                        type="text"
                        value={contractData.sectorName}
                        onChange={(e) => handleInputChange('sectorName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Area (m²)</label>
                      <input
                        type="number"
                        value={contractData.areaMeter}
                        onChange={(e) => handleInputChange('areaMeter', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Payment Details */}
                <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                  <h4 className="text-sm font-semibold text-purple-700 mb-3 flex items-center gap-2">
                    <DollarSign className="w-4 h-4" />
                    Payment (زانیاری پارە)
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Sale Price ($) *</label>
                      <input
                        type="number"
                        value={contractData.salePrice}
                        onChange={(e) => handleInputChange('salePrice', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Paid ($) *</label>
                      <input
                        type="number"
                        value={contractData.paidAmount}
                        onChange={(e) => handleInputChange('paidAmount', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Remaining ($)</label>
                      <input
                        type="number"
                        value={contractData.remainingAmount}
                        readOnly
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-100 text-gray-600 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Pay Deadline</label>
                      <input
                        type="date"
                        value={contractData.paymentDeadline}
                        onChange={(e) => handleInputChange('paymentDeadline', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                  </div>
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Vacate Date (ژڤانی ڤالاکرنا)</label>
                    <input
                      type="date"
                      value={contractData.vacateDate}
                      onChange={(e) => handleInputChange('vacateDate', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                    />
                  </div>
                </div>

                {/* Contract Term Fields - For dotted lines in contract */}
                <div className="bg-rose-50 rounded-xl p-4 border border-rose-100">
                  <h4 className="text-sm font-semibold text-rose-700 mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Contract Terms (مەرجێن هەڵبەستی)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Guarantor (کەفل) - Term 4</label>
                      <input
                        type="text"
                        value={contractData.guarantor}
                        onChange={(e) => handleInputChange('guarantor', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="Guarantor name..."
                        dir="rtl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Commission % (ژ سەدی) - Term 7</label>
                      <input
                        type="text"
                        value={contractData.commissionPercent}
                        onChange={(e) => handleInputChange('commissionPercent', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="e.g. 2%"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Witness Info (دیدان ماری) - Term 9</label>
                      <input
                        type="text"
                        value={contractData.witnessDetails}
                        onChange={(e) => handleInputChange('witnessDetails', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="Witness details..."
                        dir="rtl"
                      />
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1.5">Additional Notes (تیبینی)</label>
                  <textarea
                    value={contractData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none resize-none text-sm"
                    placeholder="Any additional terms..."
                    dir="rtl"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Preview */}
          <div className="lg:sticky lg:top-6 lg:self-start">
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-6 py-3 border-b flex items-center justify-between">
                <h2 className="font-semibold text-gray-700 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  Contract Preview
                </h2>
                <span className="text-xs text-gray-500">Live Preview</span>
              </div>
              
              <div className="p-4 max-h-[calc(100vh-200px)] overflow-y-auto">
                {/* Contract Preview - Matching Image Design */}
                <div ref={contractRef} className="contract-preview bg-white border border-gray-300 overflow-hidden" style={{ fontFamily: 'Arial, sans-serif' }}>
                  
                  {/* Header - Green Section */}
                  <div className="bg-gradient-to-l from-teal-600 via-teal-700 to-emerald-800 text-white p-4" dir="rtl">
                    <div className="flex items-start justify-between">
                      {/* Right Side - Logo and Text */}
                      <div className="flex items-start gap-3">
                        {/* Logo */}
                        <div className="flex flex-col items-center">
                          <div className="flex gap-0.5">
                            <div className="w-4 h-6 bg-teal-400 transform -skew-x-6"></div>
                            <div className="w-4 h-8 bg-teal-300 transform -skew-x-6"></div>
                            <div className="w-4 h-10 bg-teal-200 transform -skew-x-6"></div>
                          </div>
                          <div className="flex gap-0.5 mt-0.5">
                            <Building2 className="w-5 h-5 text-amber-400" />
                          </div>
                        </div>
                        <div className="text-right">
                          <h1 className="text-lg font-bold leading-tight">{contractData.companyName || 'تفیسنگەها مکتب'}</h1>
                          <p className="text-yellow-400 font-bold text-xl">{contractData.companyOwner || 'بابی یوسفی'}</p>
                          <p className="text-xs text-teal-100">بو کرین وفروتنا ئەرد وخانیا وشقە</p>
                          <p className="text-xs text-teal-200 mt-1">ربقەبەریا : ئنس بروای</p>
                        </div>
                      </div>
                      
                      {/* Left Side - Phone Numbers */}
                      <div className="text-left">
                        <div className="text-sm font-bold mb-1">{contractData.companyPhone1 || '0751 744 7374'}</div>
                        <div className="text-sm font-bold">{contractData.companyPhone2 || '0750 429 5601'}</div>
                      </div>
                    </div>
                    
                    {/* Contract Number */}
                    <div className="mt-2 text-xs">
                      <span>No. {contractData.contractNumber || '012'}</span>
                    </div>
                  </div>

                  {/* Contract Title and Date Row */}
                  <div className="px-4 py-3 border-b border-gray-300" dir="rtl">
                    <div className="flex justify-between items-center">
                      {/* Date */}
                      <div className="flex items-center gap-2 text-sm">
                        <span>202</span>
                        <span>/</span>
                        <span className="border-b border-gray-400 w-8 text-center">{contractData.contractDate ? new Date(contractData.contractDate).getMonth() + 1 : ''}</span>
                        <span>/</span>
                        <span className="border-b border-gray-400 w-8 text-center">{contractData.contractDate ? new Date(contractData.contractDate).getDate() : ''}</span>
                        <span className="font-medium">بەروار :</span>
                      </div>
                      
                      {/* Title */}
                      <div className="border-2 border-red-500 px-4 py-1 bg-white">
                        <span className="text-red-600 font-bold text-sm">هەڤبەستا فروشنی</span>
                      </div>
                    </div>
                  </div>

                  {/* Unit Type Row */}
                  <div className="px-4 py-2 border-b border-gray-300 bg-gray-50" dir="rtl">
                    <div className="flex justify-center gap-6 text-sm">
                      <label className="flex items-center gap-2">
                        <span>دونەم</span>
                        <input type="checkbox" checked={contractData.unitType === 'donum'} readOnly className="w-4 h-4" />
                      </label>
                      <label className="flex items-center gap-2">
                        <span>نولک</span>
                        <input type="checkbox" checked={contractData.unitType === 'nolk'} readOnly className="w-4 h-4" />
                      </label>
                      <label className="flex items-center gap-2">
                        <span>مەتر</span>
                        <input type="checkbox" checked={contractData.unitType === 'meter'} readOnly className="w-4 h-4" />
                      </label>
                    </div>
                  </div>

                  {/* Main Content */}
                  <div className="p-4 text-sm" dir="rtl">
                    
                    {/* Seller Info */}
                    <div className="flex items-center gap-4 mb-2">
                      <span className="font-bold w-16">فروشیار :</span>
                      <span className="flex-1 border-b border-dotted border-gray-400">{contractData.sellerName || ''}</span>
                      <span className="font-medium">تەلەفون :</span>
                      <span className="w-32 border-b border-dotted border-gray-400 text-left" dir="ltr">{contractData.sellerPhone || ''}</span>
                    </div>
                    
                    {/* Buyer Info */}
                    <div className="flex items-center gap-4 mb-3">
                      <span className="font-bold w-16">بکر :</span>
                      <span className="flex-1 border-b border-dotted border-gray-400">{contractData.buyerName || ''}</span>
                      <span className="font-medium">تەلەفون :</span>
                      <span className="w-32 border-b border-dotted border-gray-400 text-left" dir="ltr">{contractData.buyerPhone || ''}</span>
                    </div>
                    
                    {/* Notice */}
                    <div className="text-xs text-gray-600 mb-4 italic">
                      ـ هەردوو لاسەر ناڤی هەڤبەستی ل دینڤ ناڤان مرچین ژ خارو ربکەڤن
                    </div>

                    {/* Terms Section */}
                    <div className="text-xs leading-relaxed space-y-1 mb-4">
                      <p>1. فروشیار دەبێت دەست کو تەف ناقاهین ساتلەتین وی ل خارێ بن فروتیە بکری.</p>
                      <p>2. بهایین فروشتنی دەم ل سەر پنکهاتین ژ بکری ومرکزتن و پشتی مامەلەت راپورت ل تاپوین بدوماهیک دهین دی پاری های ومرکزیت.</p>
                      <p>3. هەکە فروشیاری مامەلە بریژە دیار لن لێفەیو بینقیە ھسیمی بو بکری بزقرییت. ژ پلی هندی دی سوژی دەمت کو دیپلا پدەتی و پینقی چ هوژداریین فەرمی نیە.</p>
                      <p>4. هە کە بکر ب مرجین ل سەری ڕازی بوو. دی سوژی دەمت کو هەفتی کریلی بدەتی فروشیاری نوەی پشتی مامەلەت وراپورت ل فەرماکها تاپوین بدوماهیک دهین و هەکە ژ کریلی بان هەمەتی ف قدەو دی فروشیار و پینڈی چ هوژداریین فەرمی نیە داخان دەسیمن بکەت <span className="border-b border-gray-400 px-1 min-w-[60px] inline-block text-blue-600 font-medium">{contractData.guarantor || '...........'}</span> کەفل.</p>
                      <p>5. هەمس خویکین فروتنی و مەزاختنین دی دی بو.</p>
                      <p>6. باچین ومرکیان و ژنک جواکردو راستکرین و خویکا ماکی دی سەر فروشیاری بن.</p>
                      <p>7. هەر دوو لا دی سوژی دەم کو هەر نیک ژ وان دەلالین ب زێزا <span className="border-b border-gray-400 px-1 min-w-[40px] inline-block text-blue-600 font-medium">{contractData.commissionPercent || '......'}</span> ژ سەدی ب دەتە دەلالی 
                         ب ناڤبژوانی دهەڤبەستا فروتنی دا کری و هەکە نیک ژ هەردولی مرجین فی هەڤبەستی نەپیوست کو دوچاری دەلالیلا ل سەری 
                         بدەتی. بەلی هەکی هەردو لا پنک هاتن کو ل هەڤبەستی لن فیبلی دی دەلالیلا ل سەری ژان ل پنکهاتا هەردوو لا 
                         نڤی هەڤبەستە هاتە نیماکردن.</p>
                      <p>8. ژڤانی ڤالاکرنا خانی پەر : <span className="border-b border-gray-400 px-2">{contractData.vacateDate ? formatDate(contractData.vacateDate) : '_____'}</span> / 20 /</p>
                      <p>9. فروشیار دی سوژی دەمت کو خانی ل ڤلانی دیپارکری ل سەری ڤالاکەت بەرماڤازی وی دی کریا هەدیفان <span className="border-b border-gray-400 px-1 min-w-[80px] inline-block text-blue-600 font-medium">{contractData.witnessDetails || '...........'}</span> دیدان ماری</p>
                    </div>

                    {/* Notice */}
                    <div className="text-xs bg-gray-50 p-2 border rounded mb-4">
                      <span className="font-bold text-red-600">تیبینی :</span>
                      <span className="text-gray-600"> هەر ژ روژا نیماکردنا هەڤبەستی پینقیە هەر دوو لا مامەتلتا خانی د ر (15) روژان با دوماهی بین. بەرماڤازی وڤ نەڤیسیلکەمە نما بەرسیڤارە.</span>
                    </div>

                    {/* Property Details Table */}
                    <div className="border border-gray-400 mb-4">
                      <table className="w-full text-xs">
                        <thead className="bg-amber-50">
                          <tr>
                            <th className="py-2 px-1 border-l border-gray-400 font-bold">جوری ناقاهی</th>
                            <th className="py-2 px-1 border-l border-gray-400 font-bold">ژمارا خانی</th>
                            <th className="py-2 px-1 border-l border-gray-400 font-bold">زنجیره</th>
                            <th className="py-2 px-1 border-l border-gray-400 font-bold">تاخ</th>
                            <th className="py-2 px-1 border-l border-gray-400 font-bold">ژمارا پارچی</th>
                            <th className="py-2 px-1 border-l border-gray-400 font-bold">ژمارا کمرتی</th>
                            <th className="py-2 px-1 font-bold">ناڤی کمرتی</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-gray-400">
                            <td className="py-3 px-1 border-l border-gray-400 text-center">{contractData.propertyType || ''}</td>
                            <td className="py-3 px-1 border-l border-gray-400 text-center">{contractData.houseNumber || ''}</td>
                            <td className="py-3 px-1 border-l border-gray-400 text-center">{contractData.chainNumber || ''}</td>
                            <td className="py-3 px-1 border-l border-gray-400 text-center">{contractData.district || ''}</td>
                            <td className="py-3 px-1 border-l border-gray-400 text-center">{contractData.parcelNumber || ''}</td>
                            <td className="py-3 px-1 border-l border-gray-400 text-center">{contractData.sectorNumber || ''}</td>
                            <td className="py-3 px-1 text-center">{contractData.sectorName || ''}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Price Info */}
                    <div className="flex flex-wrap items-center gap-4 mb-4 text-sm bg-emerald-50 p-3 rounded border border-emerald-200">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">بهایی فروشتن :</span>
                        <span className="text-lg font-bold text-emerald-700" dir="ltr">${formatCurrency(contractData.salePrice)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">پارەی دراو :</span>
                        <span className="font-bold text-blue-600" dir="ltr">${formatCurrency(contractData.paidAmount)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">پارەی ماوە :</span>
                        <span className="font-bold text-red-600" dir="ltr">${formatCurrency(contractData.remainingAmount)}</span>
                      </div>
                      {contractData.paymentDeadline && (
                        <div className="flex items-center gap-2">
                          <span className="font-medium">دوماهی پارە :</span>
                          <span className="font-bold text-purple-600">{formatDate(contractData.paymentDeadline)}</span>
                        </div>
                      )}
                    </div>

                    {/* Notes Section */}
                    {contractData.notes && (
                      <div className="mb-4 text-xs">
                        <span className="font-bold">تیبینی :</span>
                        <span className="text-gray-600"> {contractData.notes}</span>
                      </div>
                    )}

                    {/* Signatures */}
                    <div className="grid grid-cols-3 gap-4 mt-8 text-center text-sm">
                      <div>
                        <p className="font-bold mb-12">ناڤ و ئیمزا فروشیار</p>
                        <div className="border-t border-gray-400"></div>
                      </div>
                      <div>
                        <p className="font-bold mb-12">دیدەڤان</p>
                        <div className="border-t border-gray-400"></div>
                      </div>
                      <div>
                        <p className="font-bold mb-12">ناڤ و ئیمزا بکری</p>
                        <div className="border-t border-gray-400"></div>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Print Styles
const printStyles = `
  .contract-preview {
    background: white;
    width: 100%;
    max-width: 800px;
    margin: 0 auto;
  }
  
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 8px; text-align: center; border: 1px solid #d1d5db; }
  thead { background-color: #fef3c7; }
  
  .bg-gradient-to-r { background: linear-gradient(to right, #047857, #065f46); }
  .bg-emerald-600 { background-color: #059669; }
  .bg-emerald-50 { background-color: #ecfdf5; }
  .bg-blue-50 { background-color: #eff6ff; }
  .bg-amber-100 { background-color: #fef3c7; }
  .bg-purple-50 { background-color: #faf5ff; }
  .bg-gray-50 { background-color: #f9fafb; }
  
  .text-white { color: white; }
  .text-emerald-700 { color: #047857; }
  .text-blue-700 { color: #1d4ed8; }
  .text-purple-700 { color: #7e22ce; }
  .text-amber-800 { color: #92400e; }
  .text-gray-700 { color: #374151; }
  .text-gray-600 { color: #4b5563; }
  .text-gray-500 { color: #6b7280; }
  .text-emerald-600 { color: #059669; }
  .text-red-600 { color: #dc2626; }
  
  .border { border: 1px solid #e5e7eb; }
  .border-emerald-200 { border-color: #a7f3d0; }
  .border-blue-200 { border-color: #bfdbfe; }
  .border-purple-200 { border-color: #e9d5ff; }
  .border-amber-200 { border-color: #fde68a; }
  .border-gray-300 { border-color: #d1d5db; }
  .border-gray-400 { border-color: #9ca3af; }
  
  .rounded-lg { border-radius: 8px; }
  .font-bold { font-weight: bold; }
  .font-medium { font-weight: 500; }
`
