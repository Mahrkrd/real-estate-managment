'use client'

import { useState, useRef } from 'react'
import { useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import ContractLogo from './ContractLogo'
import {
  X,
  FileText,
  Eye,
  ArrowLeft,
  Printer,
  Download,
  Building2,
  Phone,
  User,
  MapPin,
  Calendar,
  Hash,
  DollarSign,
  CheckCircle2
} from 'lucide-react'

export default function SaleContractModal({
  isOpen,
  onClose,
  property,
  onSubmit
}) {
  const [step, setStep] = useState(1) // 1: form, 2: preview
  const contractRef = useRef(null)
  const { language, t } = useLanguageStore()

  const [contractData, setContractData] = useState({
    // Contract Info
    contractNumber: `${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
    contractDate: new Date().toISOString().split('T')[0],

    // Seller Info (from property)
    sellerName: property?.ownerName || '',
    sellerPhone: property?.ownerPhone || '',

    // Buyer Info
    buyerName: '',
    buyerPhone: '',

    // Property Details
    propertyType: property?.type || 'House',
    houseNumber: property?.areaNumber || '',
    sectorNumber: '',
    sectorName: property?.city || '',
    parcelNumber: '',
    registrationNumber: '',
    areaDonum: '',
    areaMeter: property?.area || '',

    // Sale Info
    salePrice: property?.price || '',
    paidAmount: '',
    remainingAmount: '',
    paymentDeadline: '',

    // Additional Terms
    notes: ''
  })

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
    if (!printContent) return

    // Wait for images to load before printing
    const images = printContent.querySelectorAll('img')
    Promise.all(
      Array.from(images).map((img) => {
        if (img.complete) return Promise.resolve()
        return new Promise((resolve) => {
          img.addEventListener('load', resolve)
          img.addEventListener('error', resolve)
          setTimeout(resolve, 3000) // Timeout after 3 seconds
        })
      })
    ).then(() => {
      const printWindow = window.open('', '_blank')
      if (!printWindow) {
        alert(t('errors.popupBlocked'))
        return
      }

      printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="${language === 'en' ? 'ltr' : 'rtl'}" lang="${language}">
        <head>
          <meta charset="UTF-8">
          <title>هەڵبەستا فروشتن - Sale Contract</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            @page { size: A4; margin: 1px; }
            body { 
              font-family: 'Segoe UI', Tahoma, sans-serif; 
              direction: ${language === 'en' ? 'ltr' : 'rtl'};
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
    }).catch((err) => {
      console.error('Print preparation failed:', err)
      alert(t('errors.failedPreparePrint'))
    })
  }

  const handleSubmit = () => {
    if (onSubmit) {
      onSubmit({
        ...contractData,
        propertyId: property?.id
      })
    }
    onClose()
  }

  if (!isOpen) return null

  const isFormValid = contractData.buyerName &&
    contractData.buyerPhone &&
    contractData.salePrice &&
    contractData.paidAmount

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[95vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {step === 2 && (
              <button
                onClick={() => setStep(1)}
                className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
            )}
            <div>
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <FileText className="w-5 h-5" />
                {step === 1 ? t('contracts.title') : t('contracts.previewTitle')}
              </h2>
              <p className="text-emerald-100 text-sm">
                {step === 1 ? t('contracts.contractDetails') : t('contracts.livePreview')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-6 py-3 bg-gray-50 border-b flex items-center justify-center gap-8">
          <div className={`flex items-center gap-2 ${step >= 1 ? 'text-emerald-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step >= 1 ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>1</div>
            <span className="font-medium text-sm">{t('contracts.contractDetails')}</span>
          </div>
          <div className={`w-16 h-0.5 ${step >= 2 ? 'bg-emerald-600' : 'bg-gray-200'}`} />
          <div className={`flex items-center gap-2 ${step >= 2 ? 'text-emerald-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step >= 2 ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>2</div>
            <span className="font-medium text-sm">{t('contracts.previewTitle')}</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 1 ? (
            <ContractForm
              data={contractData}
              onChange={handleInputChange}
              property={property}
              t={t}
            />
          ) : (
            <ContractPreview
              data={contractData}
              property={property}
              ref={contractRef}
            />
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-gray-50 border-t flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-100 transition-colors font-medium"
          >
            {t('actions.cancel')}
          </button>

          {step === 1 ? (
            <button
              onClick={() => setStep(2)}
              disabled={!isFormValid}
              className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
            >
              <Eye className="w-4 h-4" />
              {t('contracts.previewTitle')}
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={handlePrint}
                className="px-5 py-2.5 border border-emerald-600 text-emerald-600 rounded-xl hover:bg-emerald-50 transition-colors font-medium flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                {t('contracts.print')}
              </button>
              <button
                onClick={handleSubmit}
                className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors font-medium flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {t('contracts.completeSale')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Contract Form Component
function ContractForm({ data, onChange, property, t }) {
  return (
    <div className="space-y-6">
      {/* Contract Info */}
      <div className="bg-gray-50 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <Hash className="w-4 h-4 text-emerald-600" />
          {t('contracts.contractDetails')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.receiptNo')}</label>
            <input
              type="text"
              value={data.contractNumber}
              onChange={(e) => onChange('contractNumber', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
              placeholder={t('placeholders.contractNumber')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.date')}</label>
            <input
              type="date"
              value={data.contractDate}
              onChange={(e) => onChange('contractDate', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all"
              placeholder={t('placeholders.contractDate')}
            />
          </div>
        </div>
      </div>

      {/* Parties Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Seller */}
        <div className="bg-blue-50 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-blue-700 mb-4 flex items-center gap-2">
            <User className="w-4 h-4" />
            {t('contracts.seller')}
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('admin.fullName')} *</label>
              <input
                type="text"
                value={data.sellerName}
                onChange={(e) => onChange('sellerName', e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white transition-all"
                placeholder={t('placeholders.ownerName')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.phone')}</label>
              <input
                type="tel"
                value={data.sellerPhone}
                onChange={(e) => onChange('sellerPhone', e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white transition-all"
                placeholder={t('placeholders.phone')}
              />
            </div>
          </div>
        </div>

        {/* Buyer */}
        <div className="bg-emerald-50 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-emerald-700 mb-4 flex items-center gap-2">
            <User className="w-4 h-4" />
            {t('contracts.buyer')}
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('admin.fullName')} *</label>
              <input
                type="text"
                value={data.buyerName}
                onChange={(e) => onChange('buyerName', e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white transition-all"
                placeholder={t('placeholders.buyerName')}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.phone')} *</label>
              <input
                type="tel"
                value={data.buyerPhone}
                onChange={(e) => onChange('buyerPhone', e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white transition-all"
                placeholder={t('placeholders.buyerPhone')}
                required
              />
            </div>
          </div>
        </div>
      </div>

      {/* Property Details */}
      <div className="bg-amber-50 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-amber-700 mb-4 flex items-center gap-2">
          <Building2 className="w-4 h-4" />
          {t('contracts.propertyInfo')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.unitType')}</label>
            <select
              value={data.propertyType}
              onChange={(e) => onChange('propertyType', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white transition-all"
            >
              <option value="House">{t('property.house')}</option>
              <option value="Villa">{t('property.villa')}</option>
              <option value="Building">{t('property.building')}</option>
              <option value="Land">{t('property.land')}</option>
              <option value="Apartment">{t('property.apartment')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.houseNo')}</label>
            <input
              type="text"
              value={data.houseNumber}
              onChange={(e) => onChange('houseNumber', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white transition-all"
              placeholder={t('placeholders.houseNumber')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.sectorNo')}</label>
            <input
              type="text"
              value={data.sectorNumber}
              onChange={(e) => onChange('sectorNumber', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white transition-all"
              placeholder={t('placeholders.sectorNumber')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.sectorName')}</label>
            <input
              type="text"
              value={data.sectorName}
              onChange={(e) => onChange('sectorName', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white transition-all"
              placeholder={t('placeholders.sectorName')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.parcelNo')}</label>
            <input
              type="text"
              value={data.parcelNumber}
              onChange={(e) => onChange('parcelNumber', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white transition-all"
              placeholder={t('placeholders.parcelNumber')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.chainNo')}</label>
            <input
              type="text"
              value={data.registrationNumber}
              onChange={(e) => onChange('registrationNumber', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white transition-all"
              placeholder={t('placeholders.registrationNumber')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.donum')}</label>
            <input
              type="text"
              value={data.areaDonum}
              onChange={(e) => onChange('areaDonum', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white transition-all"
              placeholder={t('placeholders.areaDonum')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.meter')}</label>
            <input
              type="number"
              value={data.areaMeter}
              onChange={(e) => onChange('areaMeter', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white transition-all"
              placeholder={t('placeholders.areaMeter')}
            />
          </div>
        </div>
      </div>

      {/* Payment Details */}
      <div className="bg-purple-50 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-purple-700 mb-4 flex items-center gap-2">
          <DollarSign className="w-4 h-4" />
          {t('contracts.paymentInfo')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.salePrice')} *</label>
              <input
                type="number"
                value={data.salePrice}
                onChange={(e) => onChange('salePrice', e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
                placeholder={t('placeholders.salePrice')}
                required
              />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.paidAmount')} *</label>
              <input
                type="number"
                value={data.paidAmount}
                onChange={(e) => onChange('paidAmount', e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
                placeholder={t('placeholders.paidAmount')}
                required
              />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.remaining')}</label>
            <input
              type="number"
              value={data.remainingAmount}
              readOnly
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-100 text-gray-600 outline-none"
              placeholder={t('placeholders.remainingAmount')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.deadline')}</label>
            <input
              type="date"
              value={data.paymentDeadline}
              onChange={(e) => onChange('paymentDeadline', e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white transition-all"
              placeholder={t('placeholders.paymentDeadline')}
            />
          </div>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1.5">{t('contracts.notes')}</label>
        <textarea
          value={data.notes}
          onChange={(e) => onChange('notes', e.target.value)}
          rows={3}
          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none resize-none transition-all"
          placeholder={t('placeholders.notes')}
        />
      </div>
    </div>
  )
}

// Contract Preview Component
import { forwardRef } from 'react'

const ContractPreview = forwardRef(function ContractPreview({ data, property }, ref) {
  const { language, tForLang } = useLanguageStore()
  const { user } = useAuthStore()

  const getBrandedData = (d) => {
    if (!d || !user) return d;
    return {
      ...d,
      companyName: d.companyName || user.office_name,
      companyLogo: d.companyLogo || d.office_logo || user.office_logo,
      companyPhone1: d.companyPhone1 || user.phone_1,
      companyPhone2: d.companyPhone2 || user.phone_2,
      companyManager: d.companyManager || user.manager_name,
      companyAddress: d.companyAddress || user.address,
      companySubtitle: d.companySubtitle || tForLang(language, 'rentContract.subtitle') || tForLang(language, 'contracts.subtitle')
    };
  }

  const contractData = getBrandedData(data) || data;

  const formatDate = (dateStr) => {
    if (!dateStr) return '___________'
    const date = new Date(dateStr)
    return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`
  }

  const formatCurrency = (amount) => {
    if (!amount) return '___________'
    return Number(amount).toLocaleString()
  }

  return (
    <div className="bg-white">
      {/* Print-Ready Contract */}
      <div ref={ref} className="contract-preview mx-auto p-[15px]" style={{ backgroundColor: 'white', color: 'black', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif" }}>
        
        {/* Header - Premium 3-Column Letterhead Design */}
        <div className="bg-white text-black border-b-2 border-black mb-4" dir={language === 'en' ? 'ltr' : 'rtl'}>
          <div className="py-3 px-2">
            <div className="flex items-center justify-between gap-4">
              {/* Right Side - Office Info (RTL) */}
              <div className="flex-1 text-right space-y-0.5">
                <div className="pt-2"></div>
                <div className="text-[20pt] font-black text-blue-900 leading-none py-1">
                  مكتب {contractData.companyName || 'ابو یوسف'}
                </div>
                <div className="text-[10pt] font-bold text-gray-700 leading-tight">
                  بو کرین و فروتنا ئەرد و خانیا و شقە
                </div>
                <div className="text-[10pt] font-bold text-gray-800 pt-0.5">
                  رێڤەبەریا : <span className="text-blue-900 font-bold">{contractData.companyManager || 'ناڤێ رێڤەبەری'}</span>
                </div>
              </div>

              {/* Center - Logo Section */}
              <div className="flex-shrink-0 px-4">
                <ContractLogo logoUrl={contractData.companyLogo} className="w-[28mm] h-[28mm] border-2 border-gray-300 flex flex-col items-center justify-center bg-white rounded-lg shadow-sm overflow-hidden" />
              </div>

              {/* Left Side - Contact Info & Contract No (RTL) */}
              <div className="flex-1 text-left space-y-1 ps-4">
                <div className="text-[11.5pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                  {contractData.companyPhone1 || '0750 000 0000'}
                </div>
                <div className="text-[11.5pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                  {contractData.companyPhone2 || '0751 000 0000'}
                </div>
                <div className="text-[9.5pt] font-bold text-gray-700 pt-1">
                  دەهوك - ناڤ و نیشان
                </div>
                <div className="text-[11.5pt] font-black text-blue-900/80 uppercase">
                  ژ. {contractData.contractNumber || '---'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-Header: Date, Title, Units */}
        <div className="py-2 border-b border-gray-200 mb-6" dir={language === 'en' ? 'ltr' : 'rtl'}>
          <div className="flex justify-between items-center px-2">
            {/* Date */}
            <div className="flex items-center gap-1 text-[10pt] font-bold">
              <span>بەروار :</span>
              <span className="text-blue-900 font-black">
                {contractData.contractDate ? new Date(contractData.contractDate).toLocaleDateString('en-GB').replace(/\//g, ' / ') : '../../....'}
              </span>
            </div>

            {/* Title in Center */}
            <div className="text-[18pt] font-black text-black">هەڤبەستا فروتنێ</div>

            {/* Units on the right */}
            <div className="flex gap-4 text-[9.5pt] font-bold">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={data.unitType === 'donum'} readOnly className="w-4 h-4 accent-black" />
                <span>دونەم</span>
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={data.unitType === 'nolk'} readOnly className="w-4 h-4 accent-black" />
                <span>نولک</span>
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={data.unitType === 'meter' || !data.unitType} readOnly className="w-4 h-4 accent-black" />
                <span>مەتر</span>
              </label>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="py-2 text-[9.5pt] leading-relaxed" dir={language === 'en' ? 'ltr' : 'rtl'}>

          {/* Parties Section */}
          <div className="space-y-4 mb-4 px-2">
            <div className="flex items-center gap-4">
              <div className="flex-[2] flex items-center gap-2">
                <span className="font-black text-[11pt] whitespace-nowrap">فروشیار :</span>
                <span className="flex-1 border-b-2 border-dotted border-gray-400 min-h-[22pt] px-2 text-blue-900 font-black text-[12pt]">
                  {data.sellerName || '................................................'}
                </span>
              </div>
              <div className="flex-1 flex items-center gap-2 justify-end">
                <span className="font-bold text-[10pt]">تەلەفون :</span>
                <span className="w-40 border-b-2 border-dotted border-gray-400 px-2 text-blue-900 font-black text-[11pt] text-center" dir="ltr">
                  {data.sellerPhone || '..............'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-[2] flex items-center gap-2">
                <span className="font-black text-[11pt] whitespace-nowrap">بکر :</span>
                <span className="flex-1 border-b-2 border-dotted border-gray-400 min-h-[22pt] px-2 text-blue-900 font-black text-[12pt]">
                  {data.buyerName || '................................................'}
                </span>
              </div>
              <div className="flex-1 flex items-center gap-2 justify-end">
                <span className="font-bold text-[10pt]">تەلەفون :</span>
                <span className="w-40 border-b-2 border-dotted border-gray-400 px-2 text-blue-900 font-black text-[11pt] text-center" dir="ltr">
                  {data.buyerPhone || '..............'}
                </span>
              </div>
            </div>
          </div>

          <div className="text-[10pt] text-gray-700 mb-4 leading-tight ps-2">
            هەردوو لا لسەر ئەڤێ هەڤبەستێ ل دیڤ ئەڤان مەرجێن ل خارێ رێککەفتن
          </div>

          {/* Property Details Table */}
          <div className="mb-6">
            <p className="text-[10pt] font-black mb-3 ps-2">
              ل دیڤ ئەڤان زانیاریێن ل خوارێ دیارکری :
            </p>
            <div className="mx-2">
              <table className="w-full text-[10pt] text-center">
                <thead>
                  <tr>
                    <th className="font-black">جوری ناڤاهی</th>
                    <th className="font-black">ژمارا خانی</th>
                    <th className="font-black">زنجیرە</th>
                    <th className="font-black">تاخ</th>
                    <th className="font-black">ژمارا پارچی</th>
                    <th className="font-black">ژمارا کورتێ</th>
                    <th className="font-black">ناڤى کورتێ</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="text-blue-900 font-black">
                    <td>{data.propertyType || '....'}</td>
                    <td dir="ltr">{data.houseNumber || '....'}</td>
                    <td dir="ltr">{data.chainNumber || '....'}</td>
                    <td>{data.district || '....'}</td>
                    <td dir="ltr">{data.parcelNumber || '....'}</td>
                    <td dir="ltr">{data.sectorNumber || '....'}</td>
                    <td>{data.sectorName || '....'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Summary */}
          <div className="bg-purple-50 rounded-lg p-4 mb-6 border border-purple-200">
            <h3 className="font-bold text-purple-700 mb-3 border-b border-purple-200 pb-2">زانیاری پارە (Payment Details)</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex justify-between">
                <span className="font-medium">بهایی فروشتنی:</span>
                <span className="font-bold text-gray-900" dir="ltr">${formatCurrency(data.salePrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">پارەی دراو:</span>
                <span className="font-bold text-emerald-600" dir="ltr">${formatCurrency(data.paidAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">پارەی ماوە:</span>
                <span className="font-bold text-red-600" dir="ltr">${formatCurrency(data.remainingAmount)}</span>
              </div>
              {data.paymentDeadline && (
                <div className="flex justify-between">
                  <span className="font-medium">دواماوەی پارەدان:</span>
                  <span className="font-bold">{formatDate(data.paymentDeadline)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Contract Terms */}
          <div className="mb-6">
            <h3 className="font-bold text-gray-700 mb-3">مەرجێن هەڵبەستی (Contract Terms)</h3>
            <ol className="text-xs text-gray-600 space-y-2 leading-relaxed">
              <li className="flex gap-2">
                <span className="font-bold">1.</span>
                <span>فروشیار دوپات دکەت کو ئەڤ ئاڤاهیێ ساخلەتێن وی ل خوارێ یێن فروتیە بکری.</span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold">2.</span>
                <span>بهایێ فروتنێ ئەو ل سەر پێکهاتین <span className="border-b border-gray-400 px-2 font-medium bg-gray-50">{data.salePrice ? formatCurrency(data.salePrice) : '.........'}</span> دینار و فروشیاری <span className="border-b border-gray-400 px-2 font-medium bg-gray-50">{data.paidAmount ? formatCurrency(data.paidAmount) : '.........'}</span> وەک دەسیع ژ بکری وەرگرتن و پشتی مامەلەت و راپورت ل تاپویێ ب دوماهیک دهێن دێ پارێ مای وەرگریت .</span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold">3.</span>
                <span>هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی هندێ دێ سوزێ دەت کو <span className="border-b border-gray-400 px-2 font-medium bg-gray-50">{data.paidAmount ? formatCurrency(data.paidAmount) : '.........'}</span> دینارا بدەتی و پێتڤی چ هوژداریێن فەرمی نینە .</span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold">4.</span>
                <span>هە کە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری ئەوژی پشتی مامەلەت وراپورت ل فەرمانگەها تاپویێ بدوماهیک دهێن و هەکە ژ کرینێ یان هەقی لێڤەبو دێ سوزێ دەت <span className="border-b border-gray-400 px-2 font-medium bg-gray-50">.........</span> دینارا بدەتە فروشیاری و پێتڤی چ هوژداریێن فەرمی نینە داخوا دسبعی بکەت</span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold">5.</span>
                <span>هەمى خويكێن فروتنێ و مەزاختنێن دی دێ بو <span className="border-b border-gray-400 px-2 font-medium bg-gray-50">.........</span> كه‌ڤن .</span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold">6.</span>
                <span>باجێن وەرگرتن و ژێک جوداکرن و راستکرنێ و خويكا ملكى دێ ل سه‌ر فروشيارى بن .</span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold">7.</span>
                <span>هه‌ر دوو لا دێ سوزێ ده‌ن كو هه‌ر ئيك ژ وان ده‌لالين ب رێژا <span className="border-b border-gray-400 px-2 font-medium bg-gray-50">.........</span> ژ سه‌دێ ب ده‌ته‌ ده‌لالى ..................... يێ كو ب ناڤبژێڤانى د هه‌ڤبه‌ستا فروتنێ دا كرى و هه‌كه‌ ئيك ژ هه‌ردوكا ل مه‌رجێن ڤێ هه‌ڤبه‌ستێ لێڤه‌بوو دێ سوزێ ده‌ت كو دووجاركى ده‌لاليا ل سه‌رى بده‌ت . به‌لێ هه‌كه‌ هه‌ردو لا پێك هاتن كو ل هه‌ڤبه‌ستێ لێ ڤه‌بنه‌ڤه دێ ده‌لاليا ل سه‌رى ده‌ن ل ديف رازيبون و پيكهاتنا هه‌ردوو لا ئه‌ڤ هه‌ڤبه‌سته هاته‌ ئيمزاكرن .</span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold">8.</span>
                <span>ژڤانێ ڤالاکرنا خانی بەر : <span className="border-b border-gray-400 px-2 font-medium bg-gray-50">   /   / 20</span></span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold">9.</span>
                <span>فروشیار دێ سوزێ دەت کو خانی ل ژڤانێ دیارکری ل سەری ڤالاکەت بەرەڤاژى وێ دێ کریا هەيڤانه <span className="border-b border-gray-400 px-2 font-medium bg-gray-50">.........</span> دينارا ده‌ت .</span>
              </li>
            </ol>
          </div>

          {/* Notes */}
          {data.notes && (
            <div className="bg-gray-50 rounded-lg p-4 mb-6 border">
              <h3 className="font-bold text-gray-700 mb-2">{tForLang(language, 'contracts.template.noteLabel')}</h3>
              <p className="text-sm text-red-600">{data.notes}</p>
            </div>
          )}

          {/* Signatures */}
          <div className="contract-signatures grid grid-cols-3 gap-6 pt-6 border-t-2 border-gray-300">
            <div className="text-center">
              <p className="font-bold text-gray-700 mb-12">ناڤ و ئیمزا بکری</p>
              <div className="border-t border-gray-400 pt-2">
                <p className="text-sm text-gray-600">Buyer Signature</p>
              </div>
            </div>
            <div className="text-center">
              <p className="font-bold text-gray-700 mb-12">دیدەڤان</p>
              <div className="border-t border-gray-400 pt-2">
                <p className="text-sm text-gray-600">Witness</p>
              </div>
            </div>
            <div className="text-center">
              <p className="font-bold text-gray-700 mb-12">ناڤ و ئیمزا فروشیار</p>
              <div className="border-t border-gray-400 pt-2">
                <p className="text-sm text-gray-600">Seller Signature</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
})

// Print Styles
const printStyles = `
  .contract-preview {
    background: white;
    width: 100%;
    max-width: 800px;
    margin: 0 auto;
  }
  
  table {
    width: 100%;
    border-collapse: collapse;
  }
  
  th, td {
    padding: 8px;
    text-align: center;
    border: 1px solid #d1d5db;
  }
  
  thead {
    background-color: #fef3c7;
  }
  
  .bg-gradient-to-r {
    background: linear-gradient(to right, #047857, #065f46);
  }
  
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
  .text-gray-900 { color: #111827; }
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
  .p-4 { padding: 1rem; }
  .p-6 { padding: 1.5rem; }
  .mb-2 { margin-bottom: 0.5rem; }
  .mb-3 { margin-bottom: 0.75rem; }
  .mb-4 { margin-bottom: 1rem; }
  .mb-6 { margin-bottom: 1.5rem; }
  .mb-12 { margin-bottom: 3rem; }
  .pb-2 { padding-bottom: 0.5rem; }
  .pt-2 { padding-top: 0.5rem; }
  .pt-6 { padding-top: 1.5rem; }
  
  .font-bold { font-weight: bold; }
  .font-medium { font-weight: 500; }
  .text-sm { font-size: 0.875rem; }
  .text-xs { font-size: 0.75rem; }
  .text-xl { font-size: 1.25rem; }
  .text-2xl { font-size: 1.5rem; }
  .text-center { text-align: center; }
  
  .flex { display: flex; }
  .grid { display: grid; }
  .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .gap-2 { gap: 0.5rem; }
  .gap-4 { gap: 1rem; }
  .gap-6 { gap: 1.5rem; }
  .justify-between { justify-content: space-between; }
  .items-center { align-items: center; }
  
  .border-t { border-top: 1px solid; }
  .border-t-2 { border-top: 2px solid; }
  .border-b { border-bottom: 1px solid; }
  .border-l { border-left: 1px solid; }
  
  .overflow-hidden { overflow: hidden; }
  .space-y-2 > * + * { margin-top: 0.5rem; }
  .leading-relaxed { line-height: 1.625; }
  .list-decimal { list-style-type: decimal; }
  .list-inside { list-style-position: inside; }
  
  .flex-1 { flex: 1 1 0%; }
  .w-16 { width: 4rem; }
`

export { ContractPreview }
