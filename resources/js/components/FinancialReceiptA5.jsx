import React, { useState } from 'react'
import { Building2 } from 'lucide-react'
import { useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import ContractLogo from './ContractLogo'

export default function FinancialReceiptA5({ contract: rawContract, lang }) {
    const { tForLang, language } = useLanguageStore()
    const { user } = useAuthStore()
    const currentLang = lang || language
    const [logoError, setLogoError] = useState(false)

    const contract = rawContract || {}

    // Super admin must see the original admin's branding, not their own
    const isSuperAdmin = user?.role === 'super_admin'
    const branded = isSuperAdmin ? (rawContract ? {
        ...rawContract,
        companyName: rawContract.companyName || rawContract.adminOfficeName || '',
        companySubtitle: rawContract.companySubtitle || tForLang(currentLang, 'saleContract.subtitle') || tForLang(currentLang, 'contracts.subtitle') || '',
        companyPhone1: rawContract.companyPhone1 || rawContract.adminPhone1 || '',
        companyPhone2: rawContract.companyPhone2 || rawContract.adminPhone2 || '',
        companyAddress: rawContract.companyAddress || rawContract.adminAddress || '',
        companyManager: rawContract.companyManager || rawContract.adminManagerName || '',
        companyLogo: rawContract.companyLogo || rawContract.office_logo || rawContract.adminOfficeLogo || '',
    } : {}) : !rawContract || !user ? (rawContract || {}) : {
        ...rawContract,
        companyName: user.office_name || rawContract.companyName || '',
        companySubtitle: tForLang(currentLang, 'saleContract.subtitle') || tForLang(currentLang, 'contracts.subtitle') || rawContract.companySubtitle || '',
        companyPhone1: user.phone_1 || rawContract.companyPhone1 || '',
        companyPhone2: user.phone_2 || rawContract.companyPhone2 || '',
        companyAddress: user.address || rawContract.companyAddress || '',
        companyManager: user.manager_name || rawContract.companyManager || '',
        companyLogo: user.office_logo || rawContract.companyLogo || rawContract.office_logo || '',
    }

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
            {/* Header - Premium 3-Column Letterhead Design */}
            <div className="bg-white text-black border-b-2 border-black" dir="rtl">
                <div className="py-3 px-2">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 text-right space-y-0.5">
                            <div className="pt-2.5"></div>
                            <div className="text-[17pt] font-black text-blue-900 leading-none py-1">
                                {tForLang(currentLang, 'contracts.template.officePrefix')} {branded.companyName || tForLang(currentLang, 'contracts.template.defaultCompanyName')}
                            </div>
                            <div className="text-[12pt] font-bold text-gray-700 leading-tight">
                                {branded.companySubtitle || tForLang(currentLang, 'contracts.template.subtitle')}
                            </div>
                            <div className="text-[10pt] font-bold text-gray-800 pt-0.5">
                                {tForLang(currentLang, 'contracts.template.manager')} <span className="text-blue-900 font-bold">{branded.companyManager || tForLang(currentLang, 'contracts.template.defaultManagerName')}</span>
                            </div>
                        </div>
                        <div className="flex-shrink-0 px-4">
                            <ContractLogo logoUrl={branded.companyLogo} className="w-[28mm] h-[28mm] border-0 border-gray-300 flex flex-col items-center justify-center bg-white rounded-lg shadow-sm overflow-hidden" />
                        </div>
                        <div className="flex-1 text-left space-y-1 ps-4">
                            <div className="text-[12pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                                {branded.companyPhone1 || '0750 000 0000'}
                            </div>
                            <div className="text-[12pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                                {branded.companyPhone2 || '0751 000 0000'}
                            </div>
                            <div className="text-[11pt] font-bold text-gray-700 pt-1">
                                {branded.companyAddress || tForLang(currentLang, 'contracts.template.defaultAddress')}
                            </div>
                            <div className="text-[12pt] font-black text-blue-900/80 uppercase">
                                {tForLang(currentLang, 'contracts.template.numberPrefix')} {contract.contractNumber || contract.id || '---'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Sub-Header: Date, Title, Amount */}
            <div className="py-2 border-b border-gray-200 mb-4" dir={currentLang === 'en' ? 'ltr' : 'rtl'}>
                <div className="flex justify-between items-center px-2">
                    <div className="flex items-center gap-1 text-[12pt] font-bold">
                        <span>{tForLang(currentLang, 'contracts.template.date')}</span>
                        <span className="text-blue-900 font-black">
                            {formatDate(contract.receiptDate || contract.contractDate)}
                        </span>
                    </div>
                    <div className="text-[18pt] font-black text-black">( {t('contracts.receiptTitle')} )</div>
                    <div className="flex items-center gap-2 text-[11pt] font-bold">
                        <span className="text-gray-700">{t('contracts.totalAmount')}:</span>
                        <span className="text-blue-900 font-black">{contract.totalAmount || '0.00'}</span>
                        <span className="text-[11pt] text-gray-600">{contract.currencyType || contract.term2Currency || t('contracts.dinar')}</span>
                    </div>
                </div>
            </div>

            {/* ── Body Area ── */}
            <div style={{ flex: 1, fontSize: '13pt', fontWeight: 'bold', lineHeight: '2.0', padding: '0 8mm', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px', justifyContent: 'center' }}>
                    <span style={{ whiteSpace: 'nowrap', marginInlineEnd: '6px' }}>{t('contracts.receivedFrom')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#2a447c', paddingBottom: '2px', textAlign: getTextAlign(contract.receivedFrom || contract.buyerName), paddingInlineEnd: '1px', direction: detectTextDirection(contract.receivedFrom || contract.buyerName) }}>
                        {contract.receivedFrom || contract.buyerName || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px', justifyContent: 'center' }}>
                    <span style={{ whiteSpace: 'nowrap', marginInlineEnd: '6px' }}>{t('contracts.paymentPurpose')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#2a447c', paddingBottom: '2px', textAlign: getTextAlign(contract.paymentPurpose), paddingInlineEnd: '10px', direction: detectTextDirection(contract.paymentPurpose) }}>
                        {contract.paymentPurpose || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px', justifyContent: 'center' }}>
                    <span style={{ whiteSpace: 'nowrap', marginInlineEnd: '6px' }}>{t('contracts.reason')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#2a447c', paddingBottom: '2px', textAlign: getTextAlign(contract.reason), paddingInlineEnd: '10px', direction: detectTextDirection(contract.reason) }}>
                        {contract.reason || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px' }}>
                    <span style={{ whiteSpace: 'nowrap', marginInlineEnd: '6px' }}>{t('contracts.totalAmount')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#2a447c', paddingBottom: '2px', textAlign: 'center', minWidth: '20px' }}>
                        {contract.totalAmount || ''}
                    </div>
                    <span style={{ whiteSpace: 'nowrap', marginInlineStart: '12px', marginInlineEnd: '6px' }}>{t('contracts.cashAmount')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#2a447c', paddingBottom: '2px', textAlign: 'center', minWidth: '20px' }}>
                        {contract.cashAmount || ''}
                    </div>
                    <span style={{ whiteSpace: 'nowrap', marginInlineStart: '12px', marginInlineEnd: '6px' }}>{t('contracts.remainingAmount')} :</span>
                    <div style={{ flex: 1, borderBottom: '2px dotted #000', color: '#2a447c', paddingBottom: '2px', textAlign: 'center', minWidth: '20px' }}>
                        {contract.remainingAmount || ''}
                    </div>
                </div>
            </div>

            {/* ── Signatures ── */}
            <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 'auto', padding: '0 8mm', marginBottom: '1mm', direction: 'rtl' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '15pt', fontWeight: 'bold', marginBottom: '3mm', width: '100%' }}>{t('contracts.receiverName')}</div>
                    <div style={{ fontSize: '15pt', fontWeight: 'bold', color: '#2a447c', width: '100%', direction: detectTextDirection(contract.receiverName || contract.sellerSignatureName), textAlign: 'center' }}>
                        {contract.receiverName || contract.sellerSignatureName || ''}
                    </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '15pt', fontWeight: 'bold', marginBottom: '3mm', width: '100%' }}>{t('contracts.payerName')}</div>
                    <div style={{ fontSize: '15pt', fontWeight: 'bold', color: '#2a447c', width: '100%', direction: detectTextDirection(contract.payerName || contract.buyerSignatureName), textAlign: 'center' }}>
                        {contract.payerName || contract.buyerSignatureName || ''}
                    </div>
                </div>
            </div>
        </div>
    )
}
