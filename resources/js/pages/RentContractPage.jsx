import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useContractStore, useLanguageStore, useListingTypeStore, useOwnerStore } from '../lib/data'
import { apiClient } from '../lib/api'
import TypeSelect from '../components/TypeSelect'
import { getTypeColor, hexToRgba } from '../utils/listingTypeColors'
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
  Square,
  Download,
  ImagePlus,
  X,
  Home,
  Save,
  Globe,
  Calendar,
  Clock,
  Shield,
  AlertCircle,
} from 'lucide-react'

export default function RentContractPage() {
  const navigate = useNavigate()
  const params = useParams()
  const [searchParams] = useSearchParams()
  const propertyId = params.id
  const contractRef = useRef(null)

  const { user, canUseContractLanguage } = useAuthStore()
  const { getPropertyById, archiveProperty, rentProperty } = usePropertyStore()
  const { addContract, getNextContractNumber } = useContractStore()
  const { t, language, tForLang } = useLanguageStore()
  const { fetchTypes: fetchListingTypes } = useListingTypeStore()
  const { getOwnerById } = useOwnerStore()
  const [contractLang, setContractLang] = useState(language)

  const [property, setProperty] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [companyLogo, setCompanyLogo] = useState(null)
  const [selectedTenantOwner, setSelectedTenantOwner] = useState(null) // tenant profile - auto-loaded from query param

  // Super admin is read-only — redirect to listings
  useEffect(() => {
    if (user?.role === 'super_admin') {
      navigate('/listings', { replace: true })
    }
  }, [user, navigate])

  // Sync contract language with user preference or system language
  useEffect(() => { fetchListingTypes() }, [])

  useEffect(() => {
    setContractLang(user?.default_contract_language || 'badini')
  }, [user?.default_contract_language])

  // Auto-load owner profile from query parameter
  useEffect(() => {
    const ownerId = searchParams.get('owner_id')
    
    if (ownerId) {
      const loadOwner = async () => {
        try {
          const owner = await getOwnerById(parseInt(ownerId, 10))
          if (owner) {
            const preferredPhone = (owner.default_phone && owner.default_phone !== 'phone' && owner.default_phone !== 'phone2')
              ? owner.default_phone
              : (owner.phone || owner.phone2 || '')
            setSelectedTenantOwner(owner)
            // Auto-fill tenant data from owner profile
            setContractData(prev => ({
              ...prev,
              tenantName: owner.name || '',
              tenantPhone: preferredPhone,
              tenantSignatureName: owner.name || ''
            }))
          }
        } catch (err) {
          console.error('Failed to load owner:', err)
        }
      }
      loadOwner()
    }
  }, [searchParams, getOwnerById])

  // Initialize form with user's office settings
  useEffect(() => {
    if (user) {
      setContractData(prev => ({
        ...prev,
        companyName: user.office_name || prev.companyName,
        companyPhone1: user.phone_1 || prev.companyPhone1,
        companyPhone2: user.phone_2 || prev.companyPhone2,
        companyManager: user.manager_name || prev.companyManager,
        companyAddress: user.address || prev.companyAddress,
      }))
      if (user.office_logo && !companyLogo) {
        setCompanyLogo(user.office_logo)
      }
    }
  }, [user])

  const [contractData, setContractData] = useState({
    // Company Info
    companyName: '',
    companyPhone1: '',
    companyPhone2: '',
    companyManager: '',
    companyAddress: '',

    // Contract Info
    contractNumber: '',
    contractDate: new Date().toISOString().split('T')[0],

    // Landlord Info (Owner)
    landlordName: '',
    landlordPhone: '',

    // Tenant Info
    tenantName: '',
    tenantPhone: '',

    // Property Details
    propertyType: 'House',
    houseNumber: '',
    sectorNumber: '',
    sectorName: '',
    parcelNumber: '',
    chainNumber: '',
    district: '',

    // Rent Details
    monthlyRent: '',
    rentCurrency: 'Dollar',
    rentStartDate: '',
    rentEndDate: '',
    rentDurationMonths: '',
    depositAmount: '',
    paymentMethod: 'cash',

    // Signature Names
    landlordSignatureName: '',
    tenantSignatureName: '',
    witness1: '',
    witness2: '',

    // Notes
    notes: '',
  })

  useEffect(() => {
    if (!propertyId) return
    const numId = parseInt(propertyId, 10)

    const applyProp = async (prop) => {
      setProperty(prop)
      setNotFound(false)
      
      // Pre-fill landlord data from listing owner
      const landlordName = prop.owner?.name || prop.ownerName || prop.owner_name || ''
      const landlordPhone = prop.owner?.default_phone || prop.owner?.phone || prop.ownerPhone || prop.owner_phone || ''

      // Fetch accurate next number from backend (accounts for hidden/cancelled contracts)
      const nextNum = await getNextContractNumber()
      
      setContractData(prev => ({
        ...prev,
        contractNumber: nextNum,
        landlordName: landlordName,
        landlordPhone: landlordPhone,
        propertyType: prop.type || 'House',
        houseNumber: prop.areaNumber || prop.area_number || '',
        sectorName: prop.city || '',
        monthlyRent: prop.price?.toString() || '',
        rentStartDate: new Date().toISOString().split('T')[0],
        landlordSignatureName: landlordName,
      }))
    }

    // Try from store first
    const storeProps = getPropertyById(numId)
    if (storeProps) {
      applyProp(storeProps)
      return
    }

    // Fallback: fetch from API
    apiClient.get(`/listings/${numId}`)
      .then(data => {
        if (data && data.id) {
          applyProp(data)
        } else {
          setNotFound(true)
        }
      })
      .catch(() => setNotFound(true))
  }, [propertyId, getPropertyById, getNextContractNumber])

  // Auto-calculate end date when start date or duration changes
  useEffect(() => {
    if (contractData.rentStartDate && contractData.rentDurationMonths) {
      const start = new Date(contractData.rentStartDate)
      const months = parseInt(contractData.rentDurationMonths) || 0
      if (months > 0) {
        start.setMonth(start.getMonth() + months)
        setContractData(prev => ({
          ...prev,
          rentEndDate: start.toISOString().split('T')[0]
        }))
      }
    }
  }, [contractData.rentStartDate, contractData.rentDurationMonths])

  const handleInputChange = (field, value) => {
    setContractData(prev => {
      const newData = { ...prev, [field]: value }

      // Auto-sync names to signature fields
      if (field === 'landlordName') {
        newData.landlordSignatureName = value
      }
      if (field === 'tenantName') {
        newData.tenantSignatureName = value
      }

      return newData
    })
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => setCompanyLogo(reader.result)
      reader.readAsDataURL(file)
    }
  }

  const handlePrint = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const element = contractRef.current
      if (!element) return

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        scrollY: 0,
        scrollX: 0,
        backgroundColor: '#ffffff',
      })

      const imgData = canvas.toDataURL('image/png')
      const printWindow = window.open('', '_blank')

      printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${rt('title', 'Rent Contract')} - ${contractData.contractNumber || ''}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        @page { size: A4; margin: 0; }
        html, body { width: 210mm; height: 297mm; overflow: hidden; }
        body { display: flex; justify-content: center; align-items: center; padding: 1px; }
        img { width: calc(210mm - 2px); height: calc(297mm - 2px); object-fit: fill; }
    </style>
