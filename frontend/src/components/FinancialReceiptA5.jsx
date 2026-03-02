import React from 'react'
import { useLanguageStore } from '../lib/data'

export default function FinancialReceiptA5({ contract, lang }) {
    const { tForLang, language } = useLanguageStore()
    const currentLang = lang || language

    const t = (key, replacements) => tForLang(currentLang, key, replacements)

    const formatDate = (dateStr) => {
        if (!dateStr) return '___  /  ___  /  ___'
        const d = new Date(dateStr)
        return `${d.getDate()}  /  ${d.getMonth() + 1}  /  ${d.getFullYear()}`
    }

    return (
        <div className="finance-a5-content" style={{
            width: 'calc(210mm - 12px)',
            height: '140mm',
            border: '2px solid #000',
            padding: '8mm',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            direction: currentLang === 'en' ? 'ltr' : 'rtl',
            backgroundColor: '#ffffff',
            color: '#000',
            fontFamily: "'Arial', 'Tahoma', sans-serif",
            marginLeft: 'auto',
            marginRight: 'auto'
        }}>
            {/* ── Header ── */}
            <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                borderBottom: '2px solid #000',
                paddingBottom: '3mm',
                marginBottom: '4mm'
            }}>
                {/* Right Side: Dinar Box */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{
                        border: '2px solid #000',
                        borderRadius: '4px',
                        width: '45mm',
                        marginTop: '2mm',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden'
                    }}>
                        <div style={{
                            fontSize: '15px',
                            fontWeight: 'bold',
                            borderBottom: '1px solid #000',
                            padding: '3px',
                            textAlign: 'center',
                            backgroundColor: '#f8fafc',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            minHeight: '8mm'
                        }}>
                            {contract.currencyType || contract.term2Currency || t('contracts.dinar')}
                        </div>
                        <div style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            padding: '5px',
                            color: '#B91C1C',
                            textAlign: 'center',
                            backgroundColor: '#fff',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            minHeight: '12mm'
                        }}>
                            {contract.totalAmount || ''}
                        </div>
                    </div>
                </div>

                {/* Center: Logo, Company Name, Phones */}
                <div style={{ flex: 1.5, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                    <div style={{
                        width: '24mm',
                        height: '24mm',
                        border: contract.companyLogo ? 'none' : '1px solid #ccc',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '4px'
                    }}>
                        {contract.companyLogo ? (
                            <img src={contract.companyLogo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        ) : (
                            <span style={{ fontSize: '10px', color: '#999' }}>Logo</span>
                        )}
                    </div>
                    <div style={{ fontSize: '22px', fontWeight: '900', color: '#B91C1C', marginBottom: '2px' }}>
                        {contract.companyName || ''}
                    </div>
                    {contract.companySubtitle && (
                        <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#1E3A8A', marginBottom: '4px' }}>
                            {contract.companySubtitle}
                        </div>
                    )}
                    <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#B91C1C', direction: 'ltr', lineHeight: '1.4' }}>
                        {contract.companyPhone1 && <span>{contract.companyPhone1}</span>}
                        {contract.companyPhone2 && <span>{contract.companyPhone1 ? ' / ' : ''}{contract.companyPhone2}</span>}
                    </div>
                </div>

                {/* Left Side: Receipt Title, Date, No */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', textAlign: 'right' }}>
                    <div style={{
                        border: '2px solid #000',
                        borderRadius: '8px',
                        position: 'relative',
                        padding: '4px 12px',
                        fontSize: '16px',
                        fontWeight: 'bold',
                        marginBottom: '6px',
                        marginTop: '2mm',
                        textAlign: 'center',
                        width: '100%',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        minHeight: '10mm'
                    }}>
                        ( {t('contracts.receiptTitle')} )
                        {contract.isCopy && (
                            <span style={{ fontSize: '10px', position: 'absolute', top: '-15px', left: '0', color: '#666', fontWeight: 'normal' }}>
                                {contract.isCopy === 'office' ? `${t('contracts.officeCopy')} (Office Copy)` : `${t('contracts.customerCopy')} (Customer Copy)`}
                            </span>
                        )}
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold', lineHeight: '1.8', width: '100%', textAlign: 'right' }}>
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
            <div style={{ flex: 1, fontSize: '15px', fontWeight: 'bold', lineHeight: '2.4', padding: '0 2mm' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px' }}>
                    <span style={{ whiteSpace: 'nowrap', marginLeft: '6px' }}>{t('contracts.receivedFrom')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: 'right', paddingRight: '10px' }}>
                        {contract.receivedFrom || contract.buyerName || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px' }}>
                    <span style={{ whiteSpace: 'nowrap', marginLeft: '6px' }}>{t('contracts.paymentPurpose')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: 'right', paddingRight: '10px' }}>
                        {contract.paymentPurpose || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px' }}>
                    <span style={{ whiteSpace: 'nowrap', marginLeft: '6px' }}>{t('contracts.reason')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: 'right', paddingRight: '10px' }}>
                        {contract.reason || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px' }}>
                    <span style={{ whiteSpace: 'nowrap', marginLeft: '6px' }}>{t('contracts.totalAmount')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: 'center' }}>
                        {contract.totalAmount || ''}
                    </div>
                    <span style={{ whiteSpace: 'nowrap', margin: '0 6px' }}>{t('contracts.cashAmount')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: 'center' }}>
                        {contract.cashAmount || ''}
                    </div>
                    <span style={{ whiteSpace: 'nowrap', margin: '0 6px' }}>{t('contracts.remainingAmount')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#B91C1C', paddingBottom: '2px', textAlign: 'center' }}>
                        {contract.remainingAmount || ''}
                    </div>
                </div>
            </div>

            {/* ── Signatures ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', padding: '0 10mm', marginBottom: '2mm', direction: 'rtl' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '65mm', textAlign: 'center' }}>
                    <div style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '8mm', width: '100%' }}>{t('contracts.receiverName')}</div>
                    <div style={{ width: '60mm', borderBottom: '2px dotted #000', marginBottom: '4mm' }}></div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#1E3A8A', width: '100%' }}>
                        {contract.receiverName || contract.sellerSignatureName || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '65mm', textAlign: 'center' }}>
                    <div style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '8mm', width: '100%' }}>{t('contracts.payerName')}</div>
                    <div style={{ width: '60mm', borderBottom: '2px dotted #000', marginBottom: '4mm' }}></div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#1E3A8A', width: '100%' }}>
                        {contract.payerName || contract.buyerSignatureName || ''}
                    </div>
                </div>
            </div>
        </div>
    )
}
