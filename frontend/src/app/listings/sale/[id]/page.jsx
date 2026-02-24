'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuthStore } from '../../../../lib/auth'
import { usePropertyStore, useContractStore } from '../../../../lib/data'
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
  Save as ReceiptIcon,
} from 'lucide-react'
import FinancialReceiptA5 from '../../../../components/FinancialReceiptA5'

export default function SaleContractPage() {
  const router = useRouter()
  const params = useParams()
  const propertyId = params.id
  const contractRef = useRef(null)
  const contractPreviewRef = useRef(null)

  const { user } = useAuthStore()
  const { getPropertyById, archiveProperty } = usePropertyStore()
  const { addContract, getNextContractNumber, updateContract } = useContractStore()

  const [property, setProperty] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [companyLogo, setCompanyLogo] = useState(null)
  const [savedContract, setSavedContract] = useState(null)
  const [activeStep, setActiveStep] = useState(1) // 1: Land, 2: Finance

  const [financialData, setFinancialData] = useState({
    companyName: 'نڤیسیگەها مکتب',
    companySubtitle: 'بو کرین وفرۆتنا ئەرد وخانیا وشقە',
    companyManager: 'ڕیقەبەریا :',
    companyCity: 'ناڤ و نیشان',
    companyPhone1: '',
    companyPhone2: '',
    contractNumber: '',
    receiptDate: new Date().toISOString().split('T')[0],
    currencyType: 'دولار',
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
    companyName: 'ناڤئ مەکتەبئ داخلبلکە',
    companyOwner: 'ناڤئ خو داخلبکە',
    companyPhone1: '',
    companyPhone2: '',
    companyManager: 'ناڤئ رئڤەبەری',  // Manager/Representative
    companyAddress: 'ناڤ و نیشان',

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
    if (propertyId) {
      const numId = parseInt(propertyId, 10)
      const prop = getPropertyById(numId)
      if (prop) {
        setProperty(prop)
        setNotFound(false)
        setContractData(prev => ({
          ...prev,
          contractNumber: getNextContractNumber(user?.id),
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

      return newData
    })
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setCompanyLogo(reader.result)
      }
      reader.readAsDataURL(file)
    }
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
            padding-top: 3px; 
            background: white; 
        }
        img { 
            width: calc(210mm - 6px); 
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
        * { margin: 0; padding: 0; }
        @page { size: A4; margin: 0; }
        html, body { width: 210mm; height: 297mm; overflow: hidden; }
        body { display: flex; justify-content: center; align-items: center; }
        img { width: 210mm; height: 297mm; object-fit: fill; }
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
      alert('PDF نەچووە - تکایە دووبارە هەوڵبدە.')
    }
  }

  const handleSubmit = () => {
    if (!contractData.buyerName || !contractData.buyerPhone || !contractData.salePrice) {
      alert('هیڤیە هەمی خانێن پێتڤی پڕ بکە')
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

    // Save contract to contract archive
    const saved = addContract({
      // Contract Info
      contractNumber: contractData.contractNumber,
      contractDate: contractData.contractDate,
      contractStep: 1,

      // Seller Info
      sellerName: contractData.sellerName,
      sellerPhone: contractData.sellerPhone,

      // Buyer Info
      buyerName: contractData.buyerName,
      buyerPhone: contractData.buyerPhone,

      // Property Info
      propertyId: numId,
      propertyTitle: property?.title || '',
      propertyType: contractData.propertyType,
      houseNumber: contractData.houseNumber,
      sectorNumber: contractData.sectorNumber,
      sectorName: contractData.sectorName,
      parcelNumber: contractData.parcelNumber,
      chainNumber: contractData.chainNumber,
      district: contractData.district,
      areaMeter: contractData.areaMeter,
      unitType: contractData.unitType,

      // Payment Info
      salePrice: contractData.salePrice,
      paidAmount: contractData.paidAmount,
      remainingAmount: contractData.remainingAmount,
      paymentDeadline: contractData.paymentDeadline,
      vacateDate: contractData.vacateDate,

      // Contract Terms
      term3Penalty: contractData.term3Penalty,
      guarantor: contractData.guarantor,
      commissionPercent: contractData.commissionPercent,
      brokerName: contractData.brokerName,
      witnessDetails: contractData.witnessDetails,
      term2Details: contractData.term2Details,
      term2Currency: contractData.term2Currency,
      term5Details: contractData.term5Details,

      // Company Info
      companyName: contractData.companyName,
      companyOwner: contractData.companyOwner,
      companyPhone1: contractData.companyPhone1,
      companyPhone2: contractData.companyPhone2,
      companyManager: contractData.companyManager,
      companyAddress: contractData.companyAddress,
      companyLogo: companyLogo,

      // Signature Names
      sellerSignatureName: contractData.sellerSignatureName,
      buyerSignatureName: contractData.buyerSignatureName,
      witness1: contractData.witness1,
      witness2: contractData.witness2,

      // Notes
      notes: contractData.notes
    }, user?.id)

    // keep saved contract
    setSavedContract(saved)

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
      companyName: contractData.companyName || 'نڤیسیگەها مکتب',
      companySubtitle: contractData.companySubtitle || 'بو کرین وفرۆتنا ئەرد وخانیا وشقە',
      companyPhone1: contractData.companyPhone1 || '',
      companyPhone2: contractData.companyPhone2 || '',
      companyManager: contractData.companyManager || '',
      companyCity: contractData.companyAddress || '',
    }))

    // Instead of redirecting immediately, we show the Step 2 Wizard Modal
    // we commented out the old redirect
    setIsSubmitting(false)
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

  const handleFinancialSave = () => {
    if (!financialData.receivedFrom) {
      alert('هیڤیە ناڤێ کەسێ پارە دای (Payer) بنڤیسە')
      return
    }
    if (!financialData.totalAmount) {
      alert('هیڤیە کوژمێ پارەی (Total) بنڤیسە')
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
      amount: financialData.totalAmount, // Sync amount for validation legacy
      salePrice: financialData.totalAmount, // Map for archive consistency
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
    }

    try {
      if (savedContract?.id) {
        updateContract(savedContract.id, { financeContract: financePayload })
        console.log('✅ Step 2 Saved to Parent ID:', savedContract.id)
        router.push(`/contracts-archive?contract=${savedContract.id}`)
      } else {
        // Fallback if somehow Step 1 wasn't saved (shouldn't happen in Step 2)
        const fresh = addContract(financePayload, user?.id)
        router.push(`/contracts-archive?contract=${fresh.id}`)
      }
    } catch (e) {
      console.error('❌ Failed to save Step 2:', e)
      alert('خەزن نەبوو، تکایە دووبارە هەوڵبدە')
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
          <h3 className="text-lg font-semibold text-gray-900 mb-1">مولک نەهاتە دیتن</h3>
          <p className="text-gray-500 mb-4">ئەو مولکێ تە لێ دگەری نەما یان هاتیە ژێبرن.</p>
          <button
            onClick={() => router.push('/listings')}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            زڤرین بۆ لیستا مولکان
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
          <p className="text-gray-600">بارکرنا مولکی...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 shadow-lg border-b border-emerald-500/30">
        <div className="max-w-7xl mx-auto px-4 py-4">

          {/* Progress Indicator */}
          <div className="flex items-center justify-center mb-6">
            <div className="flex items-center w-full max-w-xl">
              <div className="relative flex flex-col items-center group flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-4 z-10 shadow-lg transition-colors ${activeStep >= 1 ? 'bg-white text-emerald-700 border-emerald-500' : 'bg-emerald-800/50 text-emerald-200 border-emerald-700/50'}`}>1</div>
                <div className={`absolute top-12 text-xs font-bold uppercase tracking-wider ${activeStep >= 1 ? 'text-white' : 'text-emerald-200/60'}`}>Step 1: Land</div>
              </div>
              <div className="flex-1 h-1 bg-emerald-500/30 mx-[-5px] relative">
                <div className={`absolute inset-0 bg-white/20 ${activeStep === 1 ? 'animate-pulse' : ''}`}></div>
              </div>
              <div className="relative flex flex-col items-center group flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-4 z-10 transition-colors ${activeStep >= 2 ? 'bg-white text-blue-700 border-blue-500 shadow-lg' : 'bg-emerald-800/50 text-emerald-200 border-emerald-700/50'}`}>2</div>
                <div className={`absolute top-12 text-xs font-bold uppercase tracking-wider ${activeStep >= 2 ? 'text-white' : 'text-emerald-200/60'}`}>Step 2: Finance</div>
              </div>
              <div className="flex-1 h-1 bg-emerald-500/30 mx-[-5px]"></div>
              <div className="relative flex flex-col items-center group">
                <div className="w-10 h-10 rounded-full bg-emerald-800/50 text-emerald-200 flex items-center justify-center font-bold border-4 border-emerald-700/50 z-10">
                  <CheckCircle2 className="w-5 h-5 opacity-40" />
                </div>
                <div className="absolute top-12 text-xs font-bold text-emerald-200/60 uppercase tracking-wider">Finish</div>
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
                  {activeStep === 1 ? 'هەڤبەستا فروتنێ' : 'بسوولا وەرگرتنا پاری'}
                </h1>
                <p className="text-emerald-100 text-sm">
                  {activeStep === 1 ? `${property.title} • $${property.price?.toLocaleString()}` : `Step 2: Linking to Land Contract #${contractData.contractNumber}`}
                </p>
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
                    {isSubmitting ? 'خەریکە...' : 'تەمامکرنا فروتنێ'}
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
                    <ReceiptIcon className="w-4 h-4" />
                    {isSubmitting ? 'خەزن دکت...' : 'خەزن کرنا بسوولێ'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Split Layout */}
      {activeStep === 1 ? (
        <div className="max-w-7xl mx-auto px-4 py-6 animate-in fade-in slide-in-from-left-4 duration-500">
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
                      زانیاریێن نڤیسینگەهێ
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">ناڤێ نڤیسینگەهێ</label>
                        <input
                          type="text"
                          value={contractData.companyName}
                          onChange={(e) => handleInputChange('companyName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                          dir="rtl"
                          placeholder="نڤیسینگەها مکتب"
                        />
                      </div>
                      {/* companyOwner removed per request */}
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">تەلەفون 1</label>
                        <input
                          type="tel"
                          value={contractData.companyPhone1}
                          onChange={(e) => handleInputChange('companyPhone1', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                          placeholder="0751 744 7374"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">تەلەفون 2</label>
                        <input
                          type="tel"
                          value={contractData.companyPhone2}
                          onChange={(e) => handleInputChange('companyPhone2', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                          placeholder="0750 429 5601"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">رێڤەبەر / نوێنەر</label>
                        <input
                          type="text"
                          value={contractData.companyManager}
                          onChange={(e) => handleInputChange('companyManager', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                          dir="rtl"
                          placeholder="ئەنس برواری"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">ناڤونیشان</label>
                        <input
                          type="text"
                          value={contractData.companyAddress}
                          onChange={(e) => handleInputChange('companyAddress', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                          dir="rtl"
                          placeholder="دەهوك - قەسارا"
                        />
                      </div>
                      {/* Logo Upload */}
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">لۆگۆی مەکتەب</label>
                        {companyLogo ? (
                          <div className="flex items-center gap-3">
                            <img src={companyLogo} alt="Logo" className="w-16 h-16 object-contain rounded-lg border border-gray-200" />
                            <button
                              type="button"
                              onClick={() => setCompanyLogo(null)}
                              className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              title="لابردن"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <label className="flex items-center justify-center gap-2 w-full px-3 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/30 transition-colors">
                            <ImagePlus className="w-5 h-5 text-gray-400" />
                            <span className="text-sm text-gray-500">لۆگۆ هەلبژێرە</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleLogoUpload}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1.5">ژمارا هەڤبەستێ (ئوتوماتیک)</label>
                      <input
                        type="text"
                        value={contractData.contractNumber}
                        readOnly
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-700 cursor-not-allowed outline-none text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1.5">رێکەفت</label>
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
                      فروشیار
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">ناڤ *</label>
                        <input
                          type="text"
                          value={contractData.sellerName}
                          onChange={(e) => handleInputChange('sellerName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm"
                          placeholder="ناڤێ فروشیاری"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">تەلەفون</label>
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
                      بکر (کڕیار) *
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">ناڤ *</label>
                        <input
                          type="text"
                          value={contractData.buyerName}
                          onChange={(e) => handleInputChange('buyerName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                          placeholder="ناڤێ بکری"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">تەلەفون *</label>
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
                      زانیاریێن مولکی
                    </h4>

                    {/* Unit Type Selection */}
                    <div className="flex gap-4 mb-4 bg-white p-3 rounded-lg border border-amber-200">
                      <label className="text-sm font-medium text-gray-700">جۆرێ یەکێ:</label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="unitType"
                          value="donum"
                          checked={contractData.unitType === 'donum'}
                          onChange={(e) => handleInputChange('unitType', e.target.value)}
                          className="w-4 h-4 text-amber-600"
                        />
                        <span className="text-sm">دونەم</span>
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
                        <span className="text-sm">نولک</span>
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
                        <span className="text-sm">مەتر</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">جور (جۆری)</label>
                        <select
                          value={contractData.propertyType}
                          onChange={(e) => handleInputChange('propertyType', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white text-sm"
                        >
                          <option value="House">خانی</option>
                          <option value="Villa">ڤێلا</option>
                          <option value="Building">ئاڤاهی</option>
                          <option value="Land">ئەرد</option>
                          <option value="Apartment">شووقە</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">ژ. خانی</label>
                        <input
                          type="text"
                          value={contractData.houseNumber}
                          onChange={(e) => handleInputChange('houseNumber', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">ژ. زنجیرە</label>
                        <input
                          type="text"
                          value={contractData.chainNumber}
                          onChange={(e) => handleInputChange('chainNumber', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">تاخ (گەڕەک)</label>
                        <input
                          type="text"
                          value={contractData.district}
                          onChange={(e) => handleInputChange('district', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">ژ. پارچە</label>
                        <input
                          type="text"
                          value={contractData.parcelNumber}
                          onChange={(e) => handleInputChange('parcelNumber', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">ژ. کەرت</label>
                        <input
                          type="text"
                          value={contractData.sectorNumber}
                          onChange={(e) => handleInputChange('sectorNumber', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">ناڤێ کەرتی</label>
                        <input
                          type="text"
                          value={contractData.sectorName}
                          onChange={(e) => handleInputChange('sectorName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Payment Details */}
                  <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                    <h4 className="text-sm font-semibold text-purple-700 mb-3 flex items-center gap-2">
                      <DollarSign className="w-4 h-4" />
                      دان (زانیاریێن پارەی)
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">بهایێ فروتنێ ($) *</label>
                        <input
                          type="number"
                          value={contractData.salePrice}
                          onChange={(e) => handleInputChange('salePrice', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">کوژمێ داین ($) *</label>
                        <input
                          type="number"
                          value={contractData.paidAmount}
                          onChange={(e) => handleInputChange('paidAmount', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">کوژمێ ماین ($)</label>
                        <input
                          type="number"
                          value={contractData.remainingAmount}
                          readOnly
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-100 text-gray-600 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">دوماهیک ژڤانێ دانی</label>
                        <input
                          type="date"
                          value={contractData.paymentDeadline}
                          onChange={(e) => handleInputChange('paymentDeadline', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                        />
                      </div>
                    </div>
                    <div className="mt-3">
                      <label className="block text-xs font-medium text-gray-600 mb-1">ژڤانێ چۆلکرنێ</label>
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
                      مەرجێن هەڤبەستێ
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 2 - بهای لسەر پئکیاتین</label>
                        <input
                          type="text"
                          value={contractData.term2Details}
                          onChange={(e) => handleInputChange('term2Details', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder="ئەو ل سەر پێک هاتین..."
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 2 - بهای لسەر پئکهاتەن وەک دەسیع بو فروشیاری</label>
                        <input
                          type="text"
                          value={contractData.term2Currency}
                          onChange={(e) => handleInputChange('term2Currency', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder="دۆلار، دینار..."
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">  مەرجێ 3 - کوژمێ سزایێ بو فروشیاری</label>
                        <input
                          type="text"
                          value={contractData.term3Penalty}
                          onChange={(e) => handleInputChange('term3Penalty', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder="کوژمی دراڤ بۆ سزا..."
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 5 - خويكێن فروتنێ و مەزاختی</label>
                        <input
                          type="text"
                          value={contractData.term5Details}
                          onChange={(e) => handleInputChange('term5Details', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder="و مەزاختنێن دی دێ بۆ..."
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 4 - کوژمێ سزایێ بو بکری</label>
                        <input
                          type="text"
                          value={contractData.guarantor}
                          onChange={(e) => handleInputChange('guarantor', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder="ناڤێ کەفیلی..."
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 7 - رێژا دەلالیێ</label>
                        <input
                          type="text"
                          value={contractData.commissionPercent}
                          onChange={(e) => handleInputChange('commissionPercent', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder="بۆ نموونە 2%"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 7 - ناڤێ دەلالی</label>
                        <input
                          type="text"
                          value={contractData.brokerName}
                          onChange={(e) => handleInputChange('brokerName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder="ناڤێ دەلالی..."
                          dir="rtl"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 9 - کریا هەیڤانە</label>
                        <input
                          type="text"
                          value={contractData.witnessDetails}
                          onChange={(e) => handleInputChange('witnessDetails', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                          placeholder="زانیاریێن شاهدان..."
                          dir="rtl"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Signature Names */}
                  <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                    <h4 className="text-sm font-semibold text-indigo-700 mb-3 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      ناڤێن ئیمزاکەران
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">ناڤ ونیمزا فروشیاری</label>
                        <input
                          type="text"
                          value={contractData.sellerSignatureName}
                          onChange={(e) => handleInputChange('sellerSignatureName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                          placeholder="ناڤ ونیمزا فروشیاری..."
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">ناڤ ونیمزا بکری</label>
                        <input
                          type="text"
                          value={contractData.buyerSignatureName}
                          onChange={(e) => handleInputChange('buyerSignatureName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                          placeholder="ناڤ ونیمزا بکری..."
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">شاهید 1</label>
                        <input
                          type="text"
                          value={contractData.witness1}
                          onChange={(e) => handleInputChange('witness1', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                          placeholder="ناڤێ شاهیدی یەکەم..."
                          dir="rtl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">شاهید 2</label>
                        <input
                          type="text"
                          value={contractData.witness2}
                          onChange={(e) => handleInputChange('witness2', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                          placeholder="ناڤێ شاهیدی دووەم..."
                          dir="rtl"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">تێبینیێن دی</label>
                    <textarea
                      value={contractData.notes}
                      onChange={(e) => handleInputChange('notes', e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none resize-none text-sm"
                      placeholder="هەر مەرجەکێ دی..."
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
                    پێشبینینا هەڤبەستێ
                  </h2>
                  <span className="text-xs text-gray-500">پێشبینینا زیندی</span>
                </div>

                <div className="p-4 max-h-[calc(100vh-200px)] overflow-y-auto">
                  {/* Contract Preview - Single A4 Page Design - Exact Match to Template */}
                  <div ref={contractRef} className="bg-white border border-gray-300 overflow-hidden shadow-sm" style={{ width: '210mm', height: '297mm', maxHeight: '297mm', overflow: 'hidden' }}>
                    {/* Contract Content - A4 Layout - Exact Match to Contract Archive Page */}
                    <div className="contract-preview p-[10mm]"
                      style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', height: '297mm', overflow: 'hidden', fontWeight: 600 }}>

                      {/* Header - Simple White Design (matches Contract Archive exactly) */}
                      <div className="bg-white text-black border-b-2 border-black" dir="rtl">
                        <div className="py-3">
                          <div className="flex items-center justify-between">
                            {/* Right Side - Company Info */}
                            <div className="flex-1 text-right">
                              <div className="flex items-center gap-1.5 mb-1">
                                <span className="text-[9.5pt] font-medium text-black">مکتب</span>
                                <span className="text-[9.5pt] font-bold text-blue-900">{contractData.companyName || 'ناڤئ مەکتەبئ داخلبلکە'}</span>
                              </div>
                              <p className="text-[9.5pt] text-black font-medium mt-0.5">بو کرین و فروتنا ئەرد و خانیا و شقە</p>
                              <p className="text-[9.5pt] text-black mt-0.5">ڕیقەبەڕیا : <span className="text-blue-900 font-bold">{contractData.companyManager || 'ناڤئ رئڤەبەری'}</span></p>
                            </div>

                            {/* Center - Logo Space */}
                            <div className="flex-shrink-0 mx-6">
                              {companyLogo ? (
                                <div style={{ width: '60pt', height: '60pt' }} className="overflow-hidden bg-white flex items-center justify-center">
                                  <img src={companyLogo} alt="Logo" className="w-full h-full object-contain" />
                                </div>
                              ) : (
                                <div style={{ width: '60pt', height: '60pt' }} className="border border-gray-300 flex items-center justify-center bg-gray-50">
                                  <div className="text-center"><p className="text-[9.5pt] text-gray-400">Logo</p></div>
                                </div>
                              )}
                            </div>

                            {/* Left Side - Phone Numbers & Info */}
                            <div className="flex-1 text-left">
                              <div className="text-blue-900 font-bold text-sm tracking-wide font-mono leading-tight mb-1">{contractData.companyPhone1 || ''}</div>
                              <div className="text-blue-900 font-bold text-sm tracking-wide font-mono leading-tight mb-1">{contractData.companyPhone2 || ''}</div>
                              <div className="text-blue-900 text-[9.5pt] mt-1 font-medium">{contractData.companyAddress || 'ناڤ و نیشان'}</div>
                              <div className="text-blue-900 text-[9.5pt] mt-0.5 font-mono">{contractData.contractNumber || 'ژ. 2026-1'}</div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Contract Title Row - Simple B&W (matches Contract Archive) */}
                      <div className="pt-2 pb-25 border-gray-300" dir="rtl">
                        <div className="flex justify-between items-center">
                          {/* Unit Type Checkboxes */}
                          <div className="flex gap-4 text-xs">
                            <label className="flex items-center gap-1">
                              <input type="checkbox" checked={contractData.unitType === 'donum'} readOnly className="w-3.5 h-3.5 accent-black" />
                              <span className="font-medium">دونەم</span>
                            </label>
                            <label className="flex items-center gap-1">
                              <input type="checkbox" checked={contractData.unitType === 'nolk'} readOnly className="w-3.5 h-3.5 accent-black" />
                              <span className="font-medium">نولک</span>
                            </label>
                            <label className="flex items-center gap-1">
                              <input type="checkbox" checked={contractData.unitType === 'meter'} readOnly className="w-3.5 h-3.5 accent-black" />
                              <span className="font-medium">مەتر</span>
                            </label>
                          </div>

                          {/* Title Box */}
                          <div className="px-4 py-1 bg-white">
                            <span className="text-black font-bold text-lg">هەڤبەستا فروتنێ</span>
                          </div>

                          {/* Date */}
                          <div className="flex items-center gap-1 text-sm font-medium">
                            <span>بەروار :</span>
                            <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{contractData.contractDate ? new Date(contractData.contractDate).getDate() : '....'}</span>
                            <span>/</span>
                            <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{contractData.contractDate ? new Date(contractData.contractDate).getMonth() + 1 : '....'}</span>
                            <span>/</span>
                            <span className="text-blue-900 font-bold">202{contractData.contractDate ? new Date(contractData.contractDate).getFullYear().toString().slice(-1) : '...'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Main Content */}
                      <div className="py-3 text-[9.5pt] leading-relaxed" dir="rtl">

                        {/* Seller Info Row */}
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-bold text-sm">فروشیار :</span>
                          <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 text-blue-900 font-bold text-sm">{contractData.sellerName || '............................................................'}</span>
                          <span className="font-medium">تەلەفون :</span>
                          <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{contractData.sellerPhone || '..........................'}</span>
                        </div>

                        {/* Buyer Info Row */}
                        <div className="flex items-center gap-2 mb-3">
                          <span className="font-bold text-sm">بکر :</span>
                          <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 mr-4 text-blue-900 font-bold text-sm">{contractData.buyerName || '............................................................'}</span>
                          <span className="font-medium">تەلەفون :</span>
                          <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{contractData.buyerPhone || '..........................'}</span>
                        </div>

                        {/* Notice Line */}
                        <div className="text-[11pt] text-gray-600 mb-3 leading-tight">
                          ـ هەردوو لا سەر ناڤی هەڤبەستی ل دیڤ ئەڤان مرجان ل خوارئ رئککەفتن
                        </div>

                        {/* Property Details Table */}
                        <div className="mb-2">
                          <p className="text-[9.5pt] font-medium mb-3">
                            1. فروشیار دوپات دکەت کو ئەڤ ئاڤاهیێ ساخلەتێن وی ل خوارێ یێ فروتیە بکری.
                          </p>
                          <div className="border border-gray-400">
                            <table className="w-full text-[9.5pt] border-collapse">
                              <thead className="bg-gray-100">
                                <tr>
                                  <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">جورا ئاڤاهی</th>
                                  <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">ژمارا خانی</th>
                                  <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">زنجیره</th>
                                  <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">تاخ</th>
                                  <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">ژمارا پارچن</th>
                                  <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">ژمارا کورتی</th>
                                  <th className="pb-3 pt-0 px-1 font-bold">ناڤی کورتی</th>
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
                          <p>2. بهایێ فروتنێ ئەو ل سەر پێک هاتین <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{contractData.term2Details || '................................'}</span>  بو فروشیاری<span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{contractData.term2Currency || '..................'}</span> وەک دەسیع</p>
                          <p className="pr-4">ژ بکری وەرگرتن و پشتی مامەلەت و راپورت ل تاپویێ ب دوماهیک دهێن دێ پارچن وەرگریت .</p>

                          <p>3. هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی هندێ دێ سوزێ دەت کو <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{contractData.term3Penalty || '..................'}</span>  بدەتێ و پێتڤی چ هوژداریێن فەرمی نینە .</p>

                          <p>4. هە کە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری ئەوژی پشتی مامەلەت و راپورت ل فەرمانگەها</p>
                          <p className="pr-4">تاپویێ ب دوماهیک دهێن و هەکە ژ کرینێ یان هەقی لێڤەبو دێ سوزێ دەت <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{contractData.guarantor || '..............................'}</span>  بدەتە فروشیاری و پێتڤی چ</p>
                          <p className="pr-4">هوژداریێن فەرمی نینە داخازا دسبعی بکەت</p>

                          <p>5. هەمى خویکێن فروتنێ و مەزاختنین دی دێ بو <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{contractData.term5Details || '................................'}</span> کەڤن .</p>

                          <p>6. باجین وەرگرتن و ژێک جوداکرن و راستکرنێ و خویکا ملکى دێ ل سەر فروشیارى بن .</p>

                          <p>7. هەر دوو لا دێ سوزێ دەن کو هەر ئيک ژ وان دەلالين ب رێژا <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold" dir="ltr">{contractData.commissionPercent || '........'}</span> ژ سەدێ ب دەتە دەلالى <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{contractData.brokerName || '.....................'}</span> يێ کو</p>
                          <p className="pr-4">ب ناڤبژێڤانى د هەڤبەستا فروتنێ دا کرى و هەکە ئيک ژ هەردوکا ل مەرجێن ڤێ هەڤبەستێ لێڤەبوو دێ سوزێ دەت کو دووجارکى دەلاليا ل سەرى</p>
                          <p className="pr-4">بدەت . بەلێ هەکە هەردو لا پێک هاتن کو ل هەڤبەستێ لێ ڤەبنەڤە دێ دەلاليا ل سەرى دەن ل ديف رازيبون و پيکهاتنا هەردوو لا</p>
                          <p className="pr-4">ئەڤ هەڤبەسته هاتە ئيمزاکرن .</p>

                          <p>8. ژڤانێ ڤالاکرنا خانی بەر : <span className="border-b border-dotted border-gray-500 px-3 text-blue-900 font-bold">{contractData.vacateDate ? formatDate(contractData.vacateDate) : '......../......../20........'}</span></p>

                          <p>9. فروشیار دێ سوزێ دەت کو خانی ل ژڤانێ دیارکری ل سەری ڤالاکەت بەرەڤاژى وێ دێ کریا هەيڤانه <span className="border-b border-dotted border-gray-500 px-2 text-blue-900 font-bold">{contractData.witnessDetails || '..................'}</span>  دەت .</p>
                        </div>

                        {/* Important Notice */}
                        <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col">
                          <div className="flex gap-1 -mt-2"><span className="font-bold text-black">تیبینی :</span>
                            <span className="text-gray-700">هەر ژ روژا ئیمزاکرنا هەڤبەست پئتڤیە هەردولا مامەلەتا خانی د (15) روژادا ب دوماهی بینن، بەروڤاژی وئ نڤیسیگە</span></div>
                          <span className="text-gray-700 pr-10">نەیا بەریسیاره.</span>
                        </div>

                        {/* Additional Notes */}
                        {contractData.notes && (
                          <div className="text-[9.5pt] mb-3 p-2.5 pt-1 bg-gray-50 border border-gray-300 rounded">
                            <div className="-mt-2">
                              <div className="font-bold text-black mb-1">تئبینی :</div>
                              <pre className="text-gray-700 font-sans text-[9.5pt] whitespace-pre-wrap break-words leading-[1.5em] h-[6.2em] overflow-hidden block">{contractData.notes}</pre>
                            </div>
                          </div>
                        )}

                        {/* Signatures Section - 4 columns (matches Contract Archive exactly) */}
                        <table className="w-full mt-6 text-[9.5pt] border-collapse table-fixed" dir="rtl">
                          <tbody>
                            <tr>
                              {/* Seller */}
                              <td className="w-1/4 text-right align-top px-2 break-words">
                                <p className="font-bold mb-1">ناڤ ونیمزا فروشیاری</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.sellerSignatureName || ''}</p>
                              </td>
                              {/* Witness 1 */}
                              <td className="w-1/4 text-center align-top px-2 break-words">
                                <p className="font-bold mb-1">ناڤ ونیمزا شاهید 1</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.witness1 || ''}</p>
                              </td>
                              {/* Witness 2 */}
                              <td className="w-1/4 text-center align-top px-2 break-words">
                                <p className="font-bold mb-1">ناڤ ونیمزا شاهید 2</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contractData.witness2 || ''}</p>
                              </td>
                              {/* Buyer */}
                              <td className="w-1/4 text-left align-top px-2 break-words">
                                <p className="font-bold mb-1">ناڤ ونیمزا بکری</p>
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
                  زانینێن نڤیسیگەهێ
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">لۆگۆ</label>
                    <input type="file" accept="image/*" onChange={handleLogoUpload}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">ناڤی نڤیسیگەهێ</label>
                    <input type="text" value={financialData.companyName} onChange={e => handleFinancialInput('companyName', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">ژێرناڤ</label>
                    <input type="text" value={financialData.companySubtitle} onChange={e => handleFinancialInput('companySubtitle', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-xs font-medium text-gray-500 mb-1">ڕیقەبەر</label>
                    <input type="text" value={financialData.companyManager} onChange={e => handleFinancialInput('companyManager', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-xs font-medium text-gray-500 mb-1">شار</label>
                    <input type="text" value={financialData.companyCity} onChange={e => handleFinancialInput('companyCity', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">تەلەفون 1</label>
                    <input type="text" value={financialData.companyPhone1} onChange={e => handleFinancialInput('companyPhone1', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" dir="ltr" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">تەلەفون 2</label>
                    <input type="text" value={financialData.companyPhone2} onChange={e => handleFinancialInput('companyPhone2', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" dir="ltr" />
                  </div>
                </div>
              </div>

              {/* Receipt Info */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h3 className="text-sm font-bold text-gray-700 mb-5 pb-2 border-b border-gray-100 flex items-center gap-2">
                  <span className="w-6 h-6 bg-green-100 text-green-600 rounded-lg flex items-center justify-center text-xs">📋</span>
                  زانینێن بسوولەیێ (Receipt Details)
                </h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">ڕێکەفت (Date)</label>
                      <input type="date" value={financialData.receiptDate} onChange={e => handleFinancialInput('receiptDate', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">ژمارا بسوولایێ (No.)</label>
                      <input type="text" value={financialData.contractNumber} readOnly
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-600 cursor-not-allowed font-mono text-center" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">یێ دایە ڤێ (Payer Name)</label>
                      <input type="text" value={financialData.payerName} onChange={e => handleFinancialInput('payerName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">یێ وەرگرتی (Receiver Name)</label>
                      <input type="text" value={financialData.receiverName} onChange={e => handleFinancialInput('receiverName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">من وەرگرت ژبەرێز (Received From)</label>
                    <input type="text" value={financialData.receivedFrom} onChange={e => handleFinancialInput('receivedFrom', e.target.value)}
                      placeholder="ناڤێ کەسێ پارە دای"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">بهایێ گشتی (Total)</label>
                      <input type="number" value={financialData.totalAmount} onChange={e => handleFinancialInput('totalAmount', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">دراو (Currency)</label>
                      <select
                        value={financialData.currencyType || 'دولار'}
                        onChange={(e) => handleFinancialInput('currencyType', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-bold text-right"
                      >
                        <option value="دولار">دولار (USD)</option>
                        <option value="دینار">دینار (IQD)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">کۆژمێ پارەی (Cash)</label>
                      <input type="number" value={financialData.cashAmount} onChange={e => handleFinancialInput('cashAmount', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">پاری مایی (Remain)</label>
                      <input type="number" value={financialData.remainingAmount} readOnly
                        className="w-full px-3 py-2 border border-red-100 rounded-lg text-sm bg-red-50 text-red-600 font-bold font-mono" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">مەرەما پێدانێ (Purpose)</label>
                    <input type="text" value={financialData.paymentPurpose} onChange={e => handleFinancialInput('paymentPurpose', e.target.value)}
                      placeholder="مەبەست ژ پاردانێ"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none text-right" dir="rtl" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5 px-1 text-right">ژبە‌ر (Reason)</label>
                    <input type="text" value={financialData.reason} onChange={e => handleFinancialInput('reason', e.target.value)}
                      placeholder="سەبەب (بو نیشتەجێبوونێ/بازرگانی)"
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
                        خەزن دکت...
                      </>
                    ) : (
                      <>
                        <ReceiptIcon className="w-6 h-6" />
                        خەزن کرنا بسوولێ و تەمامکرن
                      </>
                    )}
                  </button>
                  <p className="text-center text-gray-400 text-xs mt-4 font-medium">
                    ب کلیك کرن ل سەر ڤێ دوگمێ، ئەڤ بسوولە دێ هێتە گرێدان ب هەڤبەستا ژمارە #{contractData.contractNumber}
                  </p>
                </div>
              </div>
            </div>

            {/* PREVIEW */}
            <div className="xl:sticky xl:top-24 xl:self-start">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                  <span className="text-xs font-bold text-gray-700">Financial Receipt Preview (A5)</span>
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                    <div className="w-2 h-2 rounded-full bg-blue-300"></div>
                  </div>
                </div>

                <div className="overflow-hidden bg-gray-200 p-4 sm:p-6 flex justify-center custom-scrollbar max-h-[600px] border-t border-b border-gray-300 relative">
                  <div ref={contractPreviewRef} className="shadow-2xl bg-white shrink-0 flex flex-col items-center" style={{ width: '210mm', height: '297mm', transform: 'scale(0.6)', transformOrigin: 'top center', marginBottom: '-118.8mm', paddingTop: '3px' }}>
                    <FinancialReceiptA5 contract={{ ...financialData, companyLogo }} />
                  </div>
                </div>

                <div className="p-4 bg-blue-50 border-t border-blue-100 flex items-center gap-3">
                  <Receipt className="w-5 h-5 text-blue-600" />
                  <p className="text-[10px] text-blue-700 font-bold leading-relaxed" dir="rtl">
                    ئەڤ بسوولە دێ ب شێوەیەکێ ئوتوماتیک هێتە گرێدان ب هەڤبەستا ئەردی ڤە.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {activeStep === 1 && savedContract && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[200] p-4 animate-in fade-in duration-300">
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

              <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Step 1 Complete!</h2>
              <p className="text-emerald-50 font-medium opacity-90">Land Contract #{savedContract.contractNumber} has been successfully registered.</p>
            </div>

            <div className="p-10">
              <div className="space-y-6">
                <div className="text-center space-y-2 mb-8">
                  <h3 className="text-gray-900 text-xl font-bold">What's the next step?</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">
                    A professional deal usually includes a matching Finance Receipt.
                    Would you like to complete Step 2 now?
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
                        <div className="font-bold text-lg">Continue to Step 2</div>
                        <div className="text-blue-100 text-xs font-medium uppercase tracking-widest">Finance Receipt</div>
                      </div>
                    </div>
                    <ArrowLeft className="w-6 h-6 rotate-180 group-hover:translate-x-2 transition-transform" />
                  </button>

                  <button
                    onClick={() => router.push(`/contracts-archive?contract=${savedContract.id}`)}
                    className="flex items-center justify-center gap-3 w-full py-5 px-6 rounded-3xl text-gray-600 font-bold hover:bg-gray-50 hover:text-gray-900 transition-all border-2 border-transparent hover:border-gray-200"
                  >
                    Maybe Later, Finish Step 1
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
