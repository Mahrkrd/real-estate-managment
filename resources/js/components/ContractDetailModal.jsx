import { useState } from 'react'
import { useLanguageStore } from '../lib/data'
import { useAuthStore } from '../lib/auth'
import { useContractViewer } from '../hooks/useContractViewer'
import SaleContractPaper from './SaleContractPaper'
import RentContractPaper from './RentContractPaper'
import FinancialReceiptA5 from './FinancialReceiptA5'
import {
    X, FileText, User, Building2, DollarSign, Calendar,
    Phone, Globe, Eye, Hash, MapPin, Clock, TrendingUp,
    Banknote, Home
} from 'lucide-react'

/**
 * Professional contract detail modal.
 * Props: { contract, onClose }
 * Fully self-contained — imports its own hooks.
 */
export default function ContractDetailModal({ contract: c, onClose }) {
    const { t, language, tForLang } = useLanguageStore()
    const { user, canUseContractLanguage } = useAuthStore()
    const { openViewer } = useContractViewer()
    const [contractLang, setContractLang] = useState(
        () => user?.default_contract_language || language || 'badini'
    )

    if (!c) return null

    // ── Contract type classification ──────────────────────────────────────
    const isRent    = c.type === 'rent'
    const isReceipt = c.type === 'financial_receipt'
    const hasFinance = !!(c.financeContract)

    // ── Formatting helpers ────────────────────────────────────────────────
    const fmtNum = (n) => (n != null && n !== '') ? new Intl.NumberFormat('en-US').format(n) : null
    const fmtDate = (d) => {
        if (!d) return null
        try {
            return new Date(d).toLocaleDateString('en-GB', {
                day: '2-digit', month: 'short', year: 'numeric',
            })
        } catch {
            return String(d)
        }
    }

    // ── Parties ───────────────────────────────────────────────────────────
    const partyALabel = isRent ? 'Landlord' : (t('contracts.seller') || 'Seller')
    const partyAName  = c.landlordName  || c.sellerName  || '—'
    const partyAPhone = c.landlordPhone || c.sellerPhone || null
    const partyBLabel = isRent ? 'Tenant'   : (t('contracts.buyer')  || 'Buyer')
    const partyBName  = c.tenantName    || c.buyerName   || '—'
    const partyBPhone = c.tenantPhone   || c.buyerPhone  || null

    // ── Type badge ────────────────────────────────────────────────────────
    const badge = c.isHidden
        ? { label: t('contracts.badgeHidden') || 'Hidden',       cls: 'bg-gray-200 text-gray-600' }
        : isReceipt
            ? { label: t('contracts.badgeReceipt') || 'Receipt',  cls: 'bg-purple-100 text-purple-700' }
            : isRent
                ? { label: t('contracts.badgeRent') || 'Rent', cls: 'bg-blue-100 text-blue-700' }
                : hasFinance
                    ? { label: t('contracts.badgeSaleReceipt') || 'Sale + Receipt', cls: 'bg-emerald-100 text-emerald-700' }
                    : { label: t('contracts.badgeSale') || 'Sale',           cls: 'bg-amber-100 text-amber-700' }

    // ── Property location items ───────────────────────────────────────────
    const locationRows = [
        c.propertyType && { label: t('property.type') || 'Type', value: c.propertyType },
        c.houseNumber  && { label: t('contracts.houseNo') || 'House #', value: c.houseNumber },
        c.chainNumber  && { label: t('contracts.chainNo') || 'Chain #', value: c.chainNumber },
        c.parcelNumber && { label: t('contracts.parcelNo') || 'Parcel #', value: c.parcelNumber },
        (c.sectorName || c.sectorNumber) && {
            label: t('contracts.sectorName') || 'Sector',
            value: [c.sectorName, c.sectorNumber].filter(Boolean).join(' / '),
        },
        c.district    && { label: t('contracts.district') || 'District', value: c.district },
        c.projectName && { label: t('contracts.projectName') || 'Project',  value: c.projectName },
    ].filter(Boolean)

    // ── Full-viewer builder ───────────────────────────────────────────────
    const getBrandedData = (data) => {
        if (!data || !user) return data
        // Super admin must NOT override with their own office data
        if (user.role === 'super_admin') {
            return {
                ...data,
                companyName:     data.companyName     || data.adminOfficeName || '',
                companyLogo:     data.companyLogo     || data.office_logo || data.adminOfficeLogo || '',
                companyPhone1:   data.companyPhone1   || data.adminPhone1 || '',
                companyPhone2:   data.companyPhone2   || data.adminPhone2 || '',
                companyManager:  data.companyManager  || data.adminManagerName || '',
                companyAddress:  data.companyAddress  || data.adminAddress || '',
                companySubtitle: data.companySubtitle ||
                    tForLang(contractLang, 'rentContract.subtitle') ||
                    tForLang(contractLang, 'contracts.subtitle'),
            }
        }
        return {
            ...data,
            companyName:     data.companyName     || user.office_name,
            companyLogo:     data.companyLogo     || data.office_logo || user.office_logo,
            companyPhone1:   data.companyPhone1   || user.phone_1,
            companyPhone2:   data.companyPhone2   || user.phone_2,
            companyManager:  data.companyManager  || user.manager_name,
            companyAddress:  data.companyAddress  || user.address,
            companySubtitle: data.companySubtitle ||
                tForLang(contractLang, 'rentContract.subtitle') ||
                tForLang(contractLang, 'contracts.subtitle'),
        }
    }

    const buildContractPages = (con, lang) => {
        if (!con) return []
        const branded = getBrandedData(con)
        const pages = []

        if (con.contractPdf) {
            pages.push({
                content: (
                    <iframe
                        src={con.contractPdf}
                        title="Contract PDF"
                        style={{ width: '210mm', height: '297mm', border: 'none' }}
                    />
                ),
            })
            return pages
        }

        if (con.type !== 'financial_receipt') {
            pages.push({
                content: con.type === 'rent'
                    ? <RentContractPaper contract={branded} lang={lang} />
                    : <SaleContractPaper contract={branded} lang={lang} />,
            })
        }

        if (con.financeContract || con.type === 'financial_receipt') {
            const finSrc = con.type === 'financial_receipt'
                ? (con.financeContract?.receipt_data || con.financeContract || con)
                : (con.financeContract?.receipt_data || con.financeContract || {})
            const finData = { ...getBrandedData(finSrc) }
            pages.push({
                content: (
                    <div className="flex flex-col items-center" style={{ width: '210mm' }}>
                        <div style={{ width: '210mm', height: '148.5mm', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                            <FinancialReceiptA5 contract={{ ...finData, isCopy: 'customer' }} lang={lang} />
                        </div>
                        <div style={{ width: '100%', borderBottom: '2px dashed #d1d5db', position: 'relative', margin: '0' }}>
                            <div style={{
                                position: 'absolute', left: '50%',
                                transform: 'translateX(-50%) translateY(-50%)',
                                background: 'white', padding: '4px 16px',
                                border: '1px solid #e5e7eb', borderRadius: '999px',
                                fontSize: '10px', fontWeight: '900', color: '#9ca3af',
                                textTransform: 'uppercase', letterSpacing: '0.1em',
                                display: 'flex', alignItems: 'center', gap: '8px', zIndex: 10,
                            }}>
                                ✂️ {tForLang(lang, 'contracts.cutHere')}
                            </div>
                        </div>
                        <div style={{ width: '210mm', height: '148.5mm', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                            <FinancialReceiptA5 contract={{ ...finData, isCopy: 'office' }} lang={lang} />
                        </div>
                    </div>
                ),
            })
        }

        return pages
    }

    const handleOpenViewer = () => {
        openViewer(buildContractPages(c, contractLang))
        onClose()
    }

    // ── Render ────────────────────────────────────────────────────────────
    return (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center z-[100001] p-4 animate-in fade-in duration-200">
            <div
                className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col animate-in zoom-in-95 duration-200"
                style={{ maxHeight: 'min(94vh, 880px)' }}
            >
                {/* ══ HEADER ═══════════════════════════════════════════════════ */}
                <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-5 py-3.5 rounded-t-2xl flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center shrink-0 border border-white/10">
                            <FileText className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-white font-bold text-sm leading-tight">
                                    {t('contracts.details') || 'Contract Details'}
                                </span>
                                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full shrink-0 ${badge.cls}`}>
                                    {badge.label}
                                </span>
                            </div>
                            <div className="flex items-center gap-2.5 mt-0.5 flex-wrap">
                                <span className="text-slate-300 text-xs font-mono tracking-tight">
                                    #{c.contractNumber || c.id}
                                </span>
                                {c.contractDate && (
                                    <span className="text-slate-400 text-xs hidden sm:inline">
                                        {fmtDate(c.contractDate)}
                                    </span>
                                )}
                                {c.createdByName && (
                                    <span className="text-slate-500 text-xs hidden md:inline truncate">
                                        · {c.createdByName}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors shrink-0 ml-3"
                        aria-label="Close"
                    >
                        <X className="w-5 h-5 text-white" />
                    </button>
                </div>

                {/* ══ BODY ═════════════════════════════════════════════════════ */}
                <div className="flex-1 overflow-y-auto min-h-0 p-4 space-y-3">

                    {/* ─ Row 1: Seller | Property | Buyer ─────────────────── */}
                    <div className="grid grid-cols-3 gap-3">

                        {/* Seller / Landlord */}
                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                            <div className="flex items-center gap-1.5 mb-2">
                                <div className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center shrink-0">
                                    <User className="w-3.5 h-3.5 text-white" />
                                </div>
                                <span className="text-[10px] font-black text-blue-700 uppercase tracking-widest">
                                    {partyALabel}
                                </span>
                            </div>
                            <p
                                className="font-bold text-gray-900 text-sm leading-snug truncate"
                                title={partyAName}
                            >
                                {partyAName}
                            </p>
                            {partyAPhone && (
                                <div className="flex items-center gap-1 mt-1.5">
                                    <Phone className="w-3 h-3 text-blue-400 shrink-0" />
                                    <span className="text-xs font-mono text-gray-600 truncate">{partyAPhone}</span>
                                </div>
                            )}
                        </div>

                        {/* Property */}
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                            <div className="flex items-center gap-1.5 mb-2">
                                <div className="w-6 h-6 bg-slate-600 rounded-lg flex items-center justify-center shrink-0">
                                    <Home className="w-3.5 h-3.5 text-white" />
                                </div>
                                <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                                    {t('contracts.propertyInfo') || 'Property'}
                                </span>
                            </div>
                            {c.propertyTitle && (
                                <p
                                    className="font-semibold text-gray-900 text-xs leading-snug line-clamp-1 mb-1.5"
                                    title={c.propertyTitle}
                                >
                                    {c.propertyTitle}
                                </p>
                            )}
                            <div className="space-y-0.5">
                                {locationRows.slice(0, 6).map((row, i) => (
                                    <div key={i} className="flex items-center justify-between gap-1">
                                        <span className="text-[10px] text-slate-400 shrink-0">{row.label}</span>
                                        <span className="text-[10px] font-semibold text-slate-700 font-mono truncate text-right">
                                            {row.value}
                                        </span>
                                    </div>
                                ))}
                                {!c.propertyTitle && locationRows.length === 0 && (
                                    <p className="text-xs text-slate-400">—</p>
                                )}
                            </div>
                        </div>

                        {/* Buyer / Tenant */}
                        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                            <div className="flex items-center gap-1.5 mb-2">
                                <div className="w-6 h-6 bg-emerald-600 rounded-lg flex items-center justify-center shrink-0">
                                    <User className="w-3.5 h-3.5 text-white" />
                                </div>
                                <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">
                                    {partyBLabel}
                                </span>
                            </div>
                            <p
                                className="font-bold text-gray-900 text-sm leading-snug truncate"
                                title={partyBName}
                            >
                                {partyBName}
                            </p>
                            {partyBPhone && (
                                <div className="flex items-center gap-1 mt-1.5">
                                    <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                                    <span className="text-xs font-mono text-gray-600 truncate">{partyBPhone}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ─ Row 2: Financial | Notes + Meta ───────────────────── */}
                    <div className="grid grid-cols-5 gap-3">

                        {/* Financial Details (3/5) */}
                        <div className="col-span-3 bg-amber-50 border border-amber-100 rounded-xl p-3">
                            <div className="flex items-center gap-1.5 mb-2.5">
                                <div className="w-6 h-6 bg-amber-500 rounded-lg flex items-center justify-center shrink-0">
                                    <DollarSign className="w-3.5 h-3.5 text-white" />
                                </div>
                                <span className="text-[10px] font-black text-amber-700 uppercase tracking-widest">
                                    {t('contracts.financialDetails') || 'Financial'}
                                </span>
                            </div>

                            {isRent ? (
                                /* ── Rent breakdown ── */
                                <div className="grid grid-cols-3 gap-x-4 gap-y-2">
                                    {fmtNum(c.monthlyRent) && (
                                        <div className="col-span-2">
                                            <span className="text-[10px] text-amber-600 block mb-0.5">{tForLang(contractLang, 'rentContract.monthlyRent') || 'Monthly Rent'}</span>
                                            <span className="text-base font-black text-gray-900">
                                                {fmtNum(c.monthlyRent)}
                                            </span>
                                        </div>
                                    )}
                                    {fmtNum(c.depositAmount) && (
                                        <div>
                                            <span className="text-[10px] text-amber-600 block mb-0.5">{tForLang(contractLang, 'rentContract.deposit') || 'Deposit'}</span>
                                            <span className="text-sm font-bold text-gray-900">
                                                {fmtNum(c.depositAmount)}
                                            </span>
                                        </div>
                                    )}
                                    {c.rentDurationMonths && (
                                        <div>
                                            <span className="text-[10px] text-amber-600 block mb-0.5">{tForLang(contractLang, 'rentContract.duration') || 'Duration'}</span>
                                            <span className="text-sm font-semibold text-gray-900">
                                                {c.rentDurationMonths} {tForLang(contractLang, 'rentContract.months') || 'mo'}
                                            </span>
                                        </div>
                                    )}
                                    {c.rentStartDate && (
                                        <div>
                                            <span className="text-[10px] text-amber-600 block mb-0.5">{tForLang(contractLang, 'rentContract.startDate') || 'Start'}</span>
                                            <span className="text-xs font-semibold text-gray-900">
                                                {fmtDate(c.rentStartDate)}
                                            </span>
                                        </div>
                                    )}
                                    {c.rentEndDate && (
                                        <div>
                                            <span className="text-[10px] text-amber-600 block mb-0.5">{tForLang(contractLang, 'rentContract.endDate') || 'End'}</span>
                                            <span className="text-xs font-semibold text-gray-900">
                                                {fmtDate(c.rentEndDate)}
                                            </span>
                                        </div>
                                    )}
                                    {!fmtNum(c.monthlyRent) && !c.rentDurationMonths && (
                                        <p className="col-span-3 text-xs text-amber-400">—</p>
                                    )}
                                </div>
                            ) : (
                                /* ── Sale / Receipt breakdown ── */
                                <div className="grid grid-cols-3 gap-x-4 gap-y-2">
                                    {fmtNum(c.salePrice) && (
                                        <div className="col-span-3">
                                            <span className="text-[10px] text-amber-600 block mb-0.5">
                                                {t('contracts.salePrice') || 'Sale Price'}
                                            </span>
                                            <span className="text-xl font-black text-gray-900 tracking-tight">
                                                {fmtNum(c.salePrice)}
                                            </span>
                                        </div>
                                    )}
                                    {hasFinance && fmtNum(c.financeContract?.totalAmount) && (
                                        <div>
                                            <span className="text-[10px] text-amber-600 block mb-0.5">{t('contracts.total') || 'Total'}</span>
                                            <span className="text-sm font-bold text-gray-900">
                                                {fmtNum(c.financeContract.totalAmount)}
                                            </span>
                                        </div>
                                    )}
                                    {hasFinance && fmtNum(c.financeContract?.remainingAmount) && (
                                        <div>
                                            <span className="text-[10px] text-red-500 block mb-0.5">{t('contracts.remaining') || 'Remaining'}</span>
                                            <span className="text-sm font-bold text-red-600">
                                                {fmtNum(c.financeContract.remainingAmount)}
                                            </span>
                                        </div>
                                    )}
                                    {!fmtNum(c.salePrice) && !hasFinance && (
                                        <p className="col-span-3 text-xs text-amber-400">—</p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Notes + Meta (2/5) */}
                        <div className="col-span-2 bg-gray-50 border border-gray-200 rounded-xl p-3 flex flex-col">
                            {c.notes ? (
                                <div className="flex-1 min-h-0">
                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">
                                        {t('contracts.notes') || 'Notes'}
                                    </span>
                                    <p className="text-xs text-gray-700 leading-relaxed line-clamp-4">
                                        {c.notes}
                                    </p>
                                </div>
                            ) : (
                                <div className="flex-1" />
                            )}
                            <div className="mt-2 pt-2 border-t border-gray-200 space-y-1">
                                {c.contractDate && (
                                    <div className="flex items-center gap-1.5">
                                        <Calendar className="w-3 h-3 text-gray-400 shrink-0" />
                                        <span className="text-[10px] text-gray-500">
                                            {fmtDate(c.contractDate)}
                                        </span>
                                    </div>
                                )}
                                {c.createdByName && (
                                    <div className="flex items-center gap-1.5">
                                        <User className="w-3 h-3 text-gray-400 shrink-0" />
                                        <span className="text-[10px] text-gray-500 truncate">
                                            {c.createdByName}
                                        </span>
                                    </div>
                                )}
                                {c.createdAt && (
                                    <div className="flex items-center gap-1.5">
                                        <Clock className="w-3 h-3 text-gray-400 shrink-0" />
                                        <span className="text-[10px] text-gray-400">
                                            {fmtDate(c.createdAt)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* ══ FOOTER ═══════════════════════════════════════════════════ */}
                <div className="border-t border-gray-100 px-4 py-3 flex items-center justify-between shrink-0 rounded-b-2xl bg-gray-50/60">
                    {/* Language selector */}
                    <div className="flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <div className="flex gap-1">
                            {[
                                { code: 'badini', label: 'Ba' },
                                { code: 'en',     label: 'En' },
                                { code: 'ar',     label: 'Ar' },
                            ]
                                .filter(l => canUseContractLanguage(l.code))
                                .map(l => (
                                    <button
                                        key={l.code}
                                        onClick={() => setContractLang(l.code)}
                                        className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors ${
                                            contractLang === l.code
                                                ? 'bg-slate-700 text-white border-slate-700'
                                                : 'bg-white text-gray-600 border-gray-200 hover:border-slate-400 hover:text-slate-700'
                                        }`}
                                    >
                                        {l.label}
                                    </button>
                                ))}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onClose}
                            className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            {t('actions.cancel') || 'Close'}
                        </button>
                        <button
                            onClick={handleOpenViewer}
                            className="px-4 py-1.5 bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-800 hover:to-slate-900 text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2 shadow-sm"
                        >
                            <Eye className="w-3.5 h-3.5" />
                            {t('contracts.fullContract') || 'Full Contract'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
