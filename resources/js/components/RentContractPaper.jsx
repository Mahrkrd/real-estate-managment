import { Building2 } from 'lucide-react'
import { useAuthStore } from '../lib/auth'
import { useLanguageStore } from '../lib/data'
import ContractLogo from './ContractLogo'

const renderTerm = (text, values = {}) => {
    if (!text) return null
    const parts = text.split(/(\{[^}]+\})/)
    return parts.map((part, i) => {
        const match = part.match(/^\{([^}]+)\}$/)
        if (match) {
            const val = values[match[1]]
            return val !== undefined ? val : '............'
        }
        return part
    })
}

const detectTextDirection = (text) => {
    if (!text || typeof text !== 'string') return 'ltr'
    return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text) ? 'rtl' : 'ltr'
}
const getTextAlign = (text) => detectTextDirection(text) === 'rtl' ? 'right' : 'left'
const fmtDate = (d) => { if (!d) return '-'; return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) }

export default function RentContractPaper({ contract, lang, raw }) {
    const { user } = useAuthStore()
    const { tForLang } = useLanguageStore()
    // Super admin must see the original admin's branding, not their own
    const isSuperAdmin = user?.role === 'super_admin'
    const branded = raw || isSuperAdmin ? (contract ? {
        ...contract,
        companyName: contract.companyName || contract.adminOfficeName || '',
        companySubtitle: contract.companySubtitle || tForLang(lang, 'rentContract.subtitle') || tForLang(lang, 'contracts.subtitle') || '',
        companyPhone1: contract.companyPhone1 || contract.adminPhone1 || '',
        companyPhone2: contract.companyPhone2 || contract.adminPhone2 || '',
        companyAddress: contract.companyAddress || contract.adminAddress || '',
        companyManager: contract.companyManager || contract.adminManagerName || '',
        companyLogo: contract.companyLogo || contract.adminOfficeLogo || '',
    } : {}) : (!contract || !user ? (contract || {}) : {
        ...contract,
        companyName: user.office_name || contract.companyName || '',
        companySubtitle: tForLang(lang, 'rentContract.subtitle') || tForLang(lang, 'contracts.subtitle') || contract.companySubtitle || '',
        companyPhone1: user.phone_1 || contract.companyPhone1 || '',
        companyPhone2: user.phone_2 || contract.companyPhone2 || '',
        companyAddress: user.address || contract.companyAddress || '',
        companyManager: user.manager_name || contract.companyManager || '',
        companyLogo: user.office_logo || contract.companyLogo || '',
    })

    return (
        <div className="contract-preview p-[15px]"
            style={{ position: 'relative', fontFamily: "'Times New Roman', Garamond, serif", fontSize: '13pt', lineHeight: 1.45, color: '#0f172a', fontWeight: 600 }}>

            {/* Header - Premium 3-Column Letterhead Design */}
            <div className="bg-white text-black border-b-2 border-black" dir={lang === 'en' ? 'ltr' : 'rtl'}>
                <div className="py-3 px-2">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 text-right space-y-0.5">
                            <div className="pt-2"></div>
                            <div className="text-[20pt] font-black text-blue-900 leading-none py-1">
                                {tForLang(lang, 'contracts.template.officePrefix')} {branded.companyName || tForLang(lang, 'contracts.template.defaultCompanyName')}
                            </div>
                            <div className="text-[11pt] font-bold text-gray-700 leading-tight">
                                {branded.companySubtitle || tForLang(lang, 'contracts.template.subtitle')}
                            </div>
                            <div className="text-[12pt] font-bold text-gray-800 pt-0.5">
                                {tForLang(lang, 'contracts.template.manager')} <span className="text-blue-900 font-bold">{branded.companyManager || tForLang(lang, 'contracts.template.defaultManagerName')}</span>
                            </div>
                        </div>
                        <div className="flex-shrink-0 px-4">
                            <ContractLogo logoUrl={branded.companyLogo} className="w-[28mm] h-[28mm] border-0 border-gray-300 flex flex-col items-center justify-center bg-white rounded-lg shadow-sm overflow-hidden" />
                        </div>
                        <div className="flex-1 text-left space-y-1 ps-4">
                            <div className="text-[14pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                                {branded.companyPhone1 || '0750 000 0000'}
                            </div>
                            <div className="text-[14pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                                {branded.companyPhone2 || '0751 000 0000'}
                            </div>
                            <div className="text-[12pt] font-bold text-gray-700 pt-1">
                                {branded.companyAddress || tForLang(lang, 'contracts.template.defaultAddress')}
                            </div>
                            <div className="text-[14pt] font-black text-blue-900/80 uppercase">
                                {tForLang(lang, 'contracts.template.numberPrefix')} {contract.contractNumber || contract.id}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Sub-Header: Date, Title, payment method */}
            <div className="py-2 border-b border-gray-200 mb-4" dir={lang === 'en' ? 'ltr' : 'rtl'}>
                <div className="flex justify-between items-center px-2 relative">
                    <div className="flex items-center gap-1 text-[14pt] font-bold">
                        <span>{tForLang(lang, 'contracts.template.date')}</span>
                        <span className="text-blue-900 font-black">
                            {contract.contractDate ? new Date(contract.contractDate).toLocaleDateString('en-GB').replace(/\//g, ' / ') : '../../....'}
                        </span>
                    </div>
                    <div className="absolute left-1/2 -translate-x-1/2 text-[18pt] font-black text-black">{tForLang(lang, 'rentContract.contractTitle')}</div>
                    <div className="flex gap-4 text-[10pt] font-bold">
                        {['cash', 'bank', 'check'].map(m => (
                            <label key={m} className="flex items-center gap-1.5">
                                <input type="checkbox" checked={contract.paymentMethod === m} readOnly className="w-4 h-4 accent-black" />
                                <span>{tForLang(lang, `rentContract.method_${m}`)}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="py-2 text-[13pt] leading-relaxed" dir={lang === 'en' ? 'ltr' : 'rtl'}>
                {/* Parties Section */}
                <div className="space-y-4 mb-3 px-2">
                    <div className="flex items-center gap-4">
                        <div className="flex-[2] flex items-center gap-2">
                            <span className="font-black text-[15pt] whitespace-nowrap">{tForLang(lang, 'rentContract.landlord')} :</span>
                            <span className="flex-1 border-b-2 border-dotted border-gray-400 min-h-[22pt] px-2 text-blue-900 font-black text-[13pt]">
                                {contract.landlordName || contract.sellerName || '................................................'}
                            </span>
                        </div>
                        <div className="flex-1 flex items-center gap-2 justify-end">
                            <span className="font-bold text-[13pt]">{tForLang(lang, 'contracts.phone')} :</span>
                            <span className="w-40 border-b-2 border-dotted border-gray-400 px-2 text-blue-900 font-black text-[13pt] text-center" dir="ltr">
                                {contract.landlordPhone || contract.sellerPhone || '..............'}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex-[2] flex items-center gap-2">
                            <span className="font-black text-[15pt] whitespace-nowrap">{tForLang(lang, 'rentContract.tenant')} :</span>
                            <span className="flex-1 border-b-2 border-dotted border-gray-400 min-h-[22pt] px-2 text-blue-900 font-black text-[13pt]">
                                {contract.tenantName || contract.buyerName || '................................................'}
                            </span>
                        </div>
                        <div className="flex-1 flex items-center gap-2 justify-end">
                            <span className="font-bold text-[13pt]">{tForLang(lang, 'contracts.phone')} :</span>
                            <span className="w-40 border-b-2 border-dotted border-gray-400 px-2 text-blue-900 font-black text-[13pt] text-center" dir="ltr">
                                {contract.tenantPhone || contract.buyerPhone || '..............'}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="text-[12pt] text-gray-700 mb-4 leading-tight ps-2">
                    {tForLang(lang, 'contracts.template.agreementNotice')}
                </div>

                {/* Property Details Table */}
                <div className="mb-4">
                    <p className="text-[13pt] font-black mb-3 ps-2">
                        {tForLang(lang, 'contracts.template.propertyClause')}
                    </p>

                    
                    <div className="mx-2 print:break-inside-avoid">
                        <table className="w-full table-fixed border-collapse text-[13pt]" dir="rtl">
                            <thead>
                                <tr>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2mm', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.type')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2mm', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.houseNo')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2mm', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.chain')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2mm', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.district')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2mm', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.parcel')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2mm', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.sectorNo')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2mm', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.sectorName')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="text-blue-900 font-black">
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.propertyType || '....'}</td>
                                    <td dir="ltr" style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.houseNumber || '....'}</td>
                                    <td dir="ltr" style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.chainNumber || '....'}</td>
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.district || '....'}</td>
                                    <td dir="ltr" style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.parcelNumber || '....'}</td>
                                    <td dir="ltr" style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.sectorNumber || '....'}</td>
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.sectorName || '....'}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>



                {/* Rent Details Box */}
                <div style={{ borderLeft: '1px solid #9ca3af', borderRight: '1px solid #9ca3af', borderTop: 'none', borderBottom: 'none' }} className="rounded p-2 mb-2 bg-blue-50/30">
                    <div className="grid grid-cols-3 gap-2 text-[13pt]">
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(lang, 'rentContract.monthlyRent')}:</span>
                            <span className="text-blue-900 font-bold">{contract.monthlyRent ? Number(contract.monthlyRent).toLocaleString() : '............'}</span>
                            <span className="text-[11pt] text-gray-600">{contract.rentCurrency === 'Dinar' ? tForLang(lang, 'contracts.dinar') : tForLang(lang, 'contracts.dollar')}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(lang, 'rentContract.deposit')}:</span>
                            <span className="text-blue-900 font-bold">{contract.depositAmount ? Number(contract.depositAmount).toLocaleString() : '............'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(lang, 'rentContract.duration')}:</span>
                            <span className="text-blue-900 font-bold">{contract.rentDurationMonths || '....'} {tForLang(lang, 'rentContract.months')}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(lang, 'rentContract.startDate')}:</span>
                            <span className="text-blue-900 font-bold">{contract.rentStartDate ? fmtDate(contract.rentStartDate) : '../../....'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(lang, 'rentContract.endDate')}:</span>
                            <span className="text-blue-900 font-bold">{contract.rentEndDate ? fmtDate(contract.rentEndDate) : '../../....'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(lang, 'rentContract.paymentMethod')}:</span>
                            <span className="text-blue-900 font-bold">{contract.paymentMethod ? tForLang(lang, `rentContract.method_${contract.paymentMethod}`) : tForLang(lang, 'rentContract.method_cash')}</span>
                        </div>
                        {contract.floorNumber && (
                            <div className="flex items-center gap-1">
                                <span className="font-bold">{tForLang(lang, 'rentContract.floorNumber') || 'نهۆم'}:</span>
                                <span className="text-blue-900 font-bold">{contract.floorNumber}</span>
                            </div>
                        )}
                        {contract.apartmentNumber && (
                            <div className="flex items-center gap-1">
                                <span className="font-bold">{tForLang(lang, 'rentContract.apartmentNumber') || 'شقه'}:</span>
                                <span className="text-blue-900 font-bold">{contract.apartmentNumber}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Rent Terms */}
                <div className="text-[13pt] leading-[1.6] space-y-1 mb-2">
                    <p>
                        {renderTerm(tForLang(lang, 'rentContract.term2'), {
                            amount: <span className="text-[#2a447c] font-bold">{contract.monthlyRent ? Number(contract.monthlyRent).toLocaleString() : '................'}</span>,
                            currency: <span className="text-[#2a447c] font-bold">{contract.rentCurrency === 'Dinar' ? tForLang(lang, 'contracts.dinar') : tForLang(lang, 'contracts.dollar')}</span>
                        })}
                    </p>
                    <p>
                        {renderTerm(tForLang(lang, 'rentContract.term3'), {
                            deposit: <span className="text-[#2a447c] font-bold">{contract.depositAmount ? Number(contract.depositAmount).toLocaleString() : '................'}</span>
                        })}
                    </p>
                    <p>
                        {renderTerm(tForLang(lang, 'rentContract.term4'), {
                            start: <span className="text-[#2a447c] font-bold">{contract.rentStartDate ? fmtDate(contract.rentStartDate) : '../../....'}</span>,
                            end: <span className="text-[#2a447c] font-bold">{contract.rentEndDate ? fmtDate(contract.rentEndDate) : '../../....'}</span>
                        })}
                    </p>
                    {contract.term1Details && <p>{tForLang(lang, 'rentContract.term5_special', { details: contract.term1Details })}</p>}
                    {contract.term2Utilities && <p>{tForLang(lang, 'rentContract.term6_utilities', { details: contract.term2Utilities })}</p>}
                    {contract.term3Maintenance && <p>{tForLang(lang, 'rentContract.term7_maintenance', { details: contract.term3Maintenance })}</p>}
                    {contract.term4Penalty && <p>{tForLang(lang, 'rentContract.term8_penalty', { details: contract.term4Penalty })}</p>}
                    {contract.term5Renewal && <p>{tForLang(lang, 'rentContract.term9_renewal', { details: contract.term5Renewal })}</p>}
                </div>

                {/* Notice */}
                <div className="text-[11pt] mb-2 p-2 pb-2 pt-2">
                    <div className="flex gap-1 -mt-2">
                        <span className="font-bold text-black">{tForLang(lang, 'contracts.template.noteLabel')}</span>
                        <span className="text-gray-700">{tForLang(lang, 'rentContract.validityNote')}</span>
                    </div>
                </div>

                {/* Notes */}
                {contract.notes && (
                    <div className="pb-16">
                    <div className="text-[13pt] mb-2 p-2.5 pt-2.5 bg-gray-50 border border-gray-300 rounded">
                        <div className="-mt-2">
                            <div className="font-bold text-black mb-1">{tForLang(lang, 'contracts.template.noteLabel')}</div>
                            <pre className="text-[#2a447c] text-[12pt] whitespace-pre-wrap break-words leading-[1.5em] min-h-[4em] block font-[inherit]"
                                dir={detectTextDirection(contract.notes)}
                                style={{ textAlign: getTextAlign(contract.notes) }}>
                                {contract.notes}
                            </pre>
                        </div>
                    </div>
                    </div>
                )}

                {/* Signatures */}
                <div className="contract-signatures">
                <table className="w-full mt-4 text-[14pt]  table-fixed" dir={lang === 'en' ? 'ltr' : 'rtl'}>
                    <tbody>
                        <tr>
                            <td className="w-1/4 text-center px-2 break-words" style={{ verticalAlign: 'top', textAlign: 'center' }}>
                                <p className="font-bold mb-1">{tForLang(lang, 'rentContract.landlordSig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words text-center"
                                    dir={detectTextDirection(contract.landlordSignatureName || contract.sellerSignatureName)}>
                                    {contract.landlordSignatureName || contract.sellerSignatureName || ''}
                                </p>
                            </td>
                            <td className="w-1/4 text-center px-2 break-words" style={{ verticalAlign: 'top', textAlign: 'center' }}>
                                <p className="font-bold mb-1">{tForLang(lang, 'contracts.template.witness1Sig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words text-center"
                                    dir={detectTextDirection(contract.witness1)}>
                                    {contract.witness1 || ''}
                                </p>
                            </td>
                            <td className="w-1/4 text-center px-2 break-words" style={{ verticalAlign: 'top', textAlign: 'center' }}>
                                <p className="font-bold mb-1">{tForLang(lang, 'contracts.template.witness2Sig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words text-center"
                                    dir={detectTextDirection(contract.witness2)}>
                                    {contract.witness2 || ''}
                                </p>
                            </td>
                            <td className="w-1/4 text-center px-2 break-words" style={{ verticalAlign: 'top', textAlign: 'center' }}>
                                <p className="font-bold mb-1">{tForLang(lang, 'rentContract.tenantSig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words text-center"
                                    dir={detectTextDirection(contract.tenantSignatureName || contract.buyerSignatureName)}>
                                    {contract.tenantSignatureName || contract.buyerSignatureName || ''}
                                </p>
                            </td>
                        </tr>
                    </tbody>
                </table>
                </div>
            </div>
        </div>
    )
}
