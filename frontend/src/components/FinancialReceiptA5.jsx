import React from 'react'
import { Building2 } from 'lucide-react'
import { useLanguageStore } from '../lib/data'

export default function FinancialReceiptA5({ contract, lang }) {
    const { tForLang, language } = useLanguageStore()
    const currentLang = lang || language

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
            {/* ── Header: Premium 3-Column Letterhead (A5) ── */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '2.5px solid #000',
                paddingBottom: '8px',
                marginBottom: '8px',
                width: '100%',
                gap: '12px'
            }} dir="rtl">
                {/* Right Side - Office Branding */}
                <div style={{ flex: 1, textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '0px' }}>
                    <div style={{ paddingTop: '6px' }}></div>
                    <div style={{ fontSize: '18px', fontWeight: '900', color: '#1E3A8A', lineHeight: '1.1', paddingTop: '1px' }}>
                        مكتب {contract.companyName || 'ابو یوسف'}
                    </div>
                    <div style={{ fontSize: '9px', fontWeight: 'black', color: '#1e293b' }}>
                        بو کرین و فروتنا ئەرد و خانیا و شقە
                    </div>
                    <div style={{ fontSize: '9px', fontWeight: 'bold', color: '#334155', marginTop: '1px' }}>
                        ڕێڤەبەریا : <span style={{ color: '#1E3A8A' }}>{contract.companyManager || 'ناڤێ رێڤەبەری'}</span>
                    </div>
                </div>

                {/* Center - Logo Placeholder */}
                <div style={{ flex: '0 0 auto', padding: '0 8px' }}>
                    <div style={{
                        width: '24mm',
                        height: '24mm',
                        border: '1.5px solid #cbd5e1',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#ffffff',
                        borderRadius: '6px',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                        overflow: 'hidden'
                    }}>
                        {contract.companyLogo ? (
                            <img src={contract.companyLogo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} crossOrigin="anonymous" />
                        ) : (
                            <Building2 size={24} style={{ color: '#cbd5e1' }} />
                        )}
                    </div>
                </div>

                {/* Left Side - Contact Info & Receipt No */}
                <div style={{ flex: 1, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '1px' }}>
                    <div style={{ fontSize: '11px', fontWeight: '900', fontFamily: 'monospace', color: '#0f172a', letterSpacing: '0.5px' }} dir="ltr">
                        {contract.companyPhone1 || '0750 000 0000'}
                    </div>
                    <div style={{ fontSize: '11px', fontWeight: '900', fontFamily: 'monospace', color: '#0f172a', letterSpacing: '0.5px' }} dir="ltr">
                        {contract.companyPhone2 || '0751 000 0000'}
                    </div>
                    <div style={{ fontSize: '9px', fontWeight: 'bold', color: '#475569', marginTop: '2px' }}>
                        دەهوك - ناڤ و نیشان
                    </div>
                    <div style={{ fontSize: '11px', fontWeight: '900', color: '#1E3A8A', textTransform: 'uppercase', marginTop: '1px' }}>
                        ژ. {contract.contractNumber || contract.id || '---'}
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
