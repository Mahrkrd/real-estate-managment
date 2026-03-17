import React, { useState } from 'react'
import { Building2 } from 'lucide-react'
import { useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'

export default function FinancialReceiptA5({ contract: rawContract, lang }) {
    const { tForLang, language } = useLanguageStore()
    const { user } = useAuthStore()
    const currentLang = lang || language
    const [logoError, setLogoError] = useState(false)

    // Brand the contract data with user's office info as fallback
    const contract = (rawContract && user) ? {
        ...rawContract,
        companyName: rawContract.companyName || user.office_name,
        companyLogo: rawContract.companyLogo || rawContract.office_logo || user.office_logo,
        companyPhone1: rawContract.companyPhone1 || user.phone_1,
        companyPhone2: rawContract.companyPhone2 || user.phone_2,
        companyManager: rawContract.companyManager || user.manager_name,
        companyAddress: rawContract.companyAddress || user.address,
        companySubtitle: rawContract.companySubtitle || user.subtitle,
    } : rawContract;

    const t = (key, replacements) => tForLang(currentLang, key, replacements)

    // Detect text direction based on content
    const detectTextDirection = (text) => {
        if (!text || typeof text !== 'string') return 'ltr'
        // RTL Unicode ranges: Arabic, Hebrew, Kurdish, Persian, etc.
        const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
        const hasRTL = rtlRegex.test(text)
        return hasRTL ? 'rtl' : 'ltr'
    }

    // Get text alignment based on direction
    const getTextAlign = (text) => {
        const dir = detectTextDirection(text)
        return dir === 'rtl' ? 'right' : 'left'
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return '___  /  ___  /  ___'
        const d = new Date(dateStr)
        if (isNaN(d.getTime())) return '___  /  ___  /  ___'
        return `${d.getDate()}  /  ${d.getMonth() + 1}  /  ${d.getFullYear()}`
    }

    return (
        <div className="finance-a5-content" style={{
            width: '210mm',
            maxWidth: '210mm',
            height: '135mm',
            border: '1.5px solid #000',
            padding: '4mm 12mm',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            direction: currentLang === 'en' ? 'ltr' : 'rtl',
            backgroundColor: '#ffffff',
            color: '#000',
            fontFamily: "'Arial', 'Tahoma', sans-serif",
            margin: '8px auto'
        }}>
            {/* ── Header - Premium 3-Column Letterhead Design (matching land contract) ── */}
            <div className="bg-white text-black border-b-2 border-black" dir={currentLang === 'en' ? 'ltr' : 'rtl'}>
                <div className="py-3 px-2">
                    <div className="flex items-center justify-between gap-4">
                        {/* Right Side - Office Info (RTL) */}
                        <div className="flex-1 text-right space-y-0.5">
                            <div className="pt-2"></div>
                            <div className="text-[20pt] font-black text-blue-900 leading-none py-1">
                                مكتب {contract.companyName || 'ابو یوسف'}
                            </div>
                            <div className="text-[10pt] font-bold text-gray-700 leading-tight">
                                {contract.companySubtitle || 'بو کرین و فروتنا ئەرد و خانیا و شقە'}
                            </div>
                            <div className="text-[10pt] font-bold text-gray-800 pt-0.5">
                                رێڤەبەریا : <span className="text-blue-900 font-bold">{contract.companyManager || 'ناڤێ رێڤەبەری'}</span>
                            </div>
                        </div>

                        {/* Center - Logo Section */}
                        <div className="flex-shrink-0 px-4">
                            <div className="w-[28mm] h-[28mm] border-2 border-gray-300 flex flex-col items-center justify-center bg-white rounded-lg shadow-sm overflow-hidden">
                                {contract.companyLogo && !logoError ? (
                                    <img src={contract.companyLogo} alt="" className="w-full h-full object-contain" crossOrigin="anonymous" onError={() => setLogoError(true)} />
                                ) : (
                                    <Building2 className="w-12 h-12 text-gray-300" />
                                )}
                            </div>
                        </div>

                        {/* Left Side - Contact Info & Contract No (RTL) */}
                        <div className="flex-1 text-left space-y-1 ps-4">
                            <div className="text-[11.5pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                                {contract.companyPhone1 || '0750 000 0000'}
                            </div>
                            <div className="text-[11.5pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                                {contract.companyPhone2 || '0751 000 0000'}
                            </div>
                            <div className="text-[9.5pt] font-bold text-gray-700 pt-1">
                                {contract.companyAddress || 'دەهوك - ناڤ و نیشان'}
                            </div>
                            <div className="text-[11.5pt] font-black text-blue-900/80 uppercase">
                                ژ. {contract.contractNumber || contract.id || '---'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Sub-Header: Date, Title, Dinar Box ── */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '4px 2px',
                marginBottom: '10px',
                borderBottom: '1px solid #e2e8f0'
            }} dir="rtl">
                {/* Date Side */}
                <div style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', textAlign: 'right' }}>
                    بەروار : <span style={{ color: '#1E3A8A', fontWeight: '900' }}>{formatDate(contract.receiptDate || contract.contractDate)}</span>
                </div>

                {/* Centered Title */}
                <div style={{ 
                    flex: 1, 
                    textAlign: 'center', 
                    fontSize: '18px', 
                    fontWeight: '900', 
                    color: '#000',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center'
                }}>
                    ( {t('contracts.receiptTitle')} )
                    {contract.isCopy && (
                        <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 'bold', marginTop: '2px' }}>
                            {contract.isCopy === 'office' ? `${t('contracts.officeCopy')} / Office Copy` : `${t('contracts.customerCopy')} / Customer Copy`}
                        </span>
                    )}
                </div>

                {/* Dinar/Amount Box Side */}
                <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-start' }}>
                    <div style={{
                        border: '2px solid #000',
                        borderRadius: '4px',
                        width: '42mm',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden'
                    }}>
                        <div style={{
                            fontSize: '11px',
                            fontWeight: 'black',
                            borderBottom: '1.5px solid #000',
                            padding: '1px',
                            textAlign: 'center',
                            backgroundColor: '#f1f5f9',
                            minHeight: '5mm',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            {contract.currencyType || contract.term2Currency || t('contracts.dinar')}
                        </div>
                        <div style={{
                            fontSize: '18px',
                            fontWeight: '900',
                            padding: '4px',
                            color: '#1E3A8A',
                            textAlign: 'center',
                            backgroundColor: '#fff',
                            minHeight: '8mm'
                        }}>
                            {contract.totalAmount || '0.00'}
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Body Area ── */}
            <div style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', lineHeight: '2.0', padding: '0 8mm', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px', justifyContent: 'center' }}>
                    <span style={{ whiteSpace: 'nowrap', marginInlineEnd: '6px' }}>{t('contracts.receivedFrom')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: getTextAlign(contract.receivedFrom || contract.buyerName), paddingInlineEnd: '10px', direction: detectTextDirection(contract.receivedFrom || contract.buyerName) }}>
                        {contract.receivedFrom || contract.buyerName || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px', justifyContent: 'center' }}>
                    <span style={{ whiteSpace: 'nowrap', marginInlineEnd: '6px' }}>{t('contracts.paymentPurpose')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: getTextAlign(contract.paymentPurpose), paddingInlineEnd: '10px', direction: detectTextDirection(contract.paymentPurpose) }}>
                        {contract.paymentPurpose || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px', justifyContent: 'center' }}>
                    <span style={{ whiteSpace: 'nowrap', marginInlineEnd: '6px' }}>{t('contracts.reason')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: getTextAlign(contract.reason), paddingInlineEnd: '10px', direction: detectTextDirection(contract.reason) }}>
                        {contract.reason || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px' }}>
                    <span style={{ whiteSpace: 'nowrap', marginInlineEnd: '6px' }}>{t('contracts.totalAmount')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: 'center', minWidth: '20px' }}>
                        {contract.totalAmount || ''}
                    </div>
                    <span style={{ whiteSpace: 'nowrap', marginInlineStart: '12px', marginInlineEnd: '6px' }}>{t('contracts.cashAmount')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: 'center', minWidth: '20px' }}>
                        {contract.cashAmount || ''}
                    </div>
                    <span style={{ whiteSpace: 'nowrap', marginInlineStart: '12px', marginInlineEnd: '6px' }}>{t('contracts.remainingAmount')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#B91C1C', paddingBottom: '2px', textAlign: 'center', minWidth: '20px' }}>
                        {contract.remainingAmount || ''}
                    </div>
                </div>
            </div>

            {/* ── Signatures ── */}
            <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 'auto', padding: '0 8mm', marginBottom: '1mm', direction: 'rtl' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '6mm', width: '100%' }}>{t('contracts.receiverName')}</div>
                    <div style={{ width: '55mm', borderBottom: '1.5px dotted #000', marginBottom: '3mm' }}></div>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#1E3A8A', width: '100%', direction: detectTextDirection(contract.receiverName || contract.sellerSignatureName), textAlign: 'center' }}>
                        {contract.receiverName || contract.sellerSignatureName || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '6mm', width: '100%' }}>{t('contracts.payerName')}</div>
                    <div style={{ width: '55mm', borderBottom: '1.5px dotted #000', marginBottom: '3mm' }}></div>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#1E3A8A', width: '100%', direction: detectTextDirection(contract.payerName || contract.buyerSignatureName), textAlign: 'center' }}>
                        {contract.payerName || contract.buyerSignatureName || ''}
                    </div>
                </div>
            </div>
        </div>
    )
}
