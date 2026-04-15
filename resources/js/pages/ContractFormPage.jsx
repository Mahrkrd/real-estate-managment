import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { usePropertyStore, useContractStore, useLanguageStore, useListingTypeStore, useOwnerStore } from '../lib/data'
import { apiClient } from '../lib/api'
import {
  ArrowLeft, Printer, CheckCircle2, Building2, User, DollarSign, FileText,
  MapPin, Bed, Bath, Square, Download, ImagePlus, X, Receipt, Globe, Home,
} from 'lucide-react'
import SaleContractPaper from '../components/SaleContractPaper'
import RentContractPaper from '../components/RentContractPaper'
import FinancialReceiptA5 from '../components/FinancialReceiptA5'
import TypeSelect from '../components/TypeSelect'
import { getTypeColor, hexToRgba } from '../utils/listingTypeColors'

export default function ContractFormPage() {
  // ─── Route & Context ───────────────────────────────────────────
  const navigate = useNavigate()
  const params = useParams()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const propertyId = params.id
  const isSale = location.pathname.includes('/sale/')

  // ─── Refs ──────────────────────────────────────────────────────
  const contractRef = useRef(null)
  const receiptPreviewRef = useRef(null)

  // ─── Stores ────────────────────────────────────────────────────
  const { user, canUseContractLanguage } = useAuthStore()
  const { getPropertyById } = usePropertyStore()
  const { addContract, getNextContractNumber, updateContract } = useContractStore()
  const { t, language, tForLang } = useLanguageStore()
  const { fetchTypes: fetchListingTypes } = useListingTypeStore()
  const { getOwnerById } = useOwnerStore()

  // ─── Core State ────────────────────────────────────────────────
  const [contractLang, setContractLang] = useState(language)
  const [property, setProperty] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [companyLogo, setCompanyLogo] = useState(null)
  const [savedContract, setSavedContract] = useState(null)
  const [activeStep, setActiveStep] = useState(1)
  const [selectedOwner, setSelectedOwner] = useState(null)

  // ─── Contract Data ─────────────────────────────────────────────
  const [contractData, setContractData] = useState(() => {
    const common = {
      companyName: '', companyPhone1: '', companyPhone2: '', companyManager: '', companyAddress: '',
      contractNumber: '', contractDate: new Date().toISOString().split('T')[0],
      propertyType: 'House', houseNumber: '', sectorNumber: '', sectorName: '',
      parcelNumber: '', chainNumber: '', district: '',
      witness1: '', witness2: '', notes: '',
    }
    if (isSale) {
      return {
        ...common, companyOwner: '',
        sellerName: '', sellerPhone: '', buyerName: '', buyerPhone: '',
        registrationNumber: '', areaDonum: '', areaMeter: '', unitType: 'meter',
        salePrice: '', paidAmount: '', remainingAmount: '', paymentDeadline: '', vacateDate: '',
        term3Penalty: '', guarantor: '', commissionPercent: '', brokerName: '',
        witnessDetails: '', term2Details: '', term2Currency: '', term5Details: '',
        sellerSignatureName: '', buyerSignatureName: '',
      }
    }
    return {
      ...common,
      landlordName: '', landlordPhone: '', tenantName: '', tenantPhone: '',
      monthlyRent: '', rentCurrency: 'Dollar', rentStartDate: '', rentEndDate: '',
      rentDurationMonths: '', depositAmount: '', paymentMethod: 'cash',
      landlordSignatureName: '', tenantSignatureName: '',
    }
  })

  // ─── Financial Data (sale step 2) ─────────────────────────────
  const [financialData, setFinancialData] = useState({
    companyName: '', companySubtitle: '', companyManager: '', companyCity: '',
    companyPhone1: '', companyPhone2: '',
    contractNumber: '', receiptDate: new Date().toISOString().split('T')[0],
    currencyType: '', amount: '', receivedFrom: '', paymentPurpose: '', reason: '',
    totalAmount: '', cashAmount: '', remainingAmount: '',
    payerName: '', receiverName: '', notes: '',
  })

  // ─── Effects ───────────────────────────────────────────────────

  // Super admin redirect
  useEffect(() => {
    if (user?.role === 'super_admin') navigate('/listings', { replace: true })
  }, [user, navigate])

  // Fetch listing types
  useEffect(() => { fetchListingTypes() }, [])

  // Sync contract lang from user prefs
  useEffect(() => {
    setContractLang(user?.default_contract_language || 'badini')
  }, [user?.default_contract_language])

  // Auto-load owner from query param
  useEffect(() => {
    const ownerId = searchParams.get('owner_id')
    if (!ownerId) return
    const loadOwner = async () => {
      try {
        const owner = await getOwnerById(parseInt(ownerId, 10))
        if (!owner) return
        const preferredPhone = (owner.default_phone && owner.default_phone !== 'phone' && owner.default_phone !== 'phone2')
          ? owner.default_phone : (owner.phone || owner.phone2 || '')
        setSelectedOwner(owner)
        if (isSale) {
          setContractData(prev => ({ ...prev, buyerName: owner.name || '', buyerPhone: preferredPhone, buyerSignatureName: owner.name || '' }))
        } else {
          setContractData(prev => ({ ...prev, tenantName: owner.name || '', tenantPhone: preferredPhone, tenantSignatureName: owner.name || '' }))
        }
      } catch (err) { console.error('Failed to load owner:', err) }
    }
    loadOwner()
  }, [searchParams, getOwnerById, isSale])

  // Init company info from user
  useEffect(() => {
    if (!user) return
    setContractData(prev => ({
      ...prev,
      companyName: user.office_name || prev.companyName,
      companyPhone1: user.phone_1 || prev.companyPhone1,
      companyPhone2: user.phone_2 || prev.companyPhone2,
      companyManager: user.manager_name || prev.companyManager,
      companyAddress: user.address || prev.companyAddress,
    }))
    if (user.office_logo && !companyLogo) setCompanyLogo(user.office_logo)
  }, [user])

  // Load property from store/API
  useEffect(() => {
    if (!propertyId) return
    const numId = parseInt(propertyId, 10)

    const applyProp = async (prop) => {
      setProperty(prop)
      setNotFound(false)
      const nextNum = await getNextContractNumber()

      if (isSale) {
        const sellerName = prop.owner?.name || prop.ownerName || prop.owner_name || ''
        const sellerPhone = prop.owner?.default_phone || prop.owner?.phone || prop.ownerPhone || prop.owner_phone || ''
        setContractData(prev => ({
          ...prev, contractNumber: nextNum,
          sellerName, sellerPhone, sellerSignatureName: sellerName,
          propertyType: prop.type || 'House',
          houseNumber: prop.areaNumber || prop.area_number || '',
          sectorName: prop.city || '',
          areaMeter: prop.area?.toString() || '',
          salePrice: prop.price?.toString() || '',
        }))
      } else {
        const landlordName = prop.owner?.name || prop.ownerName || prop.owner_name || ''
        const landlordPhone = prop.owner?.default_phone || prop.owner?.phone || prop.ownerPhone || prop.owner_phone || ''
        setContractData(prev => ({
          ...prev, contractNumber: nextNum,
          landlordName, landlordPhone, landlordSignatureName: landlordName,
          propertyType: prop.type || 'House',
          houseNumber: prop.areaNumber || prop.area_number || '',
          sectorName: prop.city || '',
          monthlyRent: prop.price?.toString() || '',
          rentStartDate: new Date().toISOString().split('T')[0],
        }))
      }
    }

    const storeProps = getPropertyById(numId)
    if (storeProps) { applyProp(storeProps); return }

    apiClient.get(`/listings/${numId}`)
      .then(data => { if (data?.id) applyProp(data); else setNotFound(true) })
      .catch(() => setNotFound(true))
  }, [propertyId, getPropertyById, getNextContractNumber, isSale])

  // Rent: auto-calculate end date
  useEffect(() => {
    if (isSale || !contractData.rentStartDate || !contractData.rentDurationMonths) return
    const start = new Date(contractData.rentStartDate)
    const months = parseInt(contractData.rentDurationMonths) || 0
    if (months > 0) {
      start.setMonth(start.getMonth() + months)
      setContractData(prev => ({ ...prev, rentEndDate: start.toISOString().split('T')[0] }))
    }
  }, [contractData.rentStartDate, contractData.rentDurationMonths, isSale])

  // ─── Handlers ──────────────────────────────────────────────────

  const handleInputChange = (field, value) => {
    setContractData(prev => {
      const nd = { ...prev, [field]: value }
      if (isSale) {
        if (field === 'salePrice' || field === 'paidAmount') {
          const sale = parseFloat(field === 'salePrice' ? value : nd.salePrice) || 0
          const paid = parseFloat(field === 'paidAmount' ? value : nd.paidAmount) || 0
          nd.remainingAmount = Math.max(0, sale - paid).toString()
        }
        if (field === 'sellerName') nd.sellerSignatureName = value
        if (field === 'buyerName') nd.buyerSignatureName = value
      } else {
        if (field === 'landlordName') nd.landlordSignatureName = value
        if (field === 'tenantName') nd.tenantSignatureName = value
      }
      return nd
    })
  }

  const handleFinancialInput = (field, value) => {
    setFinancialData(prev => {
      const nd = { ...prev, [field]: value }
      if (field === 'totalAmount' || field === 'cashAmount') {
        const total = parseFloat(field === 'totalAmount' ? value : nd.totalAmount) || 0
        const cash = parseFloat(field === 'cashAmount' ? value : nd.cashAmount) || 0
        nd.remainingAmount = Math.max(0, total - cash).toString()
        nd.amount = nd.totalAmount
      }
      return nd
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
      const isReceipt = isSale && activeStep === 2
      const html2canvas = (await import('html2canvas')).default
      const element = isReceipt ? receiptPreviewRef.current : contractRef.current
      if (!element) return

      const canvas = await html2canvas(element, {
        scale: 2, useCORS: true, letterRendering: true,
        scrollY: 0, scrollX: 0, backgroundColor: '#ffffff',
      })
      const imgData = canvas.toDataURL('image/png')
      const printWindow = window.open('', '_blank')

      if (isReceipt) {
        printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Financial Receipt - ${financialData.contractNumber || ''}</title><style>@page{size:A4 portrait;margin:0}*{margin:0;padding:0;box-sizing:border-box}body{width:210mm;height:297mm;margin:0;display:flex;flex-direction:column;align-items:center;padding-top:1px;background:white}img{width:calc(210mm - 2px);height:auto;object-fit:contain}</style></head><body><img src="${imgData}" /></body></html>`)
      } else {
        const title = isSale ? `هەڤبەستا فروتنێ - ${contractData.contractNumber || ''}` : `${rt('title', 'Rent Contract')} - ${contractData.contractNumber || ''}`
        printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title}</title><style>*{margin:0;padding:0;box-sizing:border-box}@page{size:A4;margin:0}html,body{width:210mm;height:297mm;overflow:hidden}body{display:flex;justify-content:center;align-items:center;padding:1px}img{width:calc(210mm - 2px);height:calc(297mm - 2px);object-fit:fill}</style></head><body><img src="${imgData}" /></body></html>`)
      }

      printWindow.document.close()
      printWindow.focus()
      setTimeout(() => { printWindow.print(); printWindow.close() }, 500)
    } catch (error) { console.error('Print failed:', error) }
  }

  const handleDownloadPDF = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const { jsPDF } = await import('jspdf')
      const element = contractRef.current
      const contractNum = contractData.contractNumber || 'contract'
      const personName = isSale ? (contractData.sellerName || 'seller') : (contractData.tenantName || 'tenant')
      const dateStr = contractData.contractDate || new Date().toISOString().split('T')[0]
      const prefix = isSale ? 'Contract' : 'RentContract'
      const filename = `${prefix}_${contractNum}_${personName}_${dateStr}.pdf`

      const canvas = await html2canvas(element, {
        scale: 2, useCORS: true, letterRendering: true,
        scrollY: 0, scrollX: 0, backgroundColor: '#ffffff',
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
    if (isSale) {
      if (!contractData.buyerName || !contractData.buyerPhone || !contractData.salePrice) {
        alert(t('errors.fillRequired'))
        return
      }
    } else {
      if (!selectedOwner) {
        alert(t('errors.selectTenantOwner') || 'Owner profile is required! Please go back and select an owner.')
        navigate(`/owners?mode=select&returnUrl=/listings/rent/${propertyId}`)
        return
      }
      if (!contractData.tenantName || !contractData.tenantPhone || !contractData.monthlyRent) {
        alert(t('contracts.messages.fillRequired') || 'Please fill all required fields')
        return
      }
    }

    setIsSubmitting(true)
    try {
      const numId = parseInt(propertyId, 10)

      if (isSale) {
        const saved = await addContract({
          contract_number: '', contract_date: contractData.contractDate,
          contract_type: 'standard', language: contractLang,
          seller_name: contractData.sellerName, seller_phone: contractData.sellerPhone,
          owner_id: property?.owner_id || property?.ownerId || null,
          buyer_owner_id: selectedOwner?.id,
          buyer_name: contractData.buyerName, buyer_phone: contractData.buyerPhone,
          listing_id: numId, sale_price: contractData.salePrice,
          paid_amount: contractData.paidAmount, remaining_amount: contractData.remainingAmount,
          notes: contractData.notes,
          land_details: {
            companyName: contractData.companyName, companyOwner: contractData.companyOwner,
            companyPhone1: contractData.companyPhone1, companyPhone2: contractData.companyPhone2,
            companyManager: contractData.companyManager, companyAddress: contractData.companyAddress,
            companyLogo: companyLogo,
            contractNumber: contractData.contractNumber, contractDate: contractData.contractDate,
            sellerName: contractData.sellerName, sellerPhone: contractData.sellerPhone,
            buyerName: contractData.buyerName, buyerPhone: contractData.buyerPhone,
            propertyType: contractData.propertyType, houseNumber: contractData.houseNumber,
            sectorNumber: contractData.sectorNumber, sectorName: contractData.sectorName,
            parcelNumber: contractData.parcelNumber, registrationNumber: contractData.registrationNumber,
            areaDonum: contractData.areaDonum, areaMeter: contractData.areaMeter,
            chainNumber: contractData.chainNumber, district: contractData.district,
            unitType: contractData.unitType,
            salePrice: contractData.salePrice, paidAmount: contractData.paidAmount,
            remainingAmount: contractData.remainingAmount, paymentDeadline: contractData.paymentDeadline,
            vacateDate: contractData.vacateDate,
            term2Details: contractData.term2Details, term2Currency: contractData.term2Currency,
            term3Penalty: contractData.term3Penalty, guarantor: contractData.guarantor,
            term5Details: contractData.term5Details,
            commissionPercent: contractData.commissionPercent, brokerName: contractData.brokerName,
            witnessDetails: contractData.witnessDetails,
            sellerSignatureName: contractData.sellerSignatureName, buyerSignatureName: contractData.buyerSignatureName,
            witness1: contractData.witness1, witness2: contractData.witness2,
            notes: contractData.notes,
          },
        })

        setSavedContract(saved)
        const realContractNumber = saved.contractNumber || saved.contract_number || contractData.contractNumber
        setContractData(prev => ({ ...prev, contractNumber: realContractNumber }))
        usePropertyStore.getState().triggerListingsRefresh()

        // Pre-populate financial data for Step 2
        setFinancialData(prev => ({
          ...prev,
          contractNumber: realContractNumber,
          receivedFrom: contractData.buyerName || '',
          amount: contractData.paidAmount || '',
          totalAmount: contractData.salePrice || '',
          cashAmount: contractData.paidAmount || '',
          remainingAmount: contractData.remainingAmount || '',
          currencyType: (contractData.term2Currency === 'دینار' || contractData.term2Currency === 'دولار') ? contractData.term2Currency : 'دولار',
          receiptDate: new Date().toISOString().split('T')[0],
          paymentPurpose: '', reason: '',
          receiverName: contractData.sellerName || '',
          payerName: contractData.buyerName || '',
          companyName: contractData.companyName || t('contracts.companyName'),
          companySubtitle: contractData.companySubtitle || t('contracts.subtitle'),
          companyPhone1: contractData.companyPhone1 || '',
          companyPhone2: contractData.companyPhone2 || '',
          companyManager: contractData.companyManager || '',
          companyCity: contractData.companyAddress || '',
        }))
        setActiveStep(2)
      } else {
        // Rent submission
        const saved = await addContract({
          contract_number: '', contract_date: contractData.contractDate,
          contract_type: 'rent', language: contractLang,
          seller_name: contractData.landlordName, seller_phone: contractData.landlordPhone,
          owner_id: property?.owner_id || property?.ownerId || null,
          buyer_name: contractData.tenantName, buyer_phone: contractData.tenantPhone,
          buyer_owner_id: selectedOwner?.id,
          listing_id: numId,
          sale_price: parseFloat(contractData.monthlyRent) || 0,
          notes: contractData.notes,
          rent_details: {
            companyName: contractData.companyName, companyOwner: contractData.companyOwner,
            companyPhone1: contractData.companyPhone1, companyPhone2: contractData.companyPhone2,
            companyManager: contractData.companyManager, companyAddress: contractData.companyAddress,
            companyLogo: companyLogo,
            contractNumber: contractData.contractNumber, contractDate: contractData.contractDate,
            landlordName: contractData.landlordName, landlordPhone: contractData.landlordPhone,
            tenantName: contractData.tenantName, tenantPhone: contractData.tenantPhone,
            propertyType: contractData.propertyType, houseNumber: contractData.houseNumber,
            sectorNumber: contractData.sectorNumber, sectorName: contractData.sectorName,
            parcelNumber: contractData.parcelNumber, chainNumber: contractData.chainNumber,
            district: contractData.district,
            floorNumber: contractData.floorNumber, apartmentNumber: contractData.apartmentNumber,
            monthlyRent: contractData.monthlyRent, rentCurrency: contractData.rentCurrency,
            rentStartDate: contractData.rentStartDate, rentEndDate: contractData.rentEndDate,
            rentDurationMonths: contractData.rentDurationMonths,
            depositAmount: contractData.depositAmount, paymentMethod: contractData.paymentMethod,
            term1Details: contractData.term1Details, term2Utilities: contractData.term2Utilities,
            term3Maintenance: contractData.term3Maintenance, term4Penalty: contractData.term4Penalty,
            term5Renewal: contractData.term5Renewal,
            landlordSignatureName: contractData.landlordSignatureName,
            tenantSignatureName: contractData.tenantSignatureName,
            witness1: contractData.witness1, witness2: contractData.witness2,
            notes: contractData.notes,
          },
        })
        usePropertyStore.getState().triggerListingsRefresh()
        navigate(`/contracts-archive?highlight=${saved.id}`)
      }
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
    } finally { setIsSubmitting(false) }
  }

  const handleFinancialSave = async () => {
    if (!financialData.receivedFrom) { alert(t('errors.fillReceiverName')); return }
    if (!financialData.totalAmount) { alert(t('errors.fillSalePrice')); return }
    setIsSubmitting(true)

    const financePayload = {
      contractNumber: financialData.contractNumber || contractData.contractNumber,
      contractDate: financialData.receiptDate, contractStep: 2, type: 'financial_receipt',
      receivedFrom: financialData.receivedFrom, paymentPurpose: financialData.paymentPurpose,
      reason: financialData.reason, amount: financialData.totalAmount,
      salePrice: financialData.totalAmount, totalAmount: financialData.totalAmount,
      cashAmount: financialData.cashAmount, remainingAmount: financialData.remainingAmount,
      receiptDate: financialData.receiptDate, term2Currency: financialData.currencyType,
      sellerName: financialData.receiverName, buyerName: financialData.payerName,
      payerName: financialData.payerName, receiverName: financialData.receiverName,
      companyName: financialData.companyName, companySubtitle: financialData.companySubtitle,
      companyPhone1: financialData.companyPhone1, companyPhone2: financialData.companyPhone2,
      companyCity: financialData.companyCity, companyAddress: financialData.companyCity,
      companyManager: financialData.companyManager, companyLogo: companyLogo,
      buyerSignatureName: financialData.payerName, sellerSignatureName: financialData.receiverName,
      notes: financialData.notes, contractLang,
    }

    try {
      if (savedContract?.id) {
        await updateContract(savedContract.id, { finance_details: financePayload, status: 'finished' })
        navigate(`/contracts-archive?highlight=${savedContract.id}`)
      } else {
        const fresh = await addContract({
          ...financePayload, contract_type: 'finance',
          sale_price: parseFloat(financePayload.totalAmount) || 0,
          buyer_name: financePayload.buyerName, buyer_phone: '',
          seller_name: financePayload.sellerName,
        })
        navigate(`/contracts-archive?highlight=${fresh.id}`)
      }
    } catch (e) {
      console.error('Step 2 Save Failed:', e)
      const serverErrors = e?.response?.data?.errors
      const serverMsg = e?.response?.data?.message || e?.message || 'Unknown error'
      if (serverErrors) {
        const detail = Object.entries(serverErrors).map(([k, v]) => `• ${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n')
        alert(t('errors.receiptSaveError') + ':\n' + detail)
      } else {
        alert(t('errors.errorOccurred') + ': ' + serverMsg)
      }
    } finally { setIsSubmitting(false) }
  }

  // ─── Helpers ───────────────────────────────────────────────────
  const formatDate = (dateStr) => {
    if (!dateStr) return '___________'
    const d = new Date(dateStr)
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
  }
  const formatCurrency = (amount) => !amount ? '___________' : Number(amount).toLocaleString()

  const isFormValid = isSale
    ? (contractData.buyerName && contractData.buyerPhone && contractData.salePrice && contractData.paidAmount)
    : (contractData.tenantName && contractData.tenantPhone && contractData.monthlyRent)

  // Rent translation helpers
  const rt = (key, fallback) => {
    const val = t(`rentContract.${key}`)
    return val && val !== `rentContract.${key}` ? val : fallback
  }
  const rtForLang = (lang, key, fallback, replacements = {}) => {
    const val = tForLang(lang, `rentContract.${key}`, replacements)
    return val && val !== `rentContract.${key}` ? val : fallback
  }

  // ─── Early Returns ─────────────────────────────────────────────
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
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-gray-600">{t('messages.loading')}</p>
        </div>
      </div>
    )
  }

  // ─── Computed ──────────────────────────────────────────────────
  const headerGradient = isSale
    ? (activeStep === 2 ? 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-500/30' : 'bg-gradient-to-r from-emerald-600 to-emerald-700 border-emerald-500/30')
    : 'bg-gradient-to-r from-blue-600 to-indigo-700 border-blue-500/30'
  const accentColor = isSale ? 'emerald' : 'blue'
  const ownerReturnUrl = isSale ? `/listings/sale/${propertyId}` : `/listings/rent/${propertyId}`

  // Shared input class
  const inputCls = 'w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-sm'
  const readonlyCls = 'w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed outline-none text-sm'

  // ─── Render ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-100">

      {/* ═══ HEADER ═══ */}
      <div className={`shadow-lg border-b ${headerGradient}`}>
        <div className="max-w-[1920px] mx-auto px-4 py-4">

          {/* Sale step indicator */}
          {isSale && (
            <div className="flex items-center justify-center mb-6">
              <div className="flex items-center w-full max-w-xl">
                <div className="relative flex flex-col items-center group flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-4 z-10 shadow-lg transition-colors ${activeStep >= 1 ? 'bg-white text-emerald-700 border-emerald-500' : 'bg-emerald-800/50 text-emerald-200 border-emerald-700/50'}`}>1</div>
                  <div className={`absolute top-12 text-xs font-bold uppercase tracking-wider ${activeStep >= 1 ? 'text-white' : 'text-emerald-200/60'}`}>{t('contracts.step1')}</div>
                </div>
                <div className="flex-1 h-1 bg-emerald-500/30 mx-[-5px] relative"><div className={`absolute inset-0 bg-white/20 ${activeStep === 1 ? 'animate-pulse' : ''}`}></div></div>
                <div className="relative flex flex-col items-center group flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-4 z-10 transition-colors ${activeStep >= 2 ? 'bg-white text-blue-700 border-blue-500 shadow-lg' : 'bg-emerald-800/50 text-emerald-200 border-emerald-700/50'}`}>2</div>
                  <div className={`absolute top-12 text-xs font-bold uppercase tracking-wider ${activeStep >= 2 ? 'text-white' : 'text-emerald-200/60'}`}>{t('contracts.step2')}</div>
                </div>
                <div className="flex-1 h-1 bg-emerald-500/30 mx-[-5px]"></div>
                <div className="relative flex flex-col items-center group">
                  <div className="w-10 h-10 rounded-full bg-emerald-800/50 text-emerald-200 flex items-center justify-center font-bold border-4 border-emerald-700/50 z-10"><CheckCircle2 className="w-5 h-5 opacity-40" /></div>
                  <div className="absolute top-12 text-xs font-bold text-emerald-200/60 uppercase tracking-wider">{t('contracts.finish')}</div>
                </div>
              </div>
            </div>
          )}

          {/* Title + Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  {isSale
                    ? (activeStep === 1 ? <><FileText className="w-5 h-5" /> {t('contracts.title')}</> : <><Receipt className="w-5 h-5" /> {t('contracts.receiptTitle')}</>)
                    : <><Home className="w-5 h-5" /> {rt('title', 'Rent Contract')}</>
                  }
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-white/80 text-sm">
                    {isSale && activeStep === 2
                      ? `${t('contracts.step2')}: ${t('contracts.linkingNotice')} #${contractData.contractNumber}`
                      : `${property.title}${property.type !== 'Building' ? ` • $${property.price?.toLocaleString()}` : ''}`
                    }
                  </p>
                  <div className="h-3 w-[1px] bg-white/20 mx-1"></div>
                  {/* Language Selector */}
                  <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-lg border border-white/20">
                    <Globe className="w-3 h-3 text-white/70 ml-1" />
                    {[{ code: 'badini', name: 'Ba' }, { code: 'en', name: 'En' }, { code: 'ar', name: 'Ar' }]
                      .filter(l => canUseContractLanguage(l.code))
                      .map(lang => (
                        <button key={lang.code} onClick={() => setContractLang(lang.code)}
                          className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${contractLang === lang.code ? 'bg-white text-gray-800 shadow-sm' : 'text-white/80 hover:bg-white/10'}`}>
                          {lang.name}
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 sm:gap-3">
              {isSale && activeStep === 2 ? (
                <>
                  <button onClick={handlePrint} className="px-3 sm:px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 transition-colors flex items-center gap-2">
                    <Printer className="w-4 h-4" /><span className="hidden sm:inline">{t('contracts.print') || 'Print'}</span>
                  </button>
                  <button onClick={handleFinancialSave} disabled={isSubmitting}
                    className="px-4 sm:px-5 py-2 bg-white text-blue-700 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-bold flex items-center gap-2 shadow-lg">
                    <Receipt className="w-4 h-4" />
                    {isSubmitting ? t('contracts.saving') : t('contracts.saveReceipt')}
                  </button>
                </>
              ) : (
                <>
                  <button onClick={handleDownloadPDF} disabled={!isFormValid}
                    className="px-3 sm:px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2">
                    <Download className="w-4 h-4" /><span className="hidden sm:inline">PDF</span>
                  </button>
                  <button onClick={handlePrint} disabled={!isFormValid}
                    className="px-3 sm:px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2">
                    <Printer className="w-4 h-4" /><span className="hidden sm:inline">{t('contracts.print') || 'Print'}</span>
                  </button>
                  <button onClick={handleSubmit} disabled={!isFormValid || isSubmitting}
                    className="px-4 sm:px-5 py-2 bg-white text-gray-800 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    {isSubmitting ? t('actions.loading') : (isSale ? t('contracts.completeSale') : rt('completeRent', 'Complete Rent'))}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ═══ MAIN CONTENT ═══ */}
      {activeStep === 1 ? (
        <div className="max-w-[1920px] mx-auto px-4 py-6 animate-in fade-in slide-in-from-left-4 duration-500">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* ════ LEFT: FORM ════ */}
            <div className="space-y-5 overflow-y-auto pr-1 custom-scrollbar" style={{ maxHeight: 'calc(100vh - 180px)' }}>
              <div className="bg-white rounded-2xl shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-5 flex items-center gap-2">
                  <FileText className={`w-5 h-5 text-${accentColor}-600`} />
                  {isSale ? t('contracts.contractDetails') : rt('contractDetails', 'Rent Contract Details')}
                </h2>

                {/* Property Preview Card */}
                <div className={`bg-${isSale ? 'gray' : 'blue'}-50 rounded-xl p-4 mb-6 flex gap-4 ${isSale ? '' : 'border border-blue-100'}`}>
                  {property.images?.[0] && <img src={property.images[0]} alt={property.title} className="w-20 h-20 rounded-lg object-cover" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium text-gray-900 truncate flex-1 min-w-0">{property.title}</h3>
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase tracking-tight flex-shrink-0 whitespace-nowrap"
                        style={{ color: getTypeColor(property?.type), backgroundColor: hexToRgba(getTypeColor(property?.type), 0.08), borderColor: hexToRgba(getTypeColor(property?.type), 0.25) }}>
                        {t(`property.${property?.type?.toLowerCase()}`) || property?.type}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-gray-500 mt-1"><MapPin size={12} /><span>{property.city}</span></div>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
                      <span className="flex items-center gap-1"><Bed size={12} /> {property.bedrooms}</span>
                      <span className="flex items-center gap-1"><Bath size={12} /> {property.bathrooms}</span>
                      <span className="flex items-center gap-1"><Square size={12} /> {property.area}m²</span>
                    </div>
                    {!isSale && (
                      <div className="mt-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                          <Home size={10} /> {t('listings.forRent') || 'For Rent'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-5">

                  {/* ── Company Info ── */}
                  <div className={`bg-gradient-to-r ${isSale ? 'from-emerald-50 to-teal-50 border-emerald-100' : 'from-blue-50 to-indigo-50 border-blue-100'} rounded-xl p-4 border`}>
                    <h4 className={`text-sm font-semibold ${isSale ? 'text-emerald-700' : 'text-blue-700'} mb-3 flex items-center gap-2`}>
                      <Building2 className="w-4 h-4" /> {t('contracts.companyInfo')}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.companyName')}</label>
                        <input type="text" value={contractData.companyName} onChange={e => handleInputChange('companyName', e.target.value)}
                          className={inputCls + ' text-right'} dir={contractLang === 'en' ? 'ltr' : 'rtl'} placeholder={t('placeholders.officeName')} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.phone')} 1</label>
                        <input type="tel" value={contractData.companyPhone1} onChange={e => handleInputChange('companyPhone1', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.phone1')} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.phone')} 2</label>
                        <input type="tel" value={contractData.companyPhone2} onChange={e => handleInputChange('companyPhone2', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.phone2')} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.companyManager')}</label>
                        <input type="text" value={contractData.companyManager} onChange={e => handleInputChange('companyManager', e.target.value)}
                          className={inputCls + ' text-right'} dir="rtl" placeholder={t('placeholders.managerName')} />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.address')}</label>
                        <input type="text" value={contractData.companyAddress} onChange={e => handleInputChange('companyAddress', e.target.value)}
                          className={inputCls + ' text-right'} dir="rtl" placeholder={t('placeholders.address')} />
                      </div>
                      {/* Logo Upload */}
                      <div className="sm:col-span-2">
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

                  {/* ── Contract # & Date ── */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.receiptNo')}</label>
                      <input type="text" value={contractData.contractNumber} readOnly className={readonlyCls + ' font-mono'} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.date')}</label>
                      <input type="date" value={contractData.contractDate} onChange={e => handleInputChange('contractDate', e.target.value)} className={inputCls} />
                    </div>
                  </div>

                  {/* ── Seller / Landlord (from listing owner) ── */}
                  <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                    <h4 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      {isSale ? t('contracts.seller') : rt('landlord', 'Landlord')} ({t('contracts.listingOwner') || 'Listing Owner'})
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('user.name') || 'Name'} *</label>
                        <input type="text" required
                          value={isSale ? contractData.sellerName : contractData.landlordName}
                          onChange={e => handleInputChange(isSale ? 'sellerName' : 'landlordName', e.target.value)}
                          className={inputCls} placeholder={isSale ? (t('placeholders.sellerName') || 'Seller full name') : (t('placeholders.landlordName') || 'Landlord full name')} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.phone') || 'Phone'} *</label>
                        <input type="tel" required
                          value={isSale ? contractData.sellerPhone : contractData.landlordPhone}
                          onChange={e => handleInputChange(isSale ? 'sellerPhone' : 'landlordPhone', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.phone') || 'Phone number'} />
                      </div>
                    </div>
                    <p className="text-xs text-blue-600 mt-2 px-1">✓ {t('contracts.autoFilledFromListingOwner') || 'Auto-filled from listing owner profile'}</p>
                  </div>

                  {/* ── Buyer / Tenant (from owner profile) ── */}
                  <div className={`${isSale ? 'bg-emerald-50 border-emerald-100' : 'bg-indigo-50 border-indigo-100'} rounded-xl p-4 border`}>
                    <h4 className={`text-sm font-semibold ${isSale ? 'text-emerald-700' : 'text-indigo-700'} mb-3 flex items-center gap-2`}>
                      <User className="w-4 h-4" />
                      {isSale ? t('contracts.buyer') : rt('tenant', 'Tenant')} *
                    </h4>
                    <div className="space-y-3">
                      <div className={`flex items-center gap-3 p-3 bg-gradient-to-r ${isSale ? 'from-emerald-100/50 to-emerald-50 border-emerald-200' : 'from-indigo-100/50 to-indigo-50 border-indigo-200'} rounded-lg border`}>
                        <div className={`w-10 h-10 rounded-full ${isSale ? 'bg-emerald-100' : 'bg-indigo-100'} flex items-center justify-center`}>
                          <User size={18} className={isSale ? 'text-emerald-600' : 'text-indigo-600'} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-gray-900 truncate">{selectedOwner?.name || t('owners.noOwnerSelected') || 'No owner selected'}</p>
                          <p className="text-xs text-gray-500">
                            {selectedOwner?.phone || selectedOwner?.default_phone || '--'}
                            {selectedOwner?.email && <> · {selectedOwner.email}</>}
                          </p>
                        </div>
                        <button type="button" onClick={() => navigate(`/owners?mode=select&returnUrl=${ownerReturnUrl}`)}
                          className={`px-3 py-1.5 text-xs font-semibold ${isSale ? 'text-emerald-600 border-emerald-300 hover:bg-emerald-50' : 'text-indigo-600 border-indigo-300 hover:bg-indigo-50'} border rounded-lg transition-colors`}>
                          {t('actions.change') || 'Change'}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('user.name') || 'Name'} *</label>
                          <input type="text" required
                            value={isSale ? contractData.buyerName : contractData.tenantName}
                            onChange={e => handleInputChange(isSale ? 'buyerName' : 'tenantName', e.target.value)}
                            className={inputCls} placeholder={isSale ? (t('placeholders.buyerName') || 'Buyer full name') : (t('placeholders.tenantName') || 'Tenant full name')} />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.phone') || 'Phone'} *</label>
                          <input type="tel" required
                            value={isSale ? contractData.buyerPhone : contractData.tenantPhone}
                            onChange={e => handleInputChange(isSale ? 'buyerPhone' : 'tenantPhone', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.phone') || 'Phone number'} />
                        </div>
                      </div>
                      <p className={`text-xs ${isSale ? 'text-emerald-600' : 'text-indigo-600'} px-1`}>✓ {t('contracts.autoFilledFromOwner') || 'Auto-filled from selected owner profile — you can edit if needed'}</p>
                    </div>
                  </div>

                  {/* ── Property Details ── */}
                  <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                    <h4 className="text-sm font-semibold text-amber-700 mb-3 flex items-center gap-2">
                      <Building2 className="w-4 h-4" /> {t('contracts.propertyInfo')}
                    </h4>

                    {/* Sale: Unit Type Selection */}
                    {isSale && (
                      <div className="flex gap-4 mb-4 bg-white p-3 rounded-lg border border-amber-200">
                        <label className="text-sm font-medium text-gray-700">{t('contracts.unitType')}:</label>
                        {['donum', 'nolk', 'meter'].map(u => (
                          <label key={u} className="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="unitType" value={u} checked={contractData.unitType === u}
                              onChange={e => handleInputChange('unitType', e.target.value)} className="w-4 h-4 text-amber-600" />
                            <span className="text-sm">{t(`contracts.${u}`)}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('property.type')}</label>
                        <TypeSelect value={contractData.propertyType} onChange={name => handleInputChange('propertyType', name)}
                          className={inputCls} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.houseNo')}</label>
                        <input type="text" value={contractData.houseNumber} onChange={e => handleInputChange('houseNumber', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.houseNumber')} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.chainNo')}</label>
                        <input type="text" value={contractData.chainNumber} onChange={e => handleInputChange('chainNumber', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.registrationNumber')} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.district')}</label>
                        <input type="text" value={contractData.district} onChange={e => handleInputChange('district', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.district')} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.parcelNo')}</label>
                        <input type="text" value={contractData.parcelNumber} onChange={e => handleInputChange('parcelNumber', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.parcelNumber')} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.sectorNo')}</label>
                        <input type="text" value={contractData.sectorNumber} onChange={e => handleInputChange('sectorNumber', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.sectorNumber')} />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.sectorName')}</label>
                        <input type="text" value={contractData.sectorName} onChange={e => handleInputChange('sectorName', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.sectorName')} />
                      </div>
                    </div>
                  </div>

                  {/* ── Sale: Payment Details ── */}
                  {isSale && (
                    <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                      <h4 className="text-sm font-semibold text-purple-700 mb-3 flex items-center gap-2">
                        <DollarSign className="w-4 h-4" /> {t('contracts.paymentInfo')}
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.salePrice')} ($) *</label>
                          <input type="number" value={contractData.salePrice} onChange={e => handleInputChange('salePrice', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.salePrice')} required />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.paidAmount')} ($) *</label>
                          <input type="number" value={contractData.paidAmount} onChange={e => handleInputChange('paidAmount', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.paidAmount')} required />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.remainingAmount')} ($)</label>
                          <input type="number" value={contractData.remainingAmount} readOnly className={readonlyCls} />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.deadline')}</label>
                          <input type="date" value={contractData.paymentDeadline} onChange={e => handleInputChange('paymentDeadline', e.target.value)}
                            className={inputCls} />
                        </div>
                      </div>
                      <div className="mt-3">
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.vacateDate')}</label>
                        <input type="date" value={contractData.vacateDate} onChange={e => handleInputChange('vacateDate', e.target.value)} className={inputCls} />
                      </div>
                    </div>
                  )}

                  {/* ── Rent: Rent Details ── */}
                  {!isSale && (
                    <div className="bg-teal-50 rounded-xl p-4 border border-teal-100">
                      <h4 className="text-sm font-semibold text-teal-700 mb-3 flex items-center gap-2">
                        <DollarSign className="w-4 h-4" /> {rt('rentDetails', 'Rent Details')}
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{rt('monthlyRent', 'Monthly Rent')} *</label>
                          <input type="number" value={contractData.monthlyRent} onChange={e => handleInputChange('monthlyRent', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.monthlyRent')} required />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.currency')}</label>
                          <select value={contractData.rentCurrency} onChange={e => handleInputChange('rentCurrency', e.target.value)} className={inputCls}>
                            <option value="Dollar">{t('contracts.dollar')}</option>
                            <option value="Dinar">{t('contracts.dinar')}</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{rt('deposit', 'Security Deposit')}</label>
                          <input type="number" value={contractData.depositAmount} onChange={e => handleInputChange('depositAmount', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.depositAmount')} />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{rt('startDate', 'Start Date')}</label>
                          <input type="date" value={contractData.rentStartDate} onChange={e => handleInputChange('rentStartDate', e.target.value)} className={inputCls} />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{rt('duration', 'Duration (Months)')}</label>
                          <input type="number" value={contractData.rentDurationMonths} onChange={e => handleInputChange('rentDurationMonths', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.rentDuration')} />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{rt('endDate', 'End Date')}</label>
                          <input type="date" value={contractData.rentEndDate} readOnly className={readonlyCls} />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-xs font-medium text-gray-600 mb-1">{rt('paymentMethod', 'Payment Method')}</label>
                          <div className="flex gap-4 bg-white p-3 rounded-lg border border-teal-200">
                            {['cash', 'bank', 'check'].map(method => (
                              <label key={method} className="flex items-center gap-2 cursor-pointer">
                                <input type="radio" name="paymentMethod" value={method} checked={contractData.paymentMethod === method}
                                  onChange={e => handleInputChange('paymentMethod', e.target.value)} className="w-4 h-4 text-teal-600" />
                                <span className="text-sm capitalize">{rt(`method_${method}`, method === 'cash' ? 'Cash' : method === 'bank' ? 'Bank Transfer' : 'Check')}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── Sale: Contract Terms ── */}
                  {isSale && (
                    <div className="bg-rose-50 rounded-xl p-4 border border-rose-100">
                      <h4 className="text-sm font-semibold text-rose-700 mb-3 flex items-center gap-2">
                        <FileText className="w-4 h-4" /> {t('contracts.terms')}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term2Label')}</label>
                          <input type="text" value={contractData.term2Details} onChange={e => handleInputChange('term2Details', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.term2Details')} dir="rtl" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term2Currency')}</label>
                          <input type="text" value={contractData.term2Currency} onChange={e => handleInputChange('term2Currency', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.currency')} dir="rtl" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term3Label')}</label>
                          <input type="text" value={contractData.term3Penalty} onChange={e => handleInputChange('term3Penalty', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.penaltySeller')} dir="rtl" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term5Label')}</label>
                          <input type="text" value={contractData.term5Details} onChange={e => handleInputChange('term5Details', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.saleCosts')} dir="rtl" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term4Label')}</label>
                          <input type="text" value={contractData.guarantor} onChange={e => handleInputChange('guarantor', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.guarantor')} dir="rtl" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term7Percent')}</label>
                          <input type="text" value={contractData.commissionPercent} onChange={e => handleInputChange('commissionPercent', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.commissionPercent')} />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term7Broker')}</label>
                          <input type="text" value={contractData.brokerName} onChange={e => handleInputChange('brokerName', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.brokerName')} dir="rtl" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term9Label')}</label>
                          <input type="text" value={contractData.witnessDetails} onChange={e => handleInputChange('witnessDetails', e.target.value)}
                            className={inputCls} placeholder={t('placeholders.witnessDetails')} dir="rtl" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── Signatures ── */}
                  <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                    <h4 className="text-sm font-semibold text-indigo-700 mb-3 flex items-center gap-2">
                      <User className="w-4 h-4" /> {t('contracts.signatures')}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{isSale ? t('contracts.sellerSig') : rt('landlordSig', 'Landlord Signature')}</label>
                        <input type="text"
                          value={isSale ? contractData.sellerSignatureName : contractData.landlordSignatureName}
                          onChange={e => handleInputChange(isSale ? 'sellerSignatureName' : 'landlordSignatureName', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.sellerSignature')} dir="rtl" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{isSale ? t('contracts.buyerSig') : rt('tenantSig', 'Tenant Signature')}</label>
                        <input type="text"
                          value={isSale ? contractData.buyerSignatureName : contractData.tenantSignatureName}
                          onChange={e => handleInputChange(isSale ? 'buyerSignatureName' : 'tenantSignatureName', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.buyerSignature')} dir="rtl" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.witness1')}</label>
                        <input type="text" value={contractData.witness1} onChange={e => handleInputChange('witness1', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.witness1')} dir="rtl" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.witness2')}</label>
                        <input type="text" value={contractData.witness2} onChange={e => handleInputChange('witness2', e.target.value)}
                          className={inputCls} placeholder={t('placeholders.witness2')} dir="rtl" />
                      </div>
                    </div>
                  </div>

                  {/* ── Notes ── */}
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">
                      {t('contracts.notes')}
                      <span className="ml-2 text-xs text-gray-400 font-normal">(max 4 lines)</span>
                    </label>
                    <textarea value={contractData.notes} rows={4}
                      onChange={e => { if (e.target.value.split('\n').length > 4) return; handleInputChange('notes', e.target.value) }}
                      onKeyDown={e => { if (e.key === 'Enter' && contractData.notes.split('\n').length >= 4) e.preventDefault() }}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none resize-none text-sm"
                      placeholder={t('placeholders.notes')} dir={contractLang === 'en' ? 'ltr' : 'rtl'} />
                    <div className="flex justify-end mt-0.5">
                      <span className={`text-xs ${contractData.notes.split('\n').length >= 4 ? 'text-red-400 font-semibold' : 'text-gray-400'}`}>
                        {contractData.notes.split('\n').length} / 4 lines
                      </span>
                    </div>
                  </div>

                </div>
              </div>
            </div>

            {/* ════ RIGHT: PREVIEW ════ */}
            <div className="lg:sticky lg:top-6 lg:self-start">
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="bg-gray-50 px-6 py-3 border-b flex items-center justify-between">
                  <h2 className="font-semibold text-gray-700 flex items-center gap-2">
                    <FileText className={`w-4 h-4 text-${accentColor}-600`} />
                    {t('contracts.previewTitle')}
                  </h2>
                  <span className="text-xs text-gray-500">{t('contracts.livePreview')}</span>
                </div>

                <div className="overflow-hidden bg-gray-200 p-4 flex justify-center">
                  <div style={{ transform: 'scale(0.55)', transformOrigin: 'top center', marginBottom: '-133.65mm' }}>
                    <div ref={contractRef} className="bg-white shadow-lg" style={{ width: '210mm', height: '297mm', overflow: 'hidden' }}>
                      {isSale ? (
                        <SaleContractPaper contract={{ ...contractData, companyLogo }} lang={contractLang} raw />
                      ) : (
                        <RentContractPaper contract={{ ...contractData, companyLogo }} lang={contractLang} raw />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      ) : (
        /* ═══ SALE STEP 2: FINANCIAL RECEIPT ═══ */
        <main className="max-w-[1400px] mx-auto p-4 lg:p-6 animate-in fade-in slide-in-from-right-4 duration-500">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

            {/* LEFT: Financial Form */}
            <div className="space-y-4">
              {/* Company Settings */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h3 className="text-sm font-bold text-gray-700 mb-4 pb-2 border-b border-gray-100 flex items-center gap-2">
                  <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-xs">🏢</span>
                  {t('contracts.companyInfo')}
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companyName')}</label>
                    <input type="text" value={financialData.companyName} onChange={e => handleFinancialInput('companyName', e.target.value)}
                      className={inputCls + ' text-right'} dir="rtl" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companySubtitle') || t('contracts.subtitle')}</label>
                    <input type="text" value={financialData.companySubtitle} onChange={e => handleFinancialInput('companySubtitle', e.target.value)}
                      className={inputCls + ' text-right'} dir="rtl" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companyManager')}</label>
                    <input type="text" value={financialData.companyManager} onChange={e => handleFinancialInput('companyManager', e.target.value)}
                      className={inputCls + ' text-right'} dir="rtl" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.city')}</label>
                    <input type="text" value={financialData.companyCity} onChange={e => handleFinancialInput('companyCity', e.target.value)}
                      className={inputCls + ' text-right'} dir="rtl" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.phone1')}</label>
                    <input type="text" value={financialData.companyPhone1} onChange={e => handleFinancialInput('companyPhone1', e.target.value)}
                      className={inputCls + ' font-mono'} dir="ltr" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.phone2')}</label>
                    <input type="text" value={financialData.companyPhone2} onChange={e => handleFinancialInput('companyPhone2', e.target.value)}
                      className={inputCls + ' font-mono'} dir="ltr" />
                  </div>
                </div>
              </div>

              {/* Receipt Info */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="text-sm font-bold text-gray-700 mb-5 pb-2 border-b border-gray-100 flex items-center gap-2">
                  <span className="w-6 h-6 bg-green-100 text-green-600 rounded-lg flex items-center justify-center text-xs">📋</span>
                  {t('contracts.receiptInfo')}
                </h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.date')}</label>
                      <input type="date" value={financialData.receiptDate} onChange={e => handleFinancialInput('receiptDate', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.receiptNo')}</label>
                      <input type="text" value={financialData.contractNumber} readOnly className={readonlyCls + ' font-mono text-center'} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.payerName')}</label>
                      <input type="text" value={financialData.payerName} onChange={e => handleFinancialInput('payerName', e.target.value)}
                        className={inputCls + ' text-right'} dir="rtl" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.receiverName')}</label>
                      <input type="text" value={financialData.receiverName} onChange={e => handleFinancialInput('receiverName', e.target.value)}
                        className={inputCls + ' text-right'} dir="rtl" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.receivedFrom')}</label>
                    <input type="text" value={financialData.receivedFrom} onChange={e => handleFinancialInput('receivedFrom', e.target.value)}
                      placeholder={t('contracts.payerName')} className={inputCls + ' text-right'} dir="rtl" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.totalAmount')}</label>
                      <input type="number" value={financialData.totalAmount} onChange={e => handleFinancialInput('totalAmount', e.target.value)}
                        className={inputCls + ' font-mono'} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.currency')}</label>
                      <select value={financialData.currencyType || t('contracts.dollar')} onChange={e => handleFinancialInput('currencyType', e.target.value)}
                        className={inputCls + ' font-bold text-right'}>
                        <option value={t('contracts.dollar')}>{t('contracts.dollar')}</option>
                        <option value={t('contracts.dinar')}>{t('contracts.dinar')}</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.cashAmount')}</label>
                      <input type="number" value={financialData.cashAmount} onChange={e => handleFinancialInput('cashAmount', e.target.value)}
                        className={inputCls + ' font-mono'} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.remainingAmount')}</label>
                      <input type="number" value={financialData.remainingAmount} readOnly
                        className="w-full px-3 py-2 border border-red-100 rounded-lg text-sm bg-red-50 text-red-600 font-bold font-mono" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.paymentPurpose')}</label>
                    <input type="text" value={financialData.paymentPurpose} onChange={e => handleFinancialInput('paymentPurpose', e.target.value)}
                      placeholder={t('contracts.paymentPurpose')} className={inputCls + ' text-right'} dir="rtl" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.reason')}</label>
                    <input type="text" value={financialData.reason} onChange={e => handleFinancialInput('reason', e.target.value)}
                      placeholder={t('contracts.reason')} className={inputCls + ' text-right'} dir="rtl" />
                  </div>
                </div>

                {/* Bottom Save Button */}
                <div className="mt-8 pt-6 border-t border-gray-100">
                  <button onClick={handleFinancialSave} disabled={isSubmitting}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-xl shadow-blue-100 active:scale-[0.98] transition-all flex items-center justify-center gap-3 text-lg">
                    {isSubmitting ? (
                      <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>{t('contracts.saving')}</>
                    ) : t('contracts.saveAndFinish')}
                  </button>
                  <p className="text-center text-gray-400 text-xs mt-4 font-medium">
                    {t('contracts.linkingNotice')} #{contractData.contractNumber}
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT: Receipt Preview */}
            <div className="xl:sticky xl:top-24 xl:self-start">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                  <span className="text-xs font-bold text-gray-700">{t('contracts.receiptPreview')}</span>
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                    <div className="w-2 h-2 rounded-full bg-blue-300"></div>
                  </div>
                </div>
                <div className="overflow-hidden bg-gray-200 p-4 sm:p-6 flex justify-center border-t border-b border-gray-300 relative" style={{ maxHeight: '600px' }}>
                  <div ref={receiptPreviewRef} className="shadow-2xl bg-white shrink-0 flex flex-col items-center"
                    style={{ width: '210mm', height: '297mm', transform: 'scale(0.6)', transformOrigin: 'top center', marginBottom: '-118.8mm', paddingTop: '3px' }}>
                    <FinancialReceiptA5 contract={{ ...financialData, companyLogo }} lang={contractLang} />
                  </div>
                </div>
                <div className="p-4 bg-blue-50 border-t border-blue-100 flex items-center gap-3">
                  <Receipt className="w-5 h-5 text-blue-600" />
                  <p className="text-[10px] text-blue-700 font-bold leading-relaxed" dir="rtl">{t('contracts.linkingNotice')}</p>
                </div>
              </div>
            </div>

          </div>
        </main>
      )}

      {/* ═══ SALE: STEP 1 COMPLETE MODAL ═══ */}
      {isSale && activeStep === 1 && savedContract && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[99999] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-10 duration-500">
            <div className="bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 p-10 text-center relative">
              <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <path d="M0 0 L100 100 M100 0 L0 100" stroke="currentColor" strokeWidth="0.5" />
                </svg>
              </div>
              <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-white/40 shadow-inner backdrop-blur-sm">
                <CheckCircle2 className="w-12 h-12 text-white" />
              </div>
              <h2 className="text-3xl font-black text-white mb-2 tracking-tight">{t('contracts.step1Complete')}</h2>
              <p className="text-emerald-50 font-medium opacity-90">{t('contracts.step1SuccessDesc', { number: savedContract.contractNumber })}</p>
            </div>
            <div className="p-10">
              <div className="space-y-6">
                <div className="text-center space-y-2 mb-8">
                  <h3 className="text-gray-900 text-xl font-bold">{t('contracts.nextStep')}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{t('contracts.step2PromptDesc')}</p>
                </div>
                <div className="grid gap-4">
                  <button onClick={() => setActiveStep(2)}
                    className="group relative flex items-center justify-between bg-blue-600 hover:bg-blue-700 text-white p-6 rounded-3xl transition-all duration-300 shadow-xl shadow-blue-200 hover:shadow-blue-300 hover:-translate-y-1">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center font-bold text-xl group-hover:scale-110 transition-transform">2</div>
                      <div className="text-left">
                        <div className="font-bold text-lg">{t('contracts.continueToStep2')}</div>
                        <div className="text-blue-100 text-xs font-medium uppercase tracking-widest">{t('contracts.financeReceipt')}</div>
                      </div>
                    </div>
                    <ArrowLeft className="w-6 h-6 rotate-180 group-hover:translate-x-2 transition-transform" />
                  </button>
                  <button onClick={() => navigate(`/contracts-archive?highlight=${savedContract.id}`)}
                    className="flex items-center justify-center gap-3 w-full py-5 px-6 rounded-3xl text-gray-600 font-bold hover:bg-gray-50 hover:text-gray-900 transition-all border-2 border-transparent hover:border-gray-200">
                    {t('contracts.finishStep1')}
                    <ArrowLeft className="w-4 h-4 rotate-180" />
                  </button>
                </div>
              </div>
              <div className="mt-10 flex items-center justify-center gap-3">
                <div className="w-10 h-1.5 rounded-full bg-emerald-500"></div>
                <div className="w-10 h-1.5 rounded-full bg-blue-200 animate-pulse"></div>
                <div className="w-10 h-1.5 rounded-full bg-gray-100"></div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
