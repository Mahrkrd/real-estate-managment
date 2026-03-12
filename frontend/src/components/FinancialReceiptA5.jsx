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
            {/* ── Header ── */}
            <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                borderBottom: '1.5px solid #000',
                paddingBottom: '2mm',
                marginBottom: '3mm'
            }}>
                {/* Right Side: Dinar Box */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{
                        border: '1.5px solid #000',
                        borderRadius: '4px',
                        width: '40mm',
                        marginTop: '1mm',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden'
                    }}>
                        <div style={{
                            fontSize: '13px',
                            fontWeight: 'bold',
                            borderBottom: '1px solid #000',
                            padding: '2px',
                            textAlign: 'center',
                            backgroundColor: '#f8fafc',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            minHeight: '6mm',
                            direction: 'ltr'
                        }}>
                            {contract.currencyType || contract.term2Currency || t('contracts.dinar')}
                        </div>
                        <div style={{
                            fontSize: '18px',
                            fontWeight: 'bold',
                            padding: '4px',
                            color: '#B91C1C',
                            textAlign: 'center',
                            backgroundColor: '#fff',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            minHeight: '10mm',
                            direction: 'ltr'
                        }}>
                            {contract.totalAmount || ''}
                        </div>
                    </div>
                </div>

                {/* Center: Logo, Company Name, Phones */}
                <div style={{ flex: 1.5, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                    <div style={{
                        width: '20mm',
                        height: '20mm',
                        border: contract.companyLogo ? 'none' : '1px solid #ccc',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '2px'
                    }}>
                        {contract.companyLogo ? (
                            <img src={contract.companyLogo} alt="Logo" crossOrigin="anonymous" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        ) : (
                            <Building2 style={{ width: '18mm', height: '18mm', color: '#000' }} />
                        )}
                    </div>
                    <div style={{ fontSize: '19px', fontWeight: '900', color: '#B91C1C', marginBottom: '1px', direction: detectTextDirection(contract.companyName), textAlign: 'center' }}>
                        {contract.companyName || ''}
                    </div>
                    {contract.companySubtitle && (
                        <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#1E3A8A', marginBottom: '2px', direction: detectTextDirection(contract.companySubtitle), textAlign: 'center' }}>
                            {contract.companySubtitle}
                        </div>
                    )}
                    <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#B91C1C', direction: 'ltr', lineHeight: '1.3' }}>
                        {contract.companyPhone1 && <span>{contract.companyPhone1}</span>}
                        {contract.companyPhone2 && <span>{contract.companyPhone1 ? ' / ' : ''}{contract.companyPhone2}</span>}
                    </div>
                </div>

                {/* Left Side: Receipt Title, Date, No */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', textAlign: 'right' }}>
                    <div style={{
                        border: '1.5px solid #000',
                        borderRadius: '6px',
                        position: 'relative',
                        padding: '3px 0',
                        fontSize: '14px',
                        fontWeight: 'bold',
                        marginBottom: '4px',
                        marginTop: '1mm',
                        textAlign: 'center',
                        width: '100%',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        minHeight: '8mm',
                        direction: 'rtl'
                    }}>
                        ( {t('contracts.receiptTitle')} )
                        {contract.isCopy && (
                            <span style={{ fontSize: '10px', position: 'absolute', top: '-15px', left: '0', color: '#666', fontWeight: 'normal' }}>
                                {contract.isCopy === 'office' ? `${t('contracts.officeCopy')} (Office Copy)` : `${t('contracts.customerCopy')} (Customer Copy)`}
                            </span>
                        )}
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', lineHeight: '1.6', width: '100%', textAlign: 'right' }}>
                        <div style={{ borderBottom: '1px dotted #ccc', paddingBottom: '2px' }}>
                            {t('contracts.date')}: <span style={{ color: '#1E3A8A' }}>{formatDate(contract.receiptDate || contract.contractDate)}</span>
                        </div>
                        <div style={{ direction: 'ltr', textAlign: 'right', marginTop: '2px' }}>
                            No. <span style={{ color: '#1E3A8A', fontWeight: 'bold' }}>{contract.contractNumber || contract.id || '_____'}</span>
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
