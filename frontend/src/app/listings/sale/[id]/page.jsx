'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuthStore } from '../../../../lib/auth'
import { usePropertyStore, useContractStore, useLanguageStore, useListingTypeStore } from '../../../../lib/data'
import { apiClient } from '../../../../lib/api'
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
  Receipt,
  Save,
  Globe,
} from 'lucide-react'
import FinancialReceiptA5 from '../../../../components/FinancialReceiptA5'
import OwnerSelectionModal from '../../../../components/OwnerSelectionModal'
import TypeSelect from '../../../../components/TypeSelect'

export default function SaleContractPage() {
  const router = useRouter()
  const params = useParams()
  const propertyId = params.id
  const contractRef = useRef(null)
  const contractPreviewRef = useRef(null)

  const { user, canUseContractLanguage } = useAuthStore()
  const { getPropertyById, archiveProperty } = usePropertyStore()
  const { addContract, getNextContractNumber, updateContract } = useContractStore()
  const { t, language, tForLang } = useLanguageStore()
  const { fetchTypes: fetchListingTypes } = useListingTypeStore()
  const [contractLang, setContractLang] = useState(language)

  const [property, setProperty] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [companyLogo, setCompanyLogo] = useState(null)
  const [savedContract, setSavedContract] = useState(null)
  const [activeStep, setActiveStep] = useState(1) // 1: Land, 2: Finance
  const [selectedSellerOwner, setSelectedSellerOwner] = useState(null) // seller profile - REQUIRED
  const [showSellerOwnerModal, setShowSellerOwnerModal] = useState(false)
  const [selectedBuyerOwner, setSelectedBuyerOwner] = useState(null) // buyer profile - REQUIRED
  const [showBuyerOwnerModal, setShowBuyerOwnerModal] = useState(false)

  // Sync contract language with user preference or system language
  useEffect(() => { fetchListingTypes() }, [])

  useEffect(() => {
    if (user?.contractLanguage) {
      setContractLang(user.contractLanguage)
    } else {
      setContractLang(language)
    }
  }, [language, user])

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

  const [financialData, setFinancialData] = useState({
    companyName: '',
    companySubtitle: '',
    companyManager: '',
    companyCity: '',
    companyPhone1: '',
    companyPhone2: '',
    contractNumber: '',
    receiptDate: new Date().toISOString().split('T')[0],
    currencyType: '',
    amount: '',
    receivedFrom: '',
    paymentPurpose: '',
    reason: '',
    totalAmount: '',
    cashAmount: '',
    remainingAmount: '',
    payerName: '',
    receiverName: '',
    notes: '',
  })

  const [contractData, setContractData] = useState({
    // Company Info
    companyName: '',
    companyOwner: '',
    companyPhone1: '',
    companyPhone2: '',
    companyManager: '',  // Manager/Representative
    companyAddress: '',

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
    term3Penalty: '',       // Term 3 - penalty amount if seller backs out
    guarantor: '',           // Term 4 - کەفل
    commissionPercent: '',   // Term 7 - commission percentage
    brokerName: '',          // Term 7 - broker/agent name
    witnessDetails: '',      // Term 9 - witness info
    term2Details: '',        // Term 2 - sale price agreement details (first input)
    term2Currency: '',       // Term 2 - currency type (second input - وەڵت دەسیج)
    term5Details: '',        // Term 5 - selling costs details

    // Signature Names
    sellerSignatureName: '', // Seller's full name for signature
    buyerSignatureName: '',  // Buyer's full name for signature
    witness1: '',            // Witness 1 name for signature
    witness2: ''             // Witness 2 name for signature
  })

  useEffect(() => {
    if (!propertyId) return
    const numId = parseInt(propertyId, 10)

    const applyProp = (prop) => {
      setProperty(prop)
      setNotFound(false)
      // Pre-select owner profile if available
      if (prop.owner) {
        setSelectedOwner(prop.owner)
      } else if (prop.owner_id || prop.ownerId) {
        setSelectedOwner({ id: prop.owner_id || prop.ownerId, name: prop.ownerName || prop.owner_name || '', phone: prop.ownerPhone || prop.owner_phone || '', default_phone: prop.ownerPhone || prop.owner_phone || '' })
      }
      const ownerPhone = prop.owner?.default_phone || prop.owner?.phone || prop.ownerPhone || prop.owner_phone || ''
      setContractData(prev => ({
        ...prev,
        contractNumber: getNextContractNumber(user?.id),
        sellerName: prop.ownerName || prop.owner_name || '',
        sellerPhone: ownerPhone,
        sellerSignatureName: prop.ownerName || prop.owner_name || '',
        propertyType: prop.type || 'House',

        houseNumber: prop.areaNumber || prop.area_number || '',
        sectorName: prop.city || '',
        areaMeter: prop.area?.toString() || '',
        salePrice: prop.price?.toString() || ''
      }))
    }

    // Try from store first (instant if already loaded)
    const storeProps = getPropertyById(numId)
    if (storeProps) {
      applyProp(storeProps)
      return
    }

    // Fallback: fetch single listing directly from API (handles page refresh)
    apiClient.get(`/listings/${numId}`)
      .then(data => {
        if (data && data.id) {
          applyProp(data)
        } else {
          setNotFound(true)
        }
      })
      .catch(() => setNotFound(true))
  }, [propertyId, getPropertyById, user?.id, getNextContractNumber])

  const handleInputChange = (field, value) => {
    setContractData(prev => {
      const newData = { ...prev, [field]: value }

      // Auto-calculate remaining amount
      if (field === 'salePrice' || field === 'paidAmount') {
        const sale = parseFloat(field === 'salePrice' ? value : newData.salePrice) || 0
        const paid = parseFloat(field === 'paidAmount' ? value : newData.paidAmount) || 0
        newData.remainingAmount = Math.max(0, sale - paid).toString()
      }

      // Auto-sync names to signature fields
      if (field === 'sellerName') {
        newData.sellerSignatureName = value
      }
      if (field === 'buyerName') {
        newData.buyerSignatureName = value
      }

      return newData
    })
  }

  // Handle buyer owner selection
  const handleBuyerOwnerSelect = (owner) => {
    setSelectedBuyerOwner(owner)
    const buyerPhone = owner.default_phone || owner.phone || ''
    setContractData(prev => ({
      ...prev,
      buyerName: owner.name || '',
      buyerPhone: buyerPhone,
      buyerSignatureName: owner.name || ''
    }))
    setShowBuyerOwnerModal(false)
  }

  // Handle seller owner selection
  const handleSellerOwnerSelect = (owner) => {
    setSelectedSellerOwner(owner)
    const sellerPhone = owner.default_phone || owner.phone || ''
    setContractData(prev => ({
      ...prev,
      sellerName: owner.name || '',
      sellerPhone: sellerPhone,
      sellerSignatureName: owner.name || ''
    }))
    setShowSellerOwnerModal(false)
  }



  const handlePrint = async () => {
    try {
      const isReceipt = activeStep === 2
      const html2canvas = (await import('html2canvas')).default
      const element = isReceipt ? contractPreviewRef.current : contractRef.current // Use the correct ref

      if (!element) return

      // Capture the preview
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

      if (isReceipt) {
        // Step 2 Finance Receipt Print (Matches Archive Exactly)
        printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Financial Receipt - ${financialData.contractNumber || ''}</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 0;
        }
        * { margin:0; padding:0; box-sizing: border-box; }
        body { 
            width: 210mm; 
            height: 297mm; 
            margin: 0; 
            display: flex; 
            flex-direction: column;
            align-items: center; 
            padding-top: 1px; 
            background: white; 
        }
        img { 
            width: calc(210mm - 2px); 
            height: auto; 
            object-fit: contain; 
        }
    </style>
</head>
<body>
    <img src="${imgData}" />
</body>
</html>
`)
      } else {
        // Step 1 Land Contract Print
        printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>هەڤبەستا فروتنێ - ${contractData.contractNumber || ''}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        @page { size: A4; margin: 0; }
        html, body { width: 210mm; height: 297mm; overflow: hidden; }
        body { 
            display: flex; 
            justify-content: center; 
            align-items: center; 
            padding: 1px; 
        }
        img { 
            width: calc(210mm - 2px); 
            height: calc(297mm - 2px); 
            object-fit: fill; 
        }
    </style>
</head>
<body>
    <img src="${imgData}" />
</body>
</html>
`)
      }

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
      const sellerName = contractData.sellerName || 'seller'
      const dateStr = contractData.contractDate || new Date().toISOString().split('T')[0]
      const filename = `Contract_${contractNum}_${sellerName}_${dateStr}.pdf`

      // Capture the preview as-is — no style overrides
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        scrollY: 0,
        scrollX: 0,
        backgroundColor: '#ffffff',
      })

      const imgData = canvas.toDataURL('image/jpeg', 0.95)

      // Single A4 page PDF — matches Contract Archive exactly
      const pdf = new jsPDF('p', 'mm', 'a4')
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297)
      pdf.save(filename)
    } catch (error) {
      console.error('PDF generation failed:', error)
      alert(t('errors.pdfFailed'))
    }
  }

  const handleSubmit = async () => {
    // ENFORCE: Must select seller from Owner Profile
    if (!selectedSellerOwner) {
      alert(t('errors.selectSellerOwner') || 'You must select a Seller from Owner Profiles first!')
      return
    }
    // ENFORCE: Must select buyer from Owner Profile
    if (!selectedBuyerOwner) {
      alert(t('errors.selectBuyerOwner') || 'You must select a Buyer from Owner Profiles first!')
      return
    }
    if (!contractData.buyerName || !contractData.buyerPhone || !contractData.salePrice) {
      alert(t('errors.fillRequired'))
      return
    }

    setIsSubmitting(true)

    try {
      const numId = parseInt(propertyId, 10)

      // Save contract to database first
      console.log('💾 Saving contract with land_details:', {
        hasLandDetails: true,
        propertyType: contractData.propertyType,
        companyName: contractData.companyName,
        term2Details: contractData.term2Details,
      })
      const saved = await addContract({
        // Use snake_case — backend expects these
        contract_number: contractData.contractNumber,
        contract_date: contractData.contractDate,
        contract_type: 'standard',
        language: contractLang,

        seller_name: contractData.sellerName,
        seller_phone: contractData.sellerPhone,
        owner_id: selectedSellerOwner?.id,  // Link seller owner profile - REQUIRED
        buyer_owner_id: selectedBuyerOwner?.id,  // Link buyer owner profile - REQUIRED
        buyer_name: contractData.buyerName,
        buyer_phone: contractData.buyerPhone,

        listing_id: numId,
        sale_price: contractData.salePrice,

        paid_amount: contractData.paidAmount,
        remaining_amount: contractData.remainingAmount,
        notes: contractData.notes,

        // Store ALL land contract form data as JSON (mirrors receipt_data for finance)
        land_details: {
          companyName: contractData.companyName,
          companyOwner: contractData.companyOwner,
          companyPhone1: contractData.companyPhone1,
          companyPhone2: contractData.companyPhone2,
          companyManager: contractData.companyManager,
          companyAddress: contractData.companyAddress,
          companyLogo: companyLogo,
          contractNumber: contractData.contractNumber,
          contractDate: contractData.contractDate,
          sellerName: contractData.sellerName,
          sellerPhone: contractData.sellerPhone,
          buyerName: contractData.buyerName,
          buyerPhone: contractData.buyerPhone,
          propertyType: contractData.propertyType,
          houseNumber: contractData.houseNumber,
          sectorNumber: contractData.sectorNumber,
          sectorName: contractData.sectorName,
          parcelNumber: contractData.parcelNumber,
          registrationNumber: contractData.registrationNumber,
          areaDonum: contractData.areaDonum,
          areaMeter: contractData.areaMeter,
          chainNumber: contractData.chainNumber,
          district: contractData.district,
          unitType: contractData.unitType,
          salePrice: contractData.salePrice,
          paidAmount: contractData.paidAmount,
          remainingAmount: contractData.remainingAmount,
          paymentDeadline: contractData.paymentDeadline,
          vacateDate: contractData.vacateDate,
          term2Details: contractData.term2Details,
          term2Currency: contractData.term2Currency,
          term3Penalty: contractData.term3Penalty,
          guarantor: contractData.guarantor,
          term5Details: contractData.term5Details,
          commissionPercent: contractData.commissionPercent,
          brokerName: contractData.brokerName,
          witnessDetails: contractData.witnessDetails,
          sellerSignatureName: contractData.sellerSignatureName,
          buyerSignatureName: contractData.buyerSignatureName,
          witness1: contractData.witness1,
          witness2: contractData.witness2,
          notes: contractData.notes,
        },
      })

      console.log('✅ Contract saved! Response has land data:', {
        hasLandContract: !!saved.landContract,
        hasContractData: !!saved.landContract?.contract_data,
        propertyType: saved.propertyType,
        companyName: saved.companyName,
        term2Details: saved.term2Details,
      })

      setSavedContract(saved)

      // Cause Listings page arrays to refresh immediately and remove this property as it is now sold
      usePropertyStore.getState().triggerListingsRefresh()

      // NOTE: The backend ContractService.createContract() already sets listing_status='archived'
      // and handles building sync + sales history. No need to call archiveProperty() again.

      // Pre-populate financial data for Step 2
      setFinancialData(prev => ({
        ...prev,
        contractNumber: contractData.contractNumber || '',
        receivedFrom: contractData.buyerName || '',
        amount: contractData.paidAmount || '',
        totalAmount: contractData.salePrice || '',
        cashAmount: contractData.paidAmount || '',
        remainingAmount: contractData.remainingAmount || '',
        currencyType: (contractData.term2Currency === 'دینار' || contractData.term2Currency === 'دولار') ? contractData.term2Currency : 'دولار',
        receiptDate: new Date().toISOString().split('T')[0],
        paymentPurpose: '',
        reason: '',
        receiverName: contractData.sellerName || '',
        payerName: contractData.buyerName || '',
        companyName: contractData.companyName || t('contracts.companyName'),
        companySubtitle: contractData.companySubtitle || t('contracts.subtitle'),
        companyPhone1: contractData.companyPhone1 || '',
        companyPhone2: contractData.companyPhone2 || '',
        companyManager: contractData.companyManager || '',
        companyCity: contractData.companyAddress || '',
      }))

      // Move to Step 2
      setActiveStep(2)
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

  const handleFinancialInput = (field, value) => {
    setFinancialData(prev => {
      const newData = { ...prev, [field]: value }
      if (field === 'totalAmount' || field === 'cashAmount') {
        const total = parseFloat(field === 'totalAmount' ? value : newData.totalAmount) || 0
        const cash = parseFloat(field === 'cashAmount' ? value : newData.cashAmount) || 0
        newData.remainingAmount = Math.max(0, total - cash).toString()
        // Sync amount to totalAmount as per user requirement for the dinar box display
        newData.amount = newData.totalAmount
      }
      return newData
    })
  }


  const handleFinancialSave = async () => {
    if (!financialData.receivedFrom) {
      alert(t('errors.fillReceiverName'))
      return
    }
    if (!financialData.totalAmount) {
      alert(t('errors.fillSalePrice'))
      return
    }
    setIsSubmitting(true)

    const financePayload = {
      contractNumber: financialData.contractNumber || contractData.contractNumber,
      contractDate: financialData.receiptDate,
      contractStep: 2,
      type: 'financial_receipt',
      receivedFrom: financialData.receivedFrom,
      paymentPurpose: financialData.paymentPurpose,
      reason: financialData.reason,
      amount: financialData.totalAmount,
      salePrice: financialData.totalAmount,
      totalAmount: financialData.totalAmount,
      cashAmount: financialData.cashAmount,
      remainingAmount: financialData.remainingAmount,
      receiptDate: financialData.receiptDate,
      term2Currency: financialData.currencyType,
      sellerName: financialData.receiverName,
      buyerName: financialData.payerName,
      payerName: financialData.payerName,
      receiverName: financialData.receiverName,
      companyName: financialData.companyName,
      companySubtitle: financialData.companySubtitle,
      companyPhone1: financialData.companyPhone1,
      companyPhone2: financialData.companyPhone2,
      companyCity: financialData.companyCity,
      companyAddress: financialData.companyCity,
      companyManager: financialData.companyManager,
      companyLogo: companyLogo,
      buyerSignatureName: financialData.payerName,
      sellerSignatureName: financialData.receiverName,
      notes: financialData.notes,
      contractLang: contractLang,
    }

    try {
      if (savedContract?.id) {
        // Attach finance receipt to the Step 1 contract & mark as finished
        await updateContract(savedContract.id, { finance_details: financePayload, status: 'finished' })
        router.push(`/contracts-archive?highlight=${savedContract.id}`)
      } else {
        // Fallback: no saved contract — create a standalone finance contract
        const fresh = await addContract({
          ...financePayload,
          contract_type: 'finance',
          sale_price: parseFloat(financePayload.totalAmount) || 0,
          buyer_name: financePayload.buyerName,
          buyer_phone: financialData.payerPhone || '',
          seller_name: financePayload.sellerName,
        })
        router.push(`/contracts-archive?highlight=${fresh.id}`)
      }
    } catch (e) {
      console.error('❌ Step 2 Save Failed:', e)
      const serverErrors = e?.response?.data?.errors
      const serverMsg = e?.response?.data?.message || e?.message || 'Unknown error'
      if (serverErrors) {
        const detail = Object.entries(serverErrors)
          .map(([k, v]) => `• ${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('\n')
        alert(t('errors.receiptSaveError') + ':\n' + detail)
      } else {
        alert(t('errors.errorOccurred') + ': ' + serverMsg)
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
          <h3 className="text-lg font-semibold text-gray-900 mb-1">{t('listings.noProperties')}</h3>
          <p className="text-gray-500 mb-4">{t('messages.noPropertiesDesc')}</p>
          <button
            onClick={() => router.push('/listings')}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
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

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className={`shadow-lg border-b ${activeStep === 2 ? 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-500/30' : 'bg-gradient-to-r from-emerald-600 to-emerald-700 border-emerald-500/30'}`}>
        <div className="max-w-[1920px] mx-auto px-4 py-4">

          {/* Progress Indicator */}
          <div className="flex items-center justify-center mb-6">
            <div className="flex items-center w-full max-w-xl">
              <div className="relative flex flex-col items-center group flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-4 z-10 shadow-lg transition-colors ${activeStep >= 1 ? 'bg-white text-emerald-700 border-emerald-500' : 'bg-emerald-800/50 text-emerald-200 border-emerald-700/50'}`}>1</div>
                <div className={`absolute top-12 text-xs font-bold uppercase tracking-wider ${activeStep >= 1 ? 'text-white' : 'text-emerald-200/60'}`}>{t('contracts.step1')}</div>
              </div>
              <div className="flex-1 h-1 bg-emerald-500/30 mx-[-5px] relative">
                <div className={`absolute inset-0 bg-white/20 ${activeStep === 1 ? 'animate-pulse' : ''}`}></div>
              </div>
              <div className="relative flex flex-col items-center group flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-4 z-10 transition-colors ${activeStep >= 2 ? 'bg-white text-blue-700 border-blue-500 shadow-lg' : 'bg-emerald-800/50 text-emerald-200 border-emerald-700/50'}`}>2</div>
                <div className={`absolute top-12 text-xs font-bold uppercase tracking-wider ${activeStep >= 2 ? 'text-white' : 'text-emerald-200/60'}`}>{t('contracts.step2')}</div>
              </div>
              <div className="flex-1 h-1 bg-emerald-500/30 mx-[-5px]"></div>
              <div className="relative flex flex-col items-center group">
                <div className="w-10 h-10 rounded-full bg-emerald-800/50 text-emerald-200 flex items-center justify-center font-bold border-4 border-emerald-700/50 z-10">
                  <CheckCircle2 className="w-5 h-5 opacity-40" />
                </div>
                <div className="absolute top-12 text-xs font-bold text-emerald-200/60 uppercase tracking-wider">{t('contracts.finish')}</div>
              </div>
            </div>
          </div>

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
                  {activeStep === 1 ? <FileText className="w-5 h-5" /> : <Receipt className="w-5 h-5" />}
                  {activeStep === 1 ? t('contracts.title') : t('contracts.receiptTitle')}
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-emerald-100 text-sm">
                    {activeStep === 1 ? `${property.title} • $${property.price?.toLocaleString()}` : `${t('contracts.step2')}: ${t('contracts.linkingNotice')} #${contractData.contractNumber}`}
                  </p>
                  <div className="h-3 w-[1px] bg-white/20 mx-1"></div>
                  {/* Language Selector */}
                  <div className="flex items-center gap-1.5 bg-emerald-800/50 p-1 rounded-lg border border-emerald-500/30">
                    <Globe className="w-3 h-3 text-emerald-200 ml-1" />
                    {[
                      { code: 'badini', name: 'Ba' },
                      { code: 'en', name: 'En' },
                      { code: 'ar', name: 'Ar' }
                    ].filter(l => canUseContractLanguage(l.code)).map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => setContractLang(lang.code)}
                        className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${contractLang === lang.code
                          ? 'bg-white text-emerald-700 shadow-sm'
                          : 'text-emerald-100 hover:bg-white/10'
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
              {activeStep === 1 ? (
                <>
                  <button
                    onClick={handleDownloadPDF}
                    disabled={!isFormValid}
                    className="px-3 sm:px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                    title="داگرتنا PDF"
                  >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">PDF</span>
                  </button>
                  <button
                    onClick={handlePrint}
                    disabled={!isFormValid}
                    className="px-3 sm:px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                    title="چاپکرنا هەڤبەستێ"
                  >
                    <Printer className="w-4 h-4" />
                    <span className="hidden sm:inline">چاپ</span>
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={!isFormValid || isSubmitting}
                    className="px-4 sm:px-5 py-2 bg-white text-emerald-700 rounded-lg hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {isSubmitting ? t('actions.loading') : t('contracts.completeSale')}
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrint}
                    className="px-3 sm:px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 transition-colors flex items-center gap-2"
                    title="چاپکردنا بسوولێ"
                  >
                    <Printer className="w-4 h-4" />
                    <span className="hidden sm:inline">چاپ</span>
                  </button>
                  <button
                    onClick={handleFinancialSave}
                    disabled={isSubmitting}
                    className="px-4 sm:px-5 py-2 bg-white text-blue-700 rounded-lg hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-bold flex items-center gap-2 shadow-lg"
                  >
                    <Receipt className="w-4 h-4" />
                    {isSubmitting ? t('contracts.saving') : t('contracts.saveReceipt')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Split Layout */}
      {activeStep === 1 ? (
        <div className="max-w-[1920px] mx-auto px-4 py-6 animate-in fade-in slide-in-from-left-4 duration-500">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Left Side - Form */}
            <div className="space-y-5">
              <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-5 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-600" />
                  {t('contracts.contractDetails')}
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
                      {t('contracts.companyInfo')}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.companyName')}</label>
                        <input
                          type="text"
                          value={contractData.companyName}
                          onChange={(e) => handleInputChange('companyName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                          dir={contractLang === 'en' ? 'ltr' : 'rtl'}
                          placeholder={t('placeholders.officeName')}
                        />
                      </div>
                      {/* companyOwner removed per request */}
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.phone')} 1</label>
                        <input
                          type="tel"
                          value={contractData.companyPhone1}
                          onChange={(e) => handleInputChange('companyPhone1', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.phone1')}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.phone')} 2</label>
                        <input
                          type="tel"
                          value={contractData.companyPhone2}
                          onChange={(e) => handleInputChange('companyPhone2', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.phone2')}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.companyManager')}</label>
                        <input
                          type="text"
                          value={contractData.companyManager}
                          onChange={(e) => handleInputChange('companyManager', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                          dir="rtl"
                          placeholder={t('placeholders.managerName')}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.address')}</label>
                        <input
                          type="text"
                          value={contractData.companyAddress}
                          onChange={(e) => handleInputChange('companyAddress', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                          dir="rtl"
                          placeholder={t('placeholders.address')}
                        />
                      </div>

                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.receiptNo')}</label>
                      <input
                        type="text"
                        value={contractData.contractNumber}
                        readOnly
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-700 cursor-not-allowed outline-none text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.date')}</label>
                      <input
                        type="date"
                        value={contractData.contractDate}
                        onChange={(e) => handleInputChange('contractDate', e.target.value)}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-sm"
                      />
                    </div>
                  </div>

                  {/* Seller (Owner Profile) - REQUIRED */}
                  <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                    <h4 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      {t('contracts.seller')} * {!selectedSellerOwner && <span className="text-xs text-red-600 font-normal ml-2">({t('errors.required') || 'Required'})</span>}
                    </h4>
                    {selectedSellerOwner ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-blue-100/50 to-blue-50 rounded-lg border border-blue-200">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <User size={18} className="text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 truncate">{selectedSellerOwner.name}</p>
                            <p className="text-xs text-gray-500">{selectedSellerOwner.phone}{selectedSellerOwner.email ? ` · ${selectedSellerOwner.email}` : ''}</p>
                          </div>
                          <button type="button" onClick={() => setShowSellerOwnerModal(true)}
                            className="px-3 py-1.5 text-xs font-semibold text-blue-600 border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors">
                            {t('actions.change') || 'Change'}
                          </button>
                        </div>
                        {/* Editable fields auto-filled from owner */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.seller')} {t('user.name') || 'Name'} *</label>
                            <input
                              type="text"
                              required
                              value={contractData.sellerName}
                              onChange={(e) => handleInputChange('sellerName', e.target.value)}
                              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm bg-blue-50/30"
                              placeholder={t('placeholders.sellerName') || 'Seller full name'}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.seller')} {t('contracts.phone') || 'Phone'} *</label>
                            <input
                              type="tel"
                              required
                              value={contractData.sellerPhone}
                              onChange={(e) => handleInputChange('sellerPhone', e.target.value)}
                              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm bg-blue-50/30"
                              placeholder={t('placeholders.phone') || 'Phone number'}
                            />
                          </div>
                        </div>
                        <p className="text-xs text-blue-600 px-1">✓ {t('contracts.autoFilledFromOwner') || 'Auto-filled from owner profile — you can edit if needed'}</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <button type="button" onClick={() => setShowSellerOwnerModal(true)}
                          className="w-full py-4 border-2 border-dashed border-blue-300 rounded-lg text-sm text-blue-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-100/50 transition-colors flex items-center justify-center gap-2 font-semibold">
                          <User size={18} /> {t('property.chooseOwner') || 'Choose Seller from Owner Profiles'}
                        </button>
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
                          <strong>{t('errors.important') || 'Important'}:</strong> {t('errors.mustSelectSellerOwner') || 'You must select a seller from the Owner Profiles before creating the contract. This ensures data consistency and proper linking.'}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Buyer Info (REQUIRED: Must select from Owner Profile) */}
                  <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                    <h4 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      {t('contracts.buyer')} * {!selectedBuyerOwner && <span className="text-xs text-red-600 font-normal ml-2">({t('errors.required') || 'Required'})</span>}
                    </h4>
                    {selectedBuyerOwner ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-emerald-100/50 to-emerald-50 rounded-lg border border-emerald-200">
                          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                            <User size={18} className="text-emerald-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 truncate">{selectedBuyerOwner.name}</p>
                            <p className="text-xs text-gray-500">{selectedBuyerOwner.phone}{selectedBuyerOwner.email ? ` · ${selectedBuyerOwner.email}` : ''}</p>
                          </div>
                          <button type="button" onClick={() => setShowBuyerOwnerModal(true)}
                            className="px-3 py-1.5 text-xs font-semibold text-emerald-600 border border-emerald-300 rounded-lg hover:bg-emerald-50 transition-colors">
                            {t('actions.change') || 'Change'}
                          </button>
                        </div>
                        {/* Editable fields auto-filled from owner */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.buyer')} {t('user.name') || 'Name'} *</label>
                            <input
                              type="text"
                              required
                              value={contractData.buyerName}
                              onChange={(e) => handleInputChange('buyerName', e.target.value)}
                              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm bg-emerald-50/30"
                              placeholder={t('placeholders.buyerName') || 'Buyer full name'}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.buyer')} {t('contracts.phone') || 'Phone'} *</label>
                            <input
                              type="tel"
                              required
                              value={contractData.buyerPhone}
                              onChange={(e) => handleInputChange('buyerPhone', e.target.value)}
                              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm bg-emerald-50/30"
                              placeholder={t('placeholders.phone') || 'Phone number'}
                            />
                          </div>
                        </div>
                        <p className="text-xs text-emerald-600 px-1">✓ {t('contracts.autoFilledFromOwner') || 'Auto-filled from owner profile — you can edit if needed'}</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <button type="button" onClick={() => setShowBuyerOwnerModal(true)}
                          className="w-full py-4 border-2 border-dashed border-emerald-300 rounded-lg text-sm text-emerald-500 hover:border-emerald-400 hover:text-emerald-600 hover:bg-emerald-100/50 transition-colors flex items-center justify-center gap-2 font-semibold">
                          <User size={18} /> {t('property.chooseBuyer') || 'Choose Buyer from Owner Profiles'}
                        </button>
                        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700">
                          <strong>{t('errors.important') || 'Important'}:</strong> {t('errors.mustSelectBuyerOwner') || 'You must select a buyer from the Owner Profiles before creating the contract. This ensures data consistency and proper linking.'}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Property Details */}
                  <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                    <h4 className="text-sm font-semibold text-amber-700 mb-3 flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      {t('contracts.propertyInfo')}
                    </h4>

                    {/* Unit Type Selection */}
                    <div className="flex gap-4 mb-4 bg-white p-3 rounded-lg border border-amber-200">
                      <label className="text-sm font-medium text-gray-700">{t('contracts.unitType')}:</label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="unitType"
                          value="donum"
                          checked={contractData.unitType === 'donum'}
                          onChange={(e) => handleInputChange('unitType', e.target.value)}
                          className="w-4 h-4 text-amber-600"
                        />
                        <span className="text-sm">{t('contracts.donum')}</span>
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
                        <span className="text-sm">{t('contracts.nolk')}</span>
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
                        <span className="text-sm">{t('contracts.meter')}</span>
                      </label>
                    </div>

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
                        <input
                          type="text"
                          value={contractData.houseNumber}
                          onChange={(e) => handleInputChange('houseNumber', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                          placeholder={t('placeholders.houseNumber')}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.chainNo')}</label>
                        <input
                          type="text"
                          value={contractData.chainNumber}
                          onChange={(e) => handleInputChange('chainNumber', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                          placeholder={t('placeholders.registrationNumber')}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.district')}</label>
                        <input
                          type="text"
                          value={contractData.district}
                          onChange={(e) => handleInputChange('district', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                          placeholder={t('placeholders.district')}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.parcelNo')}</label>
                        <input
                          type="text"
                          value={contractData.parcelNumber}
                          onChange={(e) => handleInputChange('parcelNumber', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                          placeholder={t('placeholders.parcelNumber')}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.sectorNo')}</label>
                        <input
                          type="text"
                          value={contractData.sectorNumber}
                          onChange={(e) => handleInputChange('sectorNumber', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                          placeholder={t('placeholders.sectorNumber')}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.sectorName')}</label>
                        <input
                          type="text"
                          value={contractData.sectorName}
                          onChange={(e) => handleInputChange('sectorName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                          placeholder={t('placeholders.sectorName')}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Payment Details */}
                  <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                    <h4 className="text-sm font-semibold text-purple-700 mb-3 flex items-center gap-2">
                      <DollarSign className="w-4 h-4" />
                      {t('contracts.paymentInfo')}
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.salePrice')} ($) *</label>
                        <input
                          type="number"
                          value={contractData.salePrice}
                          onChange={(e) => handleInputChange('salePrice', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.salePrice')}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.paidAmount')} ($) *</label>
                        <input
                          type="number"
                          value={contractData.paidAmount}
                          onChange={(e) => handleInputChange('paidAmount', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.paidAmount')}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.remainingAmount')} ($)</label>
                        <input
                          type="number"
                          value={contractData.remainingAmount}
                          readOnly
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-100 text-gray-600 text-sm"
                          placeholder={t('placeholders.remainingAmount')}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.deadline')}</label>
                        <input
                          type="date"
                          value={contractData.paymentDeadline}
                          onChange={(e) => handleInputChange('paymentDeadline', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                          placeholder={t('placeholders.paymentDeadline')}
                        />
                      </div>
                    </div>
                    <div className="mt-3">
                      <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.vacateDate')}</label>
                      <input
                        type="date"
                        value={contractData.vacateDate}
                        onChange={(e) => handleInputChange('vacateDate', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                        placeholder={t('placeholders.vacateDate')}
                      />
                    </div>
                  </div>

                  {/* Contract Term Fields - For dotted lines in contract */}
                  <div className="bg-rose-50 rounded-xl p-4 border border-rose-100">
                    <h4 className="text-sm font-semibold text-rose-700 mb-3 flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      {t('contracts.terms')}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term2Label')}</label>
                        <input
                          type="text"
                          value={contractData.term2Details}
                          onChange={(e) => handleInputChange('term2Details', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.term2Details')}
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term2Currency')}</label>
                        <input
                          type="text"
                          value={contractData.term2Currency}
                          onChange={(e) => handleInputChange('term2Currency', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.currency')}
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term3Label')}</label>
                        <input
                          type="text"
                          value={contractData.term3Penalty}
                          onChange={(e) => handleInputChange('term3Penalty', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.penaltySeller')}
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term5Label')}</label>
                        <input
                          type="text"
                          value={contractData.term5Details}
                          onChange={(e) => handleInputChange('term5Details', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.saleCosts')}
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term4Label')}</label>
                        <input
                          type="text"
                          value={contractData.guarantor}
                          onChange={(e) => handleInputChange('guarantor', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.guarantor')}
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term7Percent')}</label>
                        <input
                          type="text"
                          value={contractData.commissionPercent}
                          onChange={(e) => handleInputChange('commissionPercent', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.commissionPercent')}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term7Broker')}</label>
                        <input
                          type="text"
                          value={contractData.brokerName}
                          onChange={(e) => handleInputChange('brokerName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.brokerName')}
                          dir="rtl"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.term9Label')}</label>
                        <input
                          type="text"
                          value={contractData.witnessDetails}
                          onChange={(e) => handleInputChange('witnessDetails', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.witnessDetails')}
                          dir="rtl"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Signature Names */}
                  <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                    <h4 className="text-sm font-semibold text-indigo-700 mb-3 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      {t('contracts.signatures')}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.sellerSig')}</label>
                        <input
                          type="text"
                          value={contractData.sellerSignatureName}
                          onChange={(e) => handleInputChange('sellerSignatureName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.sellerSignature')}
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.buyerSig')}</label>
                        <input
                          type="text"
                          value={contractData.buyerSignatureName}
                          onChange={(e) => handleInputChange('buyerSignatureName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.buyerSignature')}
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.witness1')}</label>
                        <input
                          type="text"
                          value={contractData.witness1}
                          onChange={(e) => handleInputChange('witness1', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.witness1')}
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">{t('contracts.witness2')}</label>
                        <input
                          type="text"
                          value={contractData.witness2}
                          onChange={(e) => handleInputChange('witness2', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                          placeholder={t('placeholders.witness2')}
                          dir="rtl"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.notes')}</label>
                    <textarea
                      value={contractData.notes}
                      onChange={(e) => handleInputChange('notes', e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none resize-none text-sm"
                      placeholder={t('placeholders.notes')}
                      dir={contractLang === 'en' ? 'ltr' : 'rtl'}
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
                    {t('contracts.previewTitle')}
                  </h2>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-2 py-1 shadow-sm">
                      <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">{t('contracts.paperLanguage')}:</span>
                      <select
                        value={contractLang}
                        onChange={(e) => setContractLang(e.target.value)}
                        className="text-xs font-bold text-primary focus:outline-none bg-transparent cursor-pointer"
                      >
                        <option value="badini">Badini</option>
                        <option value="en">English</option>
                        <option value="ar">Arabic</option>
                      </select>
                    </div>
                    <span className="text-xs text-gray-500">{t('contracts.livePreview')}</span>
                  </div>
                </div>

                <div className="p-4 max-h-[calc(100vh-200px)] overflow-y-auto">
                  {/* Contract Preview - Single A4 Page Design - Exact Match to Template */}
                  <div ref={contractRef} className="bg-white border border-gray-300 overflow-hidden shadow-sm" style={{ width: '210mm', height: '297mm', maxHeight: '297mm', overflow: 'hidden' }}>
                    {/* Contract Content - A4 Layout - Exact Match to Contract Archive Page */}
                    <div className="contract-preview p-[10mm]"
                      style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', height: '297mm', overflow: 'hidden', fontWeight: 600 }}>

                      {/* Header - Premium 3-Column Letterhead Design */}
                      <div className="bg-white text-black border-b-2 border-black" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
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
                                <span className="text-[8pt] text-gray-400 font-bold uppercase tracking-widest">Logo</span>
                              </div>
                            </div>

                            {/* Left Side - Branding (Now Left in RTL) */}
                            <div className="flex-1 text-left space-y-0.5">
                              <div className="text-[18pt] font-black text-blue-900 leading-none py-1">
                                {contractData.companyName || tForLang(contractLang, 'contracts.companyName')}
                              </div>
                              <div className="text-[10.5pt] font-bold text-gray-700 leading-tight">
                                {tForLang(contractLang, 'contracts.template.subtitle')}
                              </div>
                              <div className="text-[10.5pt] font-bold text-gray-800 pt-0.5">
                                {tForLang(contractLang, 'contracts.template.manager')} : <span className="text-blue-900 font-bold">{contractData.companyManager || tForLang(contractLang, 'contracts.companyManager')}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Contract Title Row - Simple B&W (matches Contract Archive) */}
                      <div className="pt-2 pb-6 border-gray-300" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                        <div className="flex justify-between items-center">
                          {/* Unit Type Checkboxes */}
                          <div className="flex gap-4 text-xs">
                            <label className="flex items-center gap-1">
                              <input type="checkbox" checked={contractData.unitType === 'donum'} readOnly className="w-3.5 h-3.5 accent-black" />
                              <span className="font-medium">{tForLang(contractLang, 'contracts.donum')}</span>
                            </label>
                            <label className="flex items-center gap-1">
                              <input type="checkbox" checked={contractData.unitType === 'nolk'} readOnly className="w-3.5 h-3.5 accent-black" />
                              <span className="font-medium">{tForLang(contractLang, 'contracts.nolk')}</span>
                            </label>
                            <label className="flex items-center gap-1">
                              <input type="checkbox" checked={contractData.unitType === 'meter'} readOnly className="w-3.5 h-3.5 accent-black" />
                              <span className="font-medium">{tForLang(contractLang, 'contracts.meter')}</span>
                            </label>
                          </div>


                          {/* Date */}
                          <div className="flex items-center gap-1 text-sm font-medium">
                            <span>{tForLang(contractLang, 'contracts.template.date')}</span>
                            <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{contractData.contractDate ? new Date(contractData.contractDate).getDate() : '....'}</span>
                            <span>/</span>
                            <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{contractData.contractDate ? new Date(contractData.contractDate).getMonth() + 1 : '....'}</span>
                            <span>/</span>
                            <span className="text-blue-900 font-bold">202{contractData.contractDate ? new Date(contractData.contractDate).getFullYear().toString().slice(-1) : '...'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Main Content */}
                      <div className="py-3 text-[9.5pt] leading-relaxed" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>

                        {/* Seller Info Row */}
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-bold text-sm">{tForLang(contractLang, 'contracts.seller')} :</span>
                          <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 text-blue-900 font-bold text-sm">{contractData.sellerName || '............................................................'}</span>
                          <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                          <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{contractData.sellerPhone || '..........................'}</span>
                        </div>

                        {/* Buyer Info Row */}
                        <div className="flex items-center gap-2 mb-3">
                          <span className="font-bold text-sm">{tForLang(contractLang, 'contracts.buyer')} :</span>
                          <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 mr-4 text-blue-900 font-bold text-sm">{contractData.buyerName || '............................................................'}</span>
                          <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                          <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{contractData.buyerPhone || '..........................'}</span>
                        </div>

                        {/* Notice Line */}
                        <div className="text-[11pt] text-gray-600 mb-3 leading-tight">
                          {tForLang(contractLang, 'contracts.template.agreementNotice')}
                        </div>

                        {/* Property Details Table */}
                        <div className="mb-2">
                          <p className="text-[9.5pt] font-medium mb-3">
                            {tForLang(contractLang, 'contracts.template.propertyClause')}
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

                        {/* Contract Terms - 9 Terms with Dotted Input Lines */}
                        <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-3">
                          <p>{tForLang(contractLang, 'contracts.template.term2', { price: contractData.term2Details || '................................', deposit: contractData.term2Currency || '..................' })}</p>
                          <p className="pr-4">{tForLang(contractLang, 'contracts.template.term2Part2')}</p>

                          <p>{tForLang(contractLang, 'contracts.template.term3', { penalty: contractData.term3Penalty || '..................' })}</p>

                          <p>{tForLang(contractLang, 'contracts.template.term4', { penalty: contractData.guarantor || '..............................' })}</p>

                          <p>{tForLang(contractLang, 'contracts.template.term5', { person: contractData.term5Details || '................................' })}</p>

                          <p>{tForLang(contractLang, 'contracts.template.term6')}</p>

                          <p>{tForLang(contractLang, 'contracts.template.term7', { percent: contractData.commissionPercent || '........', name: contractData.brokerName || '.....................' })}</p>

                          <p>{tForLang(contractLang, 'contracts.template.term8', { date: contractData.vacateDate ? formatDate(contractData.vacateDate) : '......../......../20........' })}</p>

                          <p>{tForLang(contractLang, 'contracts.template.term9', { rent: contractData.witnessDetails || '..................' })}</p>
                        </div>

                        {/* Important Notice */}
                        <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col">
                          <div className="flex gap-1 -mt-2"><span className="font-bold text-black">{tForLang(contractLang, 'contracts.template.noteLabel')}</span>
                            <span className="text-gray-700">{tForLang(contractLang, 'contracts.template.validityNote')}</span></div>
                        </div>

                        {/* Additional Notes */}
                        {contractData.notes && (
                          <div className="text-[9.5pt] mb-3 p-2.5 pt-1 bg-gray-50 border border-gray-300 rounded">
                            <div className="-mt-2">
                              <div className="font-bold text-black mb-1">{tForLang(contractLang, 'contracts.template.noteLabel')}</div>
                              <pre className="text-gray-700 font-sans text-[9.5pt] whitespace-pre-wrap break-words leading-[1.5em] h-[6.2em] overflow-hidden block">{contractData.notes}</pre>
                            </div>
                          </div>
                        )}

                        {/* Signatures Section - 4 columns (matches Contract Archive exactly) */}
                        <table className="w-full mt-6 text-[9.5pt] border-collapse table-fixed" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                          <tbody>
                            <tr>
                              {/* Seller */}
                              <td className="w-1/4 text-right align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.sellerSig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.sellerSignatureName || ''}</p>
                              </td>
                              {/* Witness 1 */}
                              <td className="w-1/4 text-center align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness1Sig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.witness1 || ''}</p>
                              </td>
                              {/* Witness 2 */}
                              <td className="w-1/4 text-center align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness2Sig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.witness2 || ''}</p>
                              </td>
                              {/* Buyer */}
                              <td className="w-1/4 text-left align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.buyerSig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.buyerSignatureName || ''}</p>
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
      ) : (
        <main className="max-w-[1400px] mx-auto p-4 lg:p-6 animate-in fade-in slide-in-from-right-4 duration-500">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* LEFT SECTION: FORM */}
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
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companySubtitle') || t('contracts.subtitle')}</label>
                    <input type="text" value={financialData.companySubtitle} onChange={e => handleFinancialInput('companySubtitle', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.companyManager')}</label>
                    <input type="text" value={financialData.companyManager} onChange={e => handleFinancialInput('companyManager', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('property.city')}</label>
                    <input type="text" value={financialData.companyCity} onChange={e => handleFinancialInput('companyCity', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.phone1')}</label>
                    <input type="text" value={financialData.companyPhone1} onChange={e => handleFinancialInput('companyPhone1', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" dir="ltr" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">{t('contracts.phone2')}</label>
                    <input type="text" value={financialData.companyPhone2} onChange={e => handleFinancialInput('companyPhone2', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" dir="ltr" />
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
                      <input type="date" value={financialData.receiptDate} onChange={e => handleFinancialInput('receiptDate', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.receiptNo')}</label>
                      <input type="text" value={financialData.contractNumber} readOnly
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-600 cursor-not-allowed font-mono text-center" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.payerName')}</label>
                      <input type="text" value={financialData.payerName} onChange={e => handleFinancialInput('payerName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.receiverName')}</label>
                      <input type="text" value={financialData.receiverName} onChange={e => handleFinancialInput('receiverName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.receivedFrom')}</label>
                    <input type="text" value={financialData.receivedFrom} onChange={e => handleFinancialInput('receivedFrom', e.target.value)}
                      placeholder={t('contracts.payerName')}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.totalAmount')}</label>
                      <input type="number" value={financialData.totalAmount} onChange={e => handleFinancialInput('totalAmount', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.currency')}</label>
                      <select
                        value={financialData.currencyType || t('contracts.dollar')}
                        onChange={(e) => handleFinancialInput('currencyType', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-bold text-right"
                      >
                        <option value={t('contracts.dollar')}>{t('contracts.dollar')}</option>
                        <option value={t('contracts.dinar')}>{t('contracts.dinar')}</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.cashAmount')}</label>
                      <input type="number" value={financialData.cashAmount} onChange={e => handleFinancialInput('cashAmount', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" />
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
                      placeholder={t('contracts.paymentPurpose')}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">{t('contracts.reason')}</label>
                    <input type="text" value={financialData.reason} onChange={e => handleFinancialInput('reason', e.target.value)}
                      placeholder={t('contracts.reason')}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>
                </div>

                {/* ADDED: Bottom Save Button for Step 2 */}
                <div className="mt-8 pt-6 border-t border-gray-100">
                  <button
                    onClick={handleFinancialSave}
                    disabled={isSubmitting}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-xl shadow-blue-100 active:scale-[0.98] transition-all flex items-center justify-center gap-3 text-lg"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        {t('contracts.saving')}
                      </>
                    ) : (
                      <>
                        {t('contracts.saveAndFinish')}
                      </>
                    )}
                  </button>
                  <p className="text-center text-gray-400 text-xs mt-4 font-medium">
                    {t('contracts.linkingNotice')} #{contractData.contractNumber}
                  </p>
                </div>
              </div>
            </div>

            {/* PREVIEW */}
            <div className="xl:sticky xl:top-24 xl:self-start">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                  <span className="text-xs font-bold text-gray-700">{t('contracts.receiptPreview')}</span>
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                    <div className="w-2 h-2 rounded-full bg-blue-300"></div>
                  </div>
                </div>

                <div className="overflow-hidden bg-gray-200 p-4 sm:p-6 flex justify-center custom-scrollbar max-h-[600px] border-t border-b border-gray-300 relative">
                  <div ref={contractPreviewRef} className="shadow-2xl bg-white shrink-0 flex flex-col items-center" style={{ width: '210mm', height: '297mm', transform: 'scale(0.6)', transformOrigin: 'top center', marginBottom: '-118.8mm', paddingTop: '3px' }}>
                    <FinancialReceiptA5 contract={{ ...financialData, companyLogo }} lang={contractLang} />
                  </div>
                </div>

                <div className="p-4 bg-blue-50 border-t border-blue-100 flex items-center gap-3">
                  <Receipt className="w-5 h-5 text-blue-600" />
                  <p className="text-[10px] text-blue-700 font-bold leading-relaxed" dir="rtl">
                    {t('contracts.linkingNotice')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {activeStep === 1 && savedContract && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[99999] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-10 duration-500">
            {/* Modal Header */}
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
                  <p className="text-gray-500 text-sm leading-relaxed">
                    {t('contracts.step2PromptDesc')}
                  </p>
                </div>

                <div className="grid gap-4">
                  <button
                    onClick={() => setActiveStep(2)}
                    className="group relative flex items-center justify-between bg-blue-600 hover:bg-blue-700 text-white p-6 rounded-3xl transition-all duration-300 shadow-xl shadow-blue-200 hover:shadow-blue-300 hover:-translate-y-1"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center font-bold text-xl group-hover:scale-110 transition-transform">
                        2
                      </div>
                      <div className="text-left">
                        <div className="font-bold text-lg">{t('contracts.continueToStep2')}</div>
                        <div className="text-blue-100 text-xs font-medium uppercase tracking-widest">{t('contracts.financeReceipt')}</div>
                      </div>
                    </div>
                    <ArrowLeft className="w-6 h-6 rotate-180 group-hover:translate-x-2 transition-transform" />
                  </button>

                  <button
                    onClick={() => router.push(`/contracts-archive?highlight=${savedContract.id}`)}
                    className="flex items-center justify-center gap-3 w-full py-5 px-6 rounded-3xl text-gray-600 font-bold hover:bg-gray-50 hover:text-gray-900 transition-all border-2 border-transparent hover:border-gray-200"
                  >
                    {t('contracts.finishStep1')}
                    <ArrowLeft className="w-4 h-4 rotate-180" />
                  </button>
                </div>
              </div>

              {/* Step indicator inside modal */}
              <div className="mt-10 flex items-center justify-center gap-3">
                <div className="w-10 h-1.5 rounded-full bg-emerald-500"></div>
                <div className="w-10 h-1.5 rounded-full bg-blue-200 animate-pulse"></div>
                <div className="w-10 h-1.5 rounded-full bg-gray-100"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Owner Selection Modal - Seller */}
      <OwnerSelectionModal
        open={showSellerOwnerModal}
        onClose={() => setShowSellerOwnerModal(false)}
        onSelect={handleSellerOwnerSelect}
        t={t}
        preSelected={selectedSellerOwner}
      />

      {/* Owner Selection Modal - Buyer */}
      <OwnerSelectionModal
        open={showBuyerOwnerModal}
        onClose={() => setShowBuyerOwnerModal(false)}
        onSelect={handleBuyerOwnerSelect}
        t={t}
        preSelected={selectedBuyerOwner}
      />

    </div>
  )
}


// Print & PDF Styles - Single A4 Page (210mm × 297mm)
const printStyles = `
  /* Single A4 Page - No overflow */
  @page { 
    size: A4; 
    margin: 0;
  }
  
  html, body {
    margin: 0;
    padding: 0;
    width: 210mm;
    height: 297mm;
    overflow: hidden;
  }
  
  .contract-preview {
    background: white;
    width: 210mm;
    height: 297mm;
    max-height: 297mm;
    overflow: hidden;
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    page-break-after: avoid;
    page-break-inside: avoid;
  }
  
  /* Force background colors for print */
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    color-adjust: exact !important;
  }
  
  body { 
    font-family: 'Segoe UI', Tahoma, Arial, sans-serif; 
    direction: rtl;
    font-size: 16pt;
    line-height: 1.35;
  }

  /* Enforce clean, matching typography inside the contract preview */
  .contract-preview, .contract-preview * {
    font-family: Aptos, 'Segoe UI', Arial, sans-serif !important;
    font-size: 9.5pt !important;
    line-height: 1.45 !important;
    font-weight: 600 !important;
    color: #0f172a !important;
  }
  
  table { 
    width: 100%; 
    border-collapse: collapse; 
    page-break-inside: avoid;
  }
  
  th, td { 
    padding: 0 4px 8px 4px; 
    text-align: center; 
    border: 1px solid #9ca3af; 
    font-size: 9.5pt;
  }
  
  thead { background-color: #f3f4f6 !important; }
  
  /* Header gradient - print safe */
  .bg-gradient-to-l { background: linear-gradient(to left, #0d9488, #0f766e, #065f46) !important; }
  .bg-gradient-to-r { background: linear-gradient(to right, #facc15, #fbbf24, #facc15) !important; }
  .bg-emerald-600 { background-color: #059669 !important; }
  .bg-emerald-50 { background-color: #ecfdf5 !important; }
  .bg-blue-50 { background-color: #eff6ff !important; }
  .bg-amber-50 { background-color: #fffbeb !important; }
  .bg-purple-50 { background-color: #faf5ff !important; }
  .bg-gray-50 { background-color: #f9fafb !important; }
  .bg-green-50 { background-color: #f0fdf4 !important; }
  .bg-red-50 { background-color: #fef2f2 !important; }
  .bg-teal-800\\/40 { background-color: rgba(17, 94, 89, 0.4) !important; }
  
  .text-white { color: white !important; }
  .text-emerald-700 { color: #047857 !important; }
  .text-emerald-600 { color: #059669 !important; }
  .text-blue-700 { color: #1d4ed8 !important; }
  .text-blue-600 { color: #2563eb !important; }
  .text-purple-700 { color: #7e22ce !important; }
  .text-purple-600 { color: #9333ea !important; }
  .text-amber-800 { color: #92400e !important; }
  .text-gray-700 { color: #374151 !important; }
  .text-gray-600 { color: #4b5563 !important; }
  .text-gray-500 { color: #6b7280 !important; }
  .text-gray-400 { color: #9ca3af !important; }
  .text-red-600 { color: #dc2626 !important; }
  .text-green-600 { color: #16a34a !important; }
  .text-yellow-300 { color: #fde047 !important; }
  .text-yellow-400 { color: #facc15 !important; }
  .text-teal-100 { color: #ccfbf1 !important; }
  .text-teal-200 { color: #99f6e4 !important; }
  .text-teal-300 { color: #5eead4 !important; }
  
  .border { border: 1px solid #e5e7eb !important; }
  .border-emerald-200 { border-color: #a7f3d0 !important; }
  .border-emerald-300 { border-color: #6ee7b7 !important; }
  .border-blue-200 { border-color: #bfdbfe !important; }
  .border-purple-200 { border-color: #e9d5ff !important; }
  .border-amber-200 { border-color: #fde68a !important; }
  .border-gray-200 { border-color: #e5e7eb !important; }
  .border-gray-300 { border-color: #d1d5db !important; }
  .border-gray-400 { border-color: #9ca3af !important; }
  .border-green-200 { border-color: #bbf7d0 !important; }
  .border-red-200 { border-color: #fecaca !important; }
  .border-red-500 { border-color: #ef4444 !important; }
  .border-yellow-400\\/70 { border-color: rgba(250, 204, 21, 0.7) !important; }
  
  .rounded { border-radius: 4px; }
  .rounded-lg { border-radius: 8px; }
  .rounded-xl { border-radius: 12px; }
  .rounded-full { border-radius: 9999px; }
  
  .font-bold { font-weight: bold !important; }
  .font-semibold { font-weight: 600 !important; }
  .font-medium { font-weight: 500 !important; }

  /* Logo in header */
  img { max-width: 100%; height: auto; }
  
  /* Page break control */
  .page-break-before { page-break-before: always; }
  .page-break-after { page-break-after: always; }
  .avoid-break { page-break-inside: avoid; }
  
  /* Signature section - always at bottom */
  .signatures-section { 
    margin-top: 30px;
    page-break-inside: avoid;
  }
`
