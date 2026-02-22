'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import { useAuthStore } from '../../../lib/auth'
import { useContractStore } from '../../../lib/data'
import { ArrowLeft, Save, Printer, Download, Receipt } from 'lucide-react'

export default function FinancialContractPage() {
    const router = useRouter()
    const params = useParams()
    const searchParams = useSearchParams()
    const source = params?.source || 'new'

    const contractRef = useRef(null)
    const { user } = useAuthStore()
    const { addContract, getNextContractNumber, contracts } = useContractStore()

    const [isSubmitting, setIsSubmitting] = useState(false)
    const [savedContract, setSavedContract] = useState(null)
    const [companyLogo, setCompanyLogo] = useState(null)

    const currentYear = new Date().getFullYear()

    const [formData, setFormData] = useState({
        // Company Info
        companyName: 'نڤیسیگەها مکتب',
        companySubtitle: 'بو کرین وفرۆتنا ئەرد وخانیا وشقە',
        companyManager: 'ڕیقەبەریا :',
        companyPhone1: '',
        companyPhone2: '',
        companyCity: 'ناڤ و نیشان',

        // Receipt Info
        contractNumber: '',
        receiptDate: new Date().toISOString().split('T')[0],
        currencyType: 'دولار',
        amount: '',            // amount box

        // Receipt Fields
        receivedFrom: '',      // من وەرگرت ژبەرێنز
        paymentPurpose: '',    // هندەك پارە کو بنقیسن دبیتە
        reason: '',            // ژبه‌ر
        totalAmount: '',       // سەرجەمی پارەی
        cashAmount: '',        // پاری گەهشتی
        remainingAmount: '',   // پاری مایی

        // Signatures
        payerName: '',         // یی دایەشی
        receiverName: '',      // یی وەرگرتی

        // Notes
        notes: '',
    })

    const handleInput = (field, value) => setFormData(prev => ({ ...prev, [field]: value }))

    // Generate contract number on load
    useEffect(() => {
        const next = getNextContractNumber(user?.id)
        setFormData(prev => ({ ...prev, contractNumber: next }))
    }, [user?.id, contracts.length])

    const formatDate = (dateStr) => {
        if (!dateStr) return '___  /  ___  /  ___'
        const d = new Date(dateStr)
        return `${d.getDate()}  /  ${d.getMonth() + 1}  /  ${d.getFullYear()}`
    }

    const handleLogoUpload = (e) => {
        const file = e.target.files?.[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = (ev) => setCompanyLogo(ev.target.result)
        reader.readAsDataURL(file)
    }

    const handleSave = () => {
        if (!formData.receivedFrom || !formData.amount) {
            alert('تکایە خانێن پێویست پڕ بکە')
            return
        }
        setIsSubmitting(true)

        const saved = addContract({
            contractNumber: formData.contractNumber,
            contractDate: formData.receiptDate,
            type: 'financial_receipt',
            contractStep: null,

            // Receipt fields
            receivedFrom: formData.receivedFrom,
            paymentPurpose: formData.paymentPurpose,
            reason: formData.reason,
            salePrice: formData.amount,
            totalAmount: formData.totalAmount,
            cashAmount: formData.cashAmount,
            remainingAmount: formData.remainingAmount,

            // Names
            sellerName: formData.receiverName,
            buyerName: formData.receivedFrom,
            buyerPhone: '',

            // Company
            companyName: formData.companyName,
            companyPhone1: formData.companyPhone1,
            companyPhone2: formData.companyPhone2,
            companyAddress: formData.companyCity,
            companyManager: formData.companyManager,
            companyLogo: companyLogo,

            // Signatures
            buyerSignatureName: formData.payerName,
            sellerSignatureName: formData.receiverName,

            notes: formData.notes,
        }, user?.id)

        setSavedContract(saved)

        try {
            if (saved?.id) {
                router.push(`/contracts-archive?contract=${saved.id}`)
            }
        } catch (e) { /* ignore */ }
    }

    const handlePrint = async () => {
        try {
            const html2canvas = (await import('html2canvas')).default
            const element = contractRef.current
            if (!element) return
            const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
            const imgData = canvas.toDataURL('image/png')
            const printWindow = window.open('', '_blank')
            // Print as A5 landscape (half A4)
            printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>بسوولا وەرگرتنا پاری</title><style>*{margin:0;padding:0;} @page{size:210mm 148mm landscape;margin:0;} html,body{width:210mm;height:148mm;overflow:hidden;} body{display:flex;justify-content:center;align-items:center;} img{width:210mm;height:148mm;object-fit:fill;}</style></head><body><img src="${imgData}"/></body></html>`)
            printWindow.document.close()
            printWindow.focus()
            setTimeout(() => { printWindow.print(); printWindow.close() }, 500)
        } catch (e) { console.error(e) }
    }

    const handleDownloadPDF = async () => {
        try {
            const html2canvas = (await import('html2canvas')).default
            const { jsPDF } = await import('jspdf')
            const element = contractRef.current
            if (!element) return
            const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
            const imgData = canvas.toDataURL('image/jpeg', 0.95)
            // A5 landscape PDF (210mm x 148mm)
            const pdf = new jsPDF('l', 'mm', 'a5')
            pdf.addImage(imgData, 'JPEG', 0, 0, 210, 148)
            pdf.save(`Receipt_${formData.contractNumber}.pdf`)
        } catch (e) { console.error(e) }
    }

    // ─── Single half-A4 receipt (A5 landscape: 210mm × 148mm) ─────────────────
    const ReceiptBlock = () => (
        <div style={{
            border: '2px solid #1a1a1a',
            fontFamily: "'Arial', 'Tahoma', sans-serif",
            backgroundColor: '#ffffff',
            width: '210mm',
            minHeight: '148mm',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '5mm 8mm',
            boxSizing: 'border-box',
        }} dir="rtl">

            {/* ── Header ── */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '2mm' }}>
                {/* Right: Company text */}
                <div style={{ flex: 1, textAlign: 'right' }}>
                    <div style={{ fontSize: '14pt', fontWeight: 900, color: '#c0392b', lineHeight: 1.1 }}>
                        {formData.companyName}
                    </div>
                    <div style={{ fontSize: '8.5pt', color: '#1a1aff', fontWeight: 700 }}>{formData.companySubtitle}</div>
                    <div style={{ fontSize: '8pt', color: '#1a1a1a', marginTop: '0.5mm' }}>{formData.companyManager}</div>
                    <div style={{ fontSize: '9.5pt', fontWeight: 900, color: '#c0392b', fontFamily: 'monospace', lineHeight: 1.3 }}>{formData.companyPhone1}</div>
                    <div style={{ fontSize: '9.5pt', fontWeight: 900, color: '#c0392b', fontFamily: 'monospace', lineHeight: 1.3 }}>{formData.companyPhone2}</div>
                    <div style={{ fontSize: '8.5pt', color: '#1a1aff', fontWeight: 700 }}>{formData.companyCity}</div>
                </div>

                {/* Center: Logo */}
                <div style={{ width: '26mm', height: '26mm', margin: '0 4mm', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #ccc', backgroundColor: '#f5f5f5' }}>
                    {companyLogo
                        ? <img src={companyLogo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        : <span style={{ fontSize: '8pt', color: '#999' }}>Logo</span>}
                </div>

                {/* Left: Title + Date + Amount */}
                <div style={{ flex: 1, textAlign: 'left' }}>
                    <div style={{ textAlign: 'center', fontSize: '10.5pt', fontWeight: 900, color: '#1a1a1a', border: '1.5px solid #1a1a1a', padding: '1.5px 6px', marginBottom: '2mm', display: 'inline-block' }}>
                        ( بسوولا وەرگرتنا پاری )
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2mm', fontSize: '8.5pt', marginBottom: '1.5mm' }}>
                        <span style={{ fontWeight: 700 }}>بەرووار :</span>
                        <span style={{ borderBottom: '1px solid #1a1a1a', minWidth: '30mm' }}>{formatDate(formData.receiptDate)}</span>
                    </div>
                    {/* Amount box */}
                    <div style={{ border: '2px solid #1a1a1a', textAlign: 'center', padding: '1.5mm 5mm', display: 'inline-block', minWidth: '32mm', maxWidth: '40mm' }}>
                        <div style={{ fontSize: '7.5pt', fontWeight: 700, borderBottom: '1px solid #1a1a1a', paddingBottom: '0.5mm', marginBottom: '0.5mm', letterSpacing: '2px' }}>{formData.currencyType?.split('').join(' ')}</div>
                        <div style={{ fontSize: '12pt', fontWeight: 900, color: '#1a1aff', minHeight: '7mm', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{formData.amount || ''}</div>
                    </div>
                </div>
            </div>

            {/* No. */}
            <div style={{ fontSize: '9pt', fontWeight: 700, marginBottom: '2mm', direction: 'ltr', textAlign: 'left' }}>
                No.&nbsp;<span style={{ borderBottom: '1px solid #1a1a1a', minWidth: '16mm', display: 'inline-block', fontFamily: 'monospace' }}>{formData.contractNumber}</span>
            </div>

            {/* ── Fields ── */}
            <div style={{ fontSize: '9.5pt', lineHeight: 1.6, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2mm', marginBottom: '0.5mm' }}>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', fontSize: '9pt' }}>من وەرگرت ژبەرێنز :</span>
                    <span style={{ flex: 1, borderBottom: '1.5px dotted #555', color: '#1a1aff', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{formData.receivedFrom}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2mm', marginBottom: '0.5mm' }}>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', fontSize: '9pt' }}>هندەك پارە کو بنقیسن دبیتە :</span>
                    <span style={{ flex: 1, borderBottom: '1.5px dotted #555', color: '#1a1aff', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{formData.paymentPurpose}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2mm', marginBottom: '0.5mm' }}>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', fontSize: '9pt' }}>ژبە‌ ر :</span>
                    <span style={{ flex: 1, borderBottom: '1.5px dotted #555', color: '#1a1aff', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{formData.reason}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2mm', marginBottom: '0.5mm' }}>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', fontSize: '9pt' }}>سەرجەمی پارەی :</span>
                    <span style={{ flex: 1, borderBottom: '1.5px dotted #555', color: '#1a1aff', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{formData.totalAmount}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2mm', marginBottom: '0.5mm' }}>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', fontSize: '9pt' }}>پاری گەهشتی :</span>
                    <span style={{ flex: 1, borderBottom: '1.5px dotted #555', color: '#1a1aff', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{formData.cashAmount}</span>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', marginRight: '3mm', fontSize: '9pt' }}>پاری́ مایی :</span>
                    <span style={{ width: '28mm', borderBottom: '1.5px dotted #555', color: '#c0392b', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{formData.remainingAmount}</span>
                </div>
            </div>

            {/* Red separator */}
            <div style={{ height: '1.5px', backgroundColor: '#c0392b', margin: '3mm 0' }} />

            {/* ── Signatures ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: '9pt' }}>
                <div style={{ textAlign: 'center', minWidth: '40mm' }}>
                    <div style={{ borderBottom: '1.5px dotted #555', minHeight: '11pt', marginBottom: '1mm', color: '#1a1aff', fontWeight: 700 }}>{formData.payerName}</div>
                    <div style={{ fontWeight: 900 }}>یی دایەشی</div>
                </div>
                <div style={{ textAlign: 'center', minWidth: '40mm' }}>
                    <div style={{ borderBottom: '1.5px dotted #555', minHeight: '11pt', marginBottom: '1mm', color: '#1a1aff', fontWeight: 700 }}>{formData.receiverName}</div>
                    <div style={{ fontWeight: 900 }}>یی وەرگرتی</div>
                </div>
            </div>
        </div>
    )

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/10">
            {/* ── Top Bar ── */}
            <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                    <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                        <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                            <Receipt className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <h1 className="text-base font-bold text-gray-800">Finance Contract</h1>
                            <p className="text-xs text-gray-500">Finance Receipt Contract</p>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-white rounded-xl text-sm font-medium hover:bg-gray-800 transition-colors">
                        <Printer className="w-4 h-4" /> چاپکرن
                    </button>
                    <button onClick={handleDownloadPDF} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors">
                        <Download className="w-4 h-4" /> PDF
                    </button>
                    <button onClick={handleSave} disabled={isSubmitting}
                        className="flex items-center gap-2 px-5 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-colors disabled:opacity-50">
                        <Save className="w-4 h-4" />
                        {isSubmitting ? 'پاشەکەوتکرن...' : 'پاشەکەوتکرن'}
                    </button>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 py-6 grid grid-cols-1 xl:grid-cols-2 gap-6">

                {/* ── LEFT: Form ── */}
                <div className="space-y-4">

                    {/* Company Info */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-700 mb-4 pb-2 border-b border-gray-100 flex items-center gap-2">
                            <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-xs">🏢</span>
                            زانیاریا نڤیسیگەیێ
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="col-span-2">
                                <label className="block text-xs font-medium text-gray-500 mb-1">ناڤئ نڤیسیگەیێ</label>
                                <input type="text" value={formData.companyName} onChange={e => handleInput('companyName', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                            </div>
                            <div className="col-span-2">
                                <label className="block text-xs font-medium text-gray-500 mb-1">ژێرناڤ</label>
                                <input type="text" value={formData.companySubtitle} onChange={e => handleInput('companySubtitle', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">ڕیقەبەر</label>
                                <input type="text" value={formData.companyManager} onChange={e => handleInput('companyManager', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">شار</label>
                                <input type="text" value={formData.companyCity} onChange={e => handleInput('companyCity', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">تەلەفون 1</label>
                                <input type="text" value={formData.companyPhone1} onChange={e => handleInput('companyPhone1', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" dir="ltr" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">تەلەفون 2</label>
                                <input type="text" value={formData.companyPhone2} onChange={e => handleInput('companyPhone2', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-mono" dir="ltr" />
                            </div>
                            <div className="col-span-2">
                                <label className="block text-xs font-medium text-gray-500 mb-1">لۆگۆ</label>
                                <input type="file" accept="image/*" onChange={handleLogoUpload} className="text-xs text-gray-500 file:mr-3 file:px-3 file:py-1 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:text-xs cursor-pointer" />
                            </div>
                        </div>
                    </div>

                    {/* Receipt Info */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-700 mb-4 pb-2 border-b border-gray-100 flex items-center gap-2">
                            <span className="w-6 h-6 bg-green-100 text-green-600 rounded-lg flex items-center justify-center text-xs">📋</span>
                            زانیاریا بسووڵایێ
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">ژمارا بسووڵایێ (ئوتوماتیک)</label>
                                <input type="text" value={formData.contractNumber} readOnly
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-600 cursor-not-allowed font-mono" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">بەروار</label>
                                <input type="date" value={formData.receiptDate} onChange={e => handleInput('receiptDate', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" />
                            </div>
                            <div className="col-span-2">
                                <label className="block text-xs font-medium text-gray-500 mb-1">بڕی پارە و دراو 💰</label>
                                <div className="flex gap-2">
                                    <input type="text" value={formData.amount} onChange={e => handleInput('amount', e.target.value)}
                                        placeholder="بڕی پارە"
                                        className="w-full px-3 py-2 border border-blue-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-bold text-blue-700" dir="rtl" />
                                    <input type="text" value={formData.currencyType} onChange={e => handleInput('currencyType', e.target.value)}
                                        placeholder="جۆری دراو"
                                        className="w-24 px-3 py-2 border border-blue-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none font-bold text-center text-blue-700" dir="rtl" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Receipt Fields */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-700 mb-4 pb-2 border-b border-gray-100 flex items-center gap-2">
                            <span className="w-6 h-6 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center text-xs">📝</span>
                            زانیاریا پارەیێ
                        </h3>
                        <div className="space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">من وەرگرت ژبەرێنز</label>
                                <input type="text" value={formData.receivedFrom} onChange={e => handleInput('receivedFrom', e.target.value)}
                                    placeholder="ناڤî کسي کو پارە داوە"
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">هندەك پارە کو بنقیسن دبیتە</label>
                                <input type="text" value={formData.paymentPurpose} onChange={e => handleInput('paymentPurpose', e.target.value)}
                                    placeholder="مەبەست ژ پاردانێ"
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">ژبه‌ر</label>
                                <input type="text" value={formData.reason} onChange={e => handleInput('reason', e.target.value)}
                                    placeholder="سەبەب"
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1">سەرجەمی پارەی</label>
                                    <input type="text" value={formData.totalAmount} onChange={e => handleInput('totalAmount', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1">پاری گەهشتی</label>
                                    <input type="text" value={formData.cashAmount} onChange={e => handleInput('cashAmount', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1">پاری مایی</label>
                                    <input type="text" value={formData.remainingAmount} onChange={e => handleInput('remainingAmount', e.target.value)}
                                        className="w-full px-3 py-2 border border-red-200 rounded-lg text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-400 outline-none text-red-600 font-bold" dir="rtl" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Signatures */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-700 mb-4 pb-2 border-b border-gray-100 flex items-center gap-2">
                            <span className="w-6 h-6 bg-orange-100 text-orange-600 rounded-lg flex items-center justify-center text-xs">✍️</span>
                            ناڤ و ئیمزا
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">یی دایەشی (داینده)</label>
                                <input type="text" value={formData.payerName} onChange={e => handleInput('payerName', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">یی وەرگرتی (گیرنده)</label>
                                <input type="text" value={formData.receiverName} onChange={e => handleInput('receiverName', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 outline-none" dir="rtl" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── RIGHT: A4 Preview (2 receipts per page) ── */}
                <div className="xl:sticky xl:top-6 xl:self-start">
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                            <span className="text-sm font-bold text-gray-700">پێشبینینا بسووڵایێ</span>
                            <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium">نیو A4 — A5</span>
                        </div>

                        {/* Single half-A4 receipt */}
                        <div className="overflow-x-auto bg-gray-200 p-4">
                            <div ref={contractRef} className="mx-auto w-fit shadow-lg bg-white">
                                <ReceiptBlock />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