</head>
<body>
    <img src="${imgData}" />
</body>
</html>
`)

      printWindow.document.close()
      printWindow.focus()
      setTimeout(() => {
        printWindow.print()
        printWindow.close()
      }, 500)
    } catch (error) {
      console.error('Print failed:', error)
    }
  }

  const handleDownloadPDF = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const { jsPDF } = await import('jspdf')
      const element = contractRef.current
      const contractNum = contractData.contractNumber || 'contract'
      const tenantName = contractData.tenantName || 'tenant'
      const dateStr = contractData.contractDate || new Date().toISOString().split('T')[0]
      const filename = `RentContract_${contractNum}_${tenantName}_${dateStr}.pdf`

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        scrollY: 0,
        scrollX: 0,
        backgroundColor: '#ffffff',
      })

      const imgData = canvas.toDataURL('image/jpeg', 0.95)
      const pdf = new jsPDF('p', 'mm', 'a4')
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297)
      pdf.save(filename)
    } catch (error) {
      console.error('PDF generation failed:', error)
      alert(t('errors.pdfFailed'))
    }
  }

  const handleSubmit = async () => {
    // ENFORCE: Tenant owner must be selected (should always be true due to redirect, but double-check)
    if (!selectedTenantOwner) {
      alert(t('errors.selectTenantOwner') || 'Owner profile is required! Please go back and select an owner.')
      navigate(`/owners?mode=select&returnUrl=/listings/rent/${propertyId}`)
      return
    }
    if (!contractData.tenantName || !contractData.tenantPhone || !contractData.monthlyRent) {
      alert(t('contracts.messages.fillRequired') || 'Please fill all required fields')
      return
    }

    setIsSubmitting(true)

    try {
      const numId = parseInt(propertyId, 10)

      const saved = await addContract({
        // Do NOT send contract_number — let the backend always auto-generate a unique one
        contract_number: '',
        contract_date: contractData.contractDate,
        contract_type: 'rent',
        language: contractLang,

        seller_name: contractData.landlordName,
        seller_phone: contractData.landlordPhone,
        owner_id: property?.owner_id || property?.ownerId || null,  // Landlord = listing owner
        buyer_name: contractData.tenantName,
        buyer_phone: contractData.tenantPhone,
        buyer_owner_id: selectedTenantOwner?.id,  // Tenant = selected owner profile - REQUIRED

        listing_id: numId,
        sale_price: parseFloat(contractData.monthlyRent) || 0,

        notes: contractData.notes,

        // All rent form data
        rent_details: {
          companyName: contractData.companyName,
          companyOwner: contractData.companyOwner,
          companyPhone1: contractData.companyPhone1,
          companyPhone2: contractData.companyPhone2,
          companyManager: contractData.companyManager,
          companyAddress: contractData.companyAddress,
          companyLogo: companyLogo,
          contractNumber: contractData.contractNumber,
          contractDate: contractData.contractDate,
          landlordName: contractData.landlordName,
          landlordPhone: contractData.landlordPhone,
          tenantName: contractData.tenantName,
          tenantPhone: contractData.tenantPhone,
          propertyType: contractData.propertyType,
          houseNumber: contractData.houseNumber,
          sectorNumber: contractData.sectorNumber,
          sectorName: contractData.sectorName,
          parcelNumber: contractData.parcelNumber,
          chainNumber: contractData.chainNumber,
          district: contractData.district,
          floorNumber: contractData.floorNumber,
          apartmentNumber: contractData.apartmentNumber,
          monthlyRent: contractData.monthlyRent,
          rentCurrency: contractData.rentCurrency,
          rentStartDate: contractData.rentStartDate,
          rentEndDate: contractData.rentEndDate,
          rentDurationMonths: contractData.rentDurationMonths,
          depositAmount: contractData.depositAmount,
          paymentMethod: contractData.paymentMethod,
          term1Details: contractData.term1Details,
          term2Utilities: contractData.term2Utilities,
          term3Maintenance: contractData.term3Maintenance,
          term4Penalty: contractData.term4Penalty,
          term5Renewal: contractData.term5Renewal,
          landlordSignatureName: contractData.landlordSignatureName,
          tenantSignatureName: contractData.tenantSignatureName,
          witness1: contractData.witness1,
          witness2: contractData.witness2,
          notes: contractData.notes,
        },
      })

      // NOTE: The backend ContractService.createContract() already sets listing_status='rented'
      // and handles building sync. No need to call rentProperty() again — that would cause a double-update.

      // Cause Listings page arrays to refresh immediately and remove this property as it is now rented
      usePropertyStore.getState().triggerListingsRefresh()

      navigate(`/contracts-archive?highlight=${saved.id}`)
    } catch (err) {
      console.error('Contract save failed:', err)
      const msg = err?.response?.data?.message || err?.message || 'Something went wrong'
      const errs = err?.response?.data?.errors
      if (errs) {
        const detail = Object.entries(errs).map(([k, v]) => `${k}: ${v.join(', ')}`).join('\n')
        alert(t('errors.errorOccurred') + ':\n' + detail)
      } else {
        alert(t('errors.errorOccurred') + ': ' + msg)
      }
    } finally {
      setIsSubmitting(false)
    }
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

  const isFormValid = contractData.tenantName && contractData.tenantPhone && contractData.monthlyRent

  // Translation helper for rent-specific labels
  const rt = (key, fallback) => {
    const val = t(`rentContract.${key}`)
    return val && val !== `rentContract.${key}` ? val : fallback
  }

  const rtForLang = (lang, key, fallback, replacements = {}) => {
    const val = tForLang(lang, `rentContract.${key}`, replacements)
    return val && val !== `rentContract.${key}` ? val : fallback
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-red-100 rounded-full">
            <FileText className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">{t('listings.noProperties')}</h3>
          <p className="text-gray-500 mb-4">{t('messages.noPropertiesDesc')}</p>
          <button onClick={() => navigate('/listings')} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-700 transition-colors">
            {t('actions.back')}
          </button>
        </div>
      </div>
    )
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">{t('messages.loading')}</p>
        </div>
      </div>
    )
  }

  const dir = contractLang === 'en' ? 'ltr' : 'rtl'

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="shadow-lg border-b bg-gradient-to-r from-blue-600 to-indigo-700 border-blue-500/30">
        <div className="max-w-[1920px] mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <Home className="w-5 h-5" />
                  {rt('title', 'Rent Contract')}
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-blue-100 text-sm">
                    {property.title}{property.type !== 'Building' && <> &bull; ${property.price?.toLocaleString()}{t('property.perMonth')}</>}
                  </p>
                  <div className="h-3 w-[1px] bg-white/20 mx-1"></div>
                  {/* Language Selector */}
                  <div className="flex items-center gap-1.5 bg-blue-800/50 p-1 rounded-lg border border-blue-500/30">
                    <Globe className="w-3 h-3 text-blue-200 ml-1" />
                    {[
                      { code: 'badini', name: 'Ba' },
                      { code: 'en', name: 'En' },
                      { code: 'ar', name: 'Ar' }
                    ].filter(l => canUseContractLanguage(l.code)).map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => setContractLang(lang.code)}
                        className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${contractLang === lang.code
                          ? 'bg-white text-blue-700 shadow-sm'
                          : 'text-blue-100 hover:bg-white/10'
                          }`}
                      >
                        {lang.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={handleDownloadPDF}
                disabled={!isFormValid}
                className="px-3 sm:px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                title={t('tooltips.downloadPdf')}
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">PDF</span>
              </button>
              <button
                onClick={handlePrint}
                disabled={!isFormValid}
                className="px-3 sm:px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                title={t('tooltips.printContract')}
              >
                <Printer className="w-4 h-4" />
                <span className="hidden sm:inline">{t('contracts.print') || 'Print'}</span> 
              </button>
              <button
                onClick={handleSubmit}
                disabled={!isFormValid || isSubmitting}
                className="px-4 sm:px-5 py-2 bg-white text-blue-700 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting ? (t('actions.loading') || 'Loading...') : rt('completeRent', 'Complete Rent')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Split Layout */}
      <div className="max-w-[1920px] mx-auto px-4 py-6 animate-in fade-in slide-in-from-left-4 duration-500">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Left Side - Form */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-5 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                {rt('contractDetails', 'Rent Contract Details')}
              </h2>

              {/* Property Preview Card */}
              <div className="bg-blue-50 rounded-xl p-4 mb-6 flex gap-4 border border-blue-100">
                {property.images?.[0] && (
                  <img src={property.images[0]} alt={property.title} className="w-20 h-20 rounded-lg object-cover" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-medium text-gray-900 truncate flex-1 min-w-0">{property.title}</h3>
                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0 whitespace-nowrap" style={{ color: getTypeColor(property?.type), backgroundColor: hexToRgba(getTypeColor(property?.type), 0.08), borderColor: hexToRgba(getTypeColor(property?.type), 0.25) }}>{t(`property.${property?.type?.toLowerCase()}`) || property?.type}</span>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                    <MapPin size={12} />
                    <span>{property.city}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
                    <span className="flex items-center gap-1"><Bed size={12} /> {property.bedrooms}</span>
                    <span className="flex items-center gap-1"><Bath size={12} /> {property.bathrooms}</span>
                    <span className="flex items-center gap-1"><Square size={12} /> {property.area}m&sup2;</span>
                  </div>
                  <div className="mt-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                      <Home size={10} /> {t('listings.forRent') || 'For Rent'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contract Info */}
              <div className="space-y-5">
                {/* Company Info */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
                  <h4 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    {t('contracts.companyInfo')}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.companyName')}</label>
                      <input type="text" value={contractData.companyName} onChange={(e) => handleInputChange('companyName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm text-right"
                        dir={contractLang === 'en' ? 'ltr' : 'rtl'} placeholder={t('placeholders.officeName')} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.phone')} 1</label>
                      <input type="tel" value={contractData.companyPhone1} onChange={(e) => handleInputChange('companyPhone1', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm"
                        placeholder={t('placeholders.phone1')} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.phone')} 2</label>
                      <input type="tel" value={contractData.companyPhone2} onChange={(e) => handleInputChange('companyPhone2', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm"
                        placeholder={t('placeholders.phone2')} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.companyManager')}</label>
                      <input type="text" value={contractData.companyManager} onChange={(e) => handleInputChange('companyManager', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm text-right"
                        dir="rtl" placeholder={t('placeholders.managerName')} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.address')}</label>
                      <input type="text" value={contractData.companyAddress} onChange={(e) => handleInputChange('companyAddress', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm text-right"
                        dir="rtl" placeholder={t('placeholders.address')} />
                    </div>
                    {/* Logo Upload */}
                    <div className="sm:col-span-2">
                      {/* Logo label removed */}
                      {companyLogo ? (
                        <div className="flex items-center gap-3">
                          <img src={companyLogo} alt="Logo" className="w-16 h-16 object-contain rounded-lg border border-gray-200" />
                          <button type="button" onClick={() => setCompanyLogo(null)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title={t('actions.remove')}>
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex items-center justify-center gap-2 w-full px-3 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-colors">
                          <ImagePlus className="w-5 h-5 text-gray-400" />
                          <span className="text-sm text-gray-500">{t('contracts.pickLogo')}</span>
                          <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                {/* Contract Number & Date */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.receiptNo')}</label>
                    <input type="text" value={contractData.contractNumber} readOnly
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-700 cursor-not-allowed outline-none text-sm font-mono" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.date')}</label>
                    <input type="date" value={contractData.contractDate} onChange={(e) => handleInputChange('contractDate', e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm" />
                  </div>
                </div>

                {/* Landlord Info (from Listing Owner) */}
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                  <h4 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    {rt('landlord', 'Landlord')} ({t('contracts.listingOwner') || 'Listing Owner'})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('user.name') || 'Name'} *</label>
                      <input
                        type="text"
                        required
                        value={contractData.landlordName}
                        onChange={(e) => handleInputChange('landlordName', e.target.value)}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm bg-white"
                        placeholder={t('placeholders.landlordName') || 'Landlord full name'}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.phone') || 'Phone'} *</label>
                      <input
                        type="tel"
                        required
                        value={contractData.landlordPhone}
                        onChange={(e) => handleInputChange('landlordPhone', e.target.value)}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm bg-white"
                        placeholder={t('placeholders.phone') || 'Phone number'}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-blue-600 mt-2 px-1">✓ {t('contracts.autoFilledFromListingOwner') || 'Auto-filled from listing owner profile'}</p>
                </div>

                {/* Tenant Info (Selected from Owner Profile) */}
                <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                  <h4 className="text-sm font-semibold text-indigo-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    {rt('tenant', 'Tenant')} *
                  </h4>
                  <div className="space-y-3">
                    {/* Selected Owner Display */}
                    <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-indigo-100/50 to-indigo-50 rounded-lg border border-indigo-200">
                      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                        <User size={18} className="text-indigo-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate">{selectedTenantOwner?.name || t('owners.noOwnerSelected') || 'No owner selected'}</p>
                        <p className="text-xs text-gray-500">
                          {selectedTenantOwner?.phone || selectedTenantOwner?.default_phone || '--'}
                          {selectedTenantOwner?.email && <> · {selectedTenantOwner.email}</>}
                        </p>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => navigate(`/owners?mode=select&returnUrl=/listings/rent/${propertyId}`)}
                        className="px-3 py-1.5 text-xs font-semibold text-indigo-600 border border-indigo-300 rounded-lg hover:bg-indigo-50 transition-colors"
                      >
                        {t('actions.change') || 'Change'}
                      </button>
                    </div>
                    
                    {/* Editable fields auto-filled from owner */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('user.name') || 'Name'} *</label>
                        <input
                          type="text"
                          required
                          value={contractData.tenantName}
                          onChange={(e) => handleInputChange('tenantName', e.target.value)}
                          className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-sm bg-white"
                          placeholder={t('placeholders.tenantName') || 'Tenant full name'}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.phone') || 'Phone'} *</label>
                        <input
                          type="tel"
                          required
                          value={contractData.tenantPhone}
                          onChange={(e) => handleInputChange('tenantPhone', e.target.value)}
                          className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none text-sm bg-white"
                          placeholder={t('placeholders.phone') || 'Phone number'}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-indigo-600 px-1">✓ {t('contracts.autoFilledFromOwner') || 'Auto-filled from selected owner profile — you can edit if needed'}</p>
                  </div>
                </div>

                {/* Property Details */}
                <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                  <h4 className="text-sm font-semibold text-amber-700 mb-3 flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    {t('contracts.propertyInfo')}
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('property.type')}</label>
                      <TypeSelect
                        value={contractData.propertyType}
                        onChange={(name) => handleInputChange('propertyType', name)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.houseNo')}</label>
                      <input type="text" value={contractData.houseNumber} onChange={(e) => handleInputChange('houseNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm" placeholder={t('placeholders.houseNumber')} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.chainNo')}</label>
                      <input type="text" value={contractData.chainNumber} onChange={(e) => handleInputChange('chainNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm" placeholder={t('placeholders.registrationNumber')} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.district')}</label>
                      <input type="text" value={contractData.district} onChange={(e) => handleInputChange('district', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm" placeholder={t('placeholders.district')} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.parcelNo')}</label>
                      <input type="text" value={contractData.parcelNumber} onChange={(e) => handleInputChange('parcelNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm" placeholder={t('placeholders.parcelNumber')} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.sectorNo')}</label>
                      <input type="text" value={contractData.sectorNumber} onChange={(e) => handleInputChange('sectorNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm" placeholder={t('placeholders.sectorNumber')} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.sectorName')}</label>
                      <input type="text" value={contractData.sectorName} onChange={(e) => handleInputChange('sectorName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm" placeholder={t('placeholders.sectorName')} />
                    </div>
                  </div>
                </div>

                {/* Rent Details */}
                <div className="bg-teal-50 rounded-xl p-4 border border-teal-100">
                  <h4 className="text-sm font-semibold text-teal-700 mb-3 flex items-center gap-2">
                    <DollarSign className="w-4 h-4" />
                    {rt('rentDetails', 'Rent Details')}
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{rt('monthlyRent', 'Monthly Rent')} *</label>
                      <input type="number" value={contractData.monthlyRent} onChange={(e) => handleInputChange('monthlyRent', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none bg-white text-sm" placeholder={t('placeholders.monthlyRent')} required />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.currency')}</label>
                      <select value={contractData.rentCurrency} onChange={(e) => handleInputChange('rentCurrency', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none bg-white text-sm">
                        <option value="Dollar">{t('contracts.dollar')}</option>
                        <option value="Dinar">{t('contracts.dinar')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{rt('deposit', 'Security Deposit')}</label>
                      <input type="number" value={contractData.depositAmount} onChange={(e) => handleInputChange('depositAmount', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none bg-white text-sm" placeholder={t('placeholders.depositAmount')} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{rt('startDate', 'Start Date')}</label>
                      <input type="date" value={contractData.rentStartDate} onChange={(e) => handleInputChange('rentStartDate', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none bg-white text-sm" placeholder={t('placeholders.rentStartDate')} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{rt('duration', 'Duration (Months)')}</label>
                      <input type="number" value={contractData.rentDurationMonths} onChange={(e) => handleInputChange('rentDurationMonths', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none bg-white text-sm"
                        placeholder={t('placeholders.rentDuration')} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{rt('endDate', 'End Date')}</label>
                      <input type="date" value={contractData.rentEndDate} onChange={(e) => handleInputChange('rentEndDate', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 outline-none text-sm" placeholder={t('placeholders.rentEndDate')} readOnly />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium text-gray-600 mb-1">{rt('paymentMethod', 'Payment Method')}</label>
                      <div className="flex gap-4 bg-white p-3 rounded-lg border border-teal-200">
                        {['cash', 'bank', 'check'].map(method => (
                          <label key={method} className="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="paymentMethod" value={method} checked={contractData.paymentMethod === method}
                              onChange={(e) => handleInputChange('paymentMethod', e.target.value)} className="w-4 h-4 text-teal-600" />
                            <span className="text-sm capitalize">{rt(`method_${method}`, method === 'cash' ? 'Cash' : method === 'bank' ? 'Bank Transfer' : 'Check')}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Signatures */}
                <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                  <h4 className="text-sm font-semibold text-indigo-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    {t('contracts.signatures')}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{rt('landlordSig', 'Landlord Signature')}</label>
                      <input type="text" value={contractData.landlordSignatureName} onChange={(e) => handleInputChange('landlordSignatureName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                        placeholder={t('placeholders.sellerSignature')} dir="rtl" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{rt('tenantSig', 'Tenant Signature')}</label>
                      <input type="text" value={contractData.tenantSignatureName} onChange={(e) => handleInputChange('tenantSignatureName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                        placeholder={t('placeholders.buyerSignature')} dir="rtl" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.witness1')}</label>
                      <input type="text" value={contractData.witness1} onChange={(e) => handleInputChange('witness1', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                        placeholder={t('placeholders.witness1')} dir="rtl" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.witness2')}</label>
                      <input type="text" value={contractData.witness2} onChange={(e) => handleInputChange('witness2', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                        placeholder={t('placeholders.witness2')} dir="rtl" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1.5">
                    {t('contracts.notes')}
                    <span className="ml-2 text-xs text-gray-400 font-normal">(max 4 lines)</span>
                  </label>
                  <textarea
                    value={contractData.notes}
                    rows={4}
                    onChange={(e) => {
                      // Enforce max 4 lines
                      const lines = e.target.value.split('\n')
                      if (lines.length > 4) return
                      handleInputChange('notes', e.target.value)
                    }}
                    onKeyDown={(e) => {
                      // Block Enter key if already at 4 lines
                      if (e.key === 'Enter') {
                        const lines = contractData.notes.split('\n')
                        if (lines.length >= 4) e.preventDefault()
                      }
                    }}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none resize-none text-sm"
                    placeholder={t('placeholders.notes')} dir={contractLang === 'en' ? 'ltr' : 'rtl'}
                  />
                  <div className="flex justify-end mt-0.5">
                    <span className={`text-xs ${contractData.notes.split('\n').length >= 4 ? 'text-red-400 font-semibold' : 'text-gray-400'
                      }`}>
                      {contractData.notes.split('\n').length} / 4 lines
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Preview */}
          <div className="lg:sticky lg:top-6 lg:self-start">
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-6 py-3 border-b flex items-center justify-between">
                <h2 className="font-semibold text-gray-700 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  {t('contracts.previewTitle')}
                </h2>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-2 py-1 shadow-sm">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">{t('contracts.paperLanguage')}:</span>
                    <select value={contractLang} onChange={(e) => setContractLang(e.target.value)}
                      className="text-xs font-bold text-primary focus:outline-none bg-transparent cursor-pointer">
                      <option value="badini">بادینی</option>
                      <option value="ar">عربی</option>
                    </select>
                  </div>
                  <span className="text-xs text-gray-500">{t('contracts.livePreview')}</span>
                </div>
              </div>

              <div className="p-4 max-h-[calc(100vh-200px)] overflow-y-auto">
                {/* Contract Preview - A4 Page Design */}
                <div ref={contractRef} className="bg-white border border-gray-300 overflow-hidden shadow-sm" style={{ width: '210mm', height: '297mm', maxHeight: '297mm', overflow: 'hidden' }}>
                  <div className="contract-preview p-[10mm]"
                    style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', height: '297mm', overflow: 'hidden', fontWeight: 600 }}>

                    {/* Header - Premium 3-Column Letterhead Design */}
                    <div className="bg-white text-black border-b-2 border-black" dir={dir}>
                      <div className="py-2 px-1">
                        <div className="flex items-center justify-between gap-4">
                          {/* Right Side - Contact Info (Now Right in RTL) */}
                          <div className="flex-1 text-right space-y-0.5">
                            <div className="text-[12pt] font-black tracking-widest font-mono text-gray-900 leading-tight">
                              {contractData.companyPhone1 || '075# ### ####'}
                            </div>
                            <div className="text-[12pt] font-black tracking-widest font-mono text-gray-900 leading-tight">
                              {contractData.companyPhone2 || '075# ### ####'}
                            </div>
                            <div className="text-[10.5pt] font-bold text-gray-700 pt-1">
                              {contractData.companyAddress || tForLang(contractLang, 'contracts.address')}
                            </div>
                            <div className="text-[10.5pt] font-black text-blue-900/80 uppercase">
                              ژ. {contractData.contractNumber || '---'}
                            </div>
                          </div>

                          {/* Center - Logo Section */}
                          <div className="flex-shrink-0 px-2">
                            <div className="w-[26mm] h-[26mm] border border-gray-200 flex flex-col items-center justify-center bg-gray-50/50 rounded-sm shadow-inner overflow-hidden">
                              <span className="text-[8pt] text-gray-400 font-bold uppercase tracking-widest">{tForLang(contractLang, 'contracts.logo')}</span>
                            </div>
                          </div>

                          {/* Left Side - Branding (Now Left in RTL) */}
                          <div className="flex-1 text-left space-y-0.5">
                            <div className="text-[18pt] font-black text-blue-900 leading-none py-1">
                              {contractData.companyName || tForLang(contractLang, 'contracts.companyName')}
                            </div>
                            <div className="text-[10.5pt] font-bold text-gray-700 leading-tight">
                              {rtForLang(contractLang, 'subtitle', 'For Buying, Selling and Renting Real Estate')}
                            </div>
                            <div className="text-[10.5pt] font-bold text-gray-800 pt-0.5">
                              {tForLang(contractLang, 'contracts.template.manager')} : <span className="text-blue-900 font-bold">{contractData.companyManager || tForLang(contractLang, 'contracts.companyManager')}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Contract Title */}
                    <div className="pt-3 pb-2 text-center" dir={dir}>
                      <h2 className="text-[14pt] font-bold text-blue-900 mb-1">{rtForLang(contractLang, 'contractTitle', 'RENT CONTRACT')}</h2>
                      <div className="flex justify-between items-center text-sm font-medium mt-2">
                        <div className="flex items-center gap-1">
                          <span>{tForLang(contractLang, 'contracts.template.date')}</span>
                          <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{contractData.contractDate ? new Date(contractData.contractDate).getDate() : '....'}</span>
                          <span>/</span>
                          <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{contractData.contractDate ? new Date(contractData.contractDate).getMonth() + 1 : '....'}</span>
                          <span>/</span>
                          <span className="text-blue-900 font-bold">{contractData.contractDate ? new Date(contractData.contractDate).getFullYear() : '....'}</span>
                        </div>
                        {/* Payment Method Checkboxes */}
                        <div className="flex gap-3 text-xs">
                          {['cash', 'bank', 'check'].map(m => (
                            <label key={m} className="flex items-center gap-1">
                              <input type="checkbox" checked={contractData.paymentMethod === m} readOnly className="w-3.5 h-3.5 accent-black" />
                              <span className="font-medium capitalize">{m === 'cash' ? rtForLang(contractLang, 'method_cash', 'Cash') : m === 'bank' ? rtForLang(contractLang, 'method_bank', 'Bank') : rtForLang(contractLang, 'method_check', 'Check')}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Main Content */}
                    <div className="py-2 text-[9.5pt] leading-relaxed" dir={dir}>

                      {/* Landlord Info Row */}
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-sm">{rtForLang(contractLang, 'landlord', 'Landlord')} :</span>
                        <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 text-blue-900 font-bold text-sm">{contractData.landlordName || '............................................................'}</span>
                        <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                        <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{contractData.landlordPhone || '..........................'}</span>
                      </div>

                      {/* Tenant Info Row */}
                      <div className="flex items-center gap-2 mb-3">
                        <span className="font-bold text-sm">{rtForLang(contractLang, 'tenant', 'Tenant')} :</span>
                        <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 mr-4 text-blue-900 font-bold text-sm">{contractData.tenantName || '............................................................'}</span>
                        <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                        <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{contractData.tenantPhone || '..........................'}</span>
                      </div>

                      {/* Agreement Notice */}
                      <div className="text-[11pt] text-gray-600 mb-3 leading-tight">
                        {rtForLang(contractLang, 'agreementNotice', 'Both parties agreed on this rental contract according to the following terms:')}
                      </div>

                      {/* Property Details Table */}
                      <div className="mb-2">
                        <p className="text-[9.5pt] font-medium mb-2">
                          {rtForLang(contractLang, 'propertyClause', '1. The landlord confirms that the property described below has been rented to the tenant.')}
                        </p>
                        <div className="border border-gray-400">
                          <table className="w-full text-[9.5pt] border-collapse">
                            <thead className="bg-gray-100">
                              <tr>
                                <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.type')}</th>
                                <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.houseNo')}</th>
                                <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.chain')}</th>
                                <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.district')}</th>
                                <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.parcel')}</th>
                                <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.sectorNo')}</th>
                                <th className="pb-3 pt-0 px-1 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.sectorName')}</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr className="border-t border-gray-400 text-blue-900 font-bold">
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center">{contractData.propertyType || '............'}</td>
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{contractData.houseNumber || '............'}</td>
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{contractData.chainNumber || '............'}</td>
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center">{contractData.district || '............'}</td>
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{contractData.parcelNumber || '............'}</td>
                                <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{contractData.sectorNumber || '............'}</td>
                                <td className="pb-3 pt-0 px-1 text-center">{contractData.sectorName || '............'}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Rent Details Box */}
                      <div className="border border-gray-400 rounded p-2 mb-2 bg-blue-50/30">
                        <div className="grid grid-cols-3 gap-2 text-[9.5pt]">
                          <div className="flex items-center gap-1">
                            <span className="font-bold">{rtForLang(contractLang, 'monthlyRent', 'Monthly Rent')}:</span>
                            <span className="text-blue-900 font-bold">{contractData.monthlyRent ? formatCurrency(contractData.monthlyRent) : '............'}</span>
                            <span className="text-[8pt] text-gray-600">{contractData.rentCurrency === 'Dinar' ? tForLang(contractLang, 'contracts.dinar') : tForLang(contractLang, 'contracts.dollar')}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="font-bold">{rtForLang(contractLang, 'deposit', 'Deposit')}:</span>
                            <span className="text-blue-900 font-bold">{contractData.depositAmount ? formatCurrency(contractData.depositAmount) : '............'}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="font-bold">{rtForLang(contractLang, 'duration', 'Duration')}:</span>
                            <span className="text-blue-900 font-bold">{contractData.rentDurationMonths || '....'} {rtForLang(contractLang, 'months', 'months')}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="font-bold">{rtForLang(contractLang, 'from', 'From')}:</span>
                            <span className="text-blue-900 font-bold">{contractData.rentStartDate ? formatDate(contractData.rentStartDate) : '../../....'}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="font-bold">{rtForLang(contractLang, 'to', 'To')}:</span>
                            <span className="text-blue-900 font-bold">{contractData.rentEndDate ? formatDate(contractData.rentEndDate) : '../../....'}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="font-bold">{rtForLang(contractLang, 'paymentMethod', 'Payment')}:</span>
                            <span className="text-blue-900 font-bold capitalize">{contractData.paymentMethod}</span>
                          </div>
                        </div>
                      </div>

                      {/* Contract Terms */}
                      <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-2">
                        <p>{rtForLang(contractLang, 'term2', '2. The monthly rent is agreed upon as {amount} {currency}, to be paid at the beginning of each month.', { amount: contractData.monthlyRent ? formatCurrency(contractData.monthlyRent) : '................', currency: contractData.rentCurrency === 'Dinar' ? tForLang(contractLang, 'contracts.dinar') : tForLang(contractLang, 'contracts.dollar') })}</p>

                        <p>{rtForLang(contractLang, 'term3', '3. The tenant has paid a security deposit of {deposit} which will be returned at the end of the contract period provided the property is in good condition.', { deposit: contractData.depositAmount ? formatCurrency(contractData.depositAmount) : '................' })}</p>

                        <p>{rtForLang(contractLang, 'term4', '4. The rental period starts from {start} and ends on {end}.', { start: contractData.rentStartDate ? formatDate(contractData.rentStartDate) : '../../....', end: contractData.rentEndDate ? formatDate(contractData.rentEndDate) : '../../....' })}</p>

                        {contractData.term1Details && (
                          <p>{rtForLang(contractLang, 'term5_special', '5. Special conditions: {details}', { details: contractData.term1Details })}</p>
                        )}

                        {contractData.term2Utilities && (
                          <p>{rtForLang(contractLang, 'term6_utilities', '6. Utilities responsibility: {details}', { details: contractData.term2Utilities })}</p>
                        )}

                        {contractData.term3Maintenance && (
                          <p>{rtForLang(contractLang, 'term7_maintenance', '7. Maintenance terms: {details}', { details: contractData.term3Maintenance })}</p>
                        )}

                        {contractData.term4Penalty && (
                          <p>{rtForLang(contractLang, 'term8_penalty', '8. Early termination: {details}', { details: contractData.term4Penalty })}</p>
                        )}

                        {contractData.term5Renewal && (
                          <p>{rtForLang(contractLang, 'term9_renewal', '9. Renewal conditions: {details}', { details: contractData.term5Renewal })}</p>
                        )}
                      </div>

                      {/* Important Notice */}
                      <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col">
                        <div className="flex gap-1 -mt-2">
                          <span className="font-bold text-black">{tForLang(contractLang, 'contracts.template.noteLabel')}</span>
                          <span className="text-gray-700">{rtForLang(contractLang, 'validityNote', 'This contract is valid for the specified rental period. Any extension must be agreed upon by both parties in writing.')}</span>
                        </div>
                      </div>

                      {/* Additional Notes — always show 4 lines */}
                      <div className="text-[9.5pt] mb-2 p-2 pt-1 bg-gray-50 border border-gray-300 rounded">
                        <div className="font-bold text-black mb-1">{tForLang(contractLang, 'contracts.template.noteLabel')}</div>
                        {/* Always render exactly 4 lines for print */}
                        {[0, 1, 2, 3].map(i => {
                          const lineText = (contractData.notes || '').split('\n')[i] || ''
                          return (
                            <div key={i} className="border-b border-gray-400 leading-[1.8em] min-h-[1.8em] text-gray-700 text-[9.5pt] px-0.5">
                              {lineText}
                            </div>
                          )
                        })}
                      </div>

                      {/* Signatures Section */}
                      <table className="w-full mt-4 text-[9.5pt] border-collapse table-fixed" dir={dir}>
                        <tbody>
                          <tr>
                            <td className="w-1/4 text-right align-top px-2 break-words">
                              <p className="font-bold mb-1">{rtForLang(contractLang, 'landlordSig', 'Landlord Name & Signature')}</p>
                              <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.landlordSignatureName || ''}</p>
                            </td>
                            <td className="w-1/4 text-center align-top px-2 break-words">
                              <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness1Sig')}</p>
                              <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.witness1 || ''}</p>
                            </td>
                            <td className="w-1/4 text-center align-top px-2 break-words">
                              <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness2Sig')}</p>
                              <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.witness2 || ''}</p>
                            </td>
                            <td className="w-1/4 text-left align-top px-2 break-words">
                              <p className="font-bold mb-1">{rtForLang(contractLang, 'tenantSig', 'Tenant Name & Signature')}</p>
                              <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.tenantSignatureName || ''}</p>
                            </td>
                          </tr>
                        </tbody>
                      </table>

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
