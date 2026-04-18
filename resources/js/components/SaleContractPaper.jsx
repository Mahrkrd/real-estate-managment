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
const fmtDate = (d) => { if (!d) return '../../....'; return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) }
const V = ({ children }) => <span className="border-b border-dotted border-gray-500 font-bold px-2 text-blue-900 inline-block min-w-[40px]">{children || '............'}</span>

export default function SaleContractPaper({ contract, lang, raw }) {
    const { user } = useAuthStore()
    const { tForLang } = useLanguageStore()
    // Super admin must see the original admin's branding, not their own
    const isSuperAdmin = user?.role === 'super_admin'
    const branded = raw || isSuperAdmin ? (contract ? {
        ...contract,
        companyName: contract.companyName || contract.adminOfficeName || '',
        companySubtitle: contract.companySubtitle || tForLang(lang, 'saleContract.subtitle') || tForLang(lang, 'contracts.subtitle') || '',
        companyPhone1: contract.companyPhone1 || contract.adminPhone1 || '',
        companyPhone2: contract.companyPhone2 || contract.adminPhone2 || '',
        companyAddress: contract.companyAddress || contract.adminAddress || '',
        companyManager: contract.companyManager || contract.adminManagerName || '',
        companyLogo: contract.companyLogo || contract.adminOfficeLogo || '',
    } : {}) : (!contract || !user ? (contract || {}) : {
        ...contract,
        companyName: user.office_name || contract.companyName || '',
        companySubtitle: tForLang(lang, 'saleContract.subtitle') || tForLang(lang, 'contracts.subtitle') || contract.companySubtitle || '',
        companyPhone1: user.phone_1 || contract.companyPhone1 || '',
        companyPhone2: user.phone_2 || contract.companyPhone2 || '',
        companyAddress: user.address || contract.companyAddress || '',
        companyManager: user.manager_name || contract.companyManager || '',
        companyLogo: user.office_logo || contract.companyLogo || '',
    })

    return (
        <div className="contract-preview h-full p-[15px] flex flex-col"
            style={{ position: 'relative', fontFamily: "'Times New Roman', Garamond, serif", fontSize: '10pt', lineHeight: 1.4, color: '#0f172a', fontWeight: 600 }}>

            {/* Header - Premium 3-Column Letterhead Design */}
            <div className="bg-white text-black border-b-2 border-black" dir="rtl">
                <div className="py-3 px-2">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 text-right space-y-0.5">
                            <div className="pt-2.5"></div>
                            <div className="text-[17pt] font-black text-blue-900 leading-none py-1">
                                {tForLang(lang, 'contracts.template.officePrefix')} {branded.companyName || tForLang(lang, 'contracts.template.defaultCompanyName')}
                            </div>
                            <div className="text-[12pt] font-bold text-gray-700 leading-tight">
                                {branded.companySubtitle || tForLang(lang, 'contracts.template.subtitle')}
                            </div>
                            <div className="text-[10pt] font-bold text-gray-800 pt-0.5">
                                {tForLang(lang, 'contracts.template.manager')} <span className="text-blue-900 font-bold">{branded.companyManager || tForLang(lang, 'contracts.template.defaultManagerName')}</span>
                            </div>
                        </div>
                        <div className="flex-shrink-0 px-4">
                            <ContractLogo logoUrl={branded.companyLogo} className="w-[28mm] h-[28mm] border-0 border-gray-300 object-cover flex flex-col items-center justify-center bg-white rounded-lg shadow-sm overflow-hidden" />
                        </div>
                        <div className="flex-1 text-left space-y-1 ps-4">
                            <div className="text-[12pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                                {branded.companyPhone1 || '0750 000 0000'}
                            </div>
                            <div className="text-[12pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                                {branded.companyPhone2 || '0751 000 0000'}
                            </div>
                            <div className="text-[11pt] font-bold text-gray-700 pt-1">
                                {branded.companyAddress || tForLang(lang, 'contracts.template.defaultAddress')}
                            </div>
                            <div className="text-[12pt] font-black text-blue-900/80 uppercase">
                                {tForLang(lang, 'contracts.template.numberPrefix')} {contract.contractNumber || contract.id}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Sub-Header: Date, Title, Unit Type */}
            <div className="py-2 border-b border-gray-200 mb-4" dir="rtl">
                <div className="flex justify-between items-center px-2">
                    <div className="flex items-center gap-1 text-[12pt] font-bold">
                        <span>{tForLang(lang, 'contracts.template.date')}</span>
                        <span className="text-blue-900 font-black">
                            {contract.contractDate ? new Date(contract.contractDate).toLocaleDateString('en-GB').replace(/\//g, ' / ') : '../../....'}
                        </span>
                    </div>
                    <div className="text-[19pt] font-black text-black">{tForLang(lang, 'saleContract.contractTitle')}</div>
                    <div className="flex gap-4 text-[12pt] font-bold">
                        {[
                            { value: 'donum', labelKey: 'contracts.donum' },
                            { value: 'nolk', labelKey: 'contracts.nolk' },
                            { value: 'meter', labelKey: 'contracts.meter' }
                        ].map(u => (
                            <label key={u.value} className="flex items-center gap-1.5">
                                <input type="checkbox" checked={contract.unitType === u.value} readOnly className="w-4 h-4 accent-black" />
                                <span>{tForLang(lang, u.labelKey)}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="py-2 text-[10pt] leading-normal flex-1 flex flex-col" dir="rtl">
                {/* Parties Section */}
                <div className="space-y-2 mb-2 px-2">
                    <div className="flex items-center gap-4">
                        <div className="flex-[2] flex items-center gap-2">
                            <span className="font-black text-[15pt] whitespace-nowrap">{tForLang(lang, 'contracts.seller')} :</span>
                            <span className="flex-1 border-b-2 border-dotted border-gray-400 min-h-[18pt] px-2 text-blue-900 font-black text-[15pt]">
                                {contract.sellerName || contract.landlordName || '................................................'}
                            </span>
                        </div>
                        <div className="flex-1 flex items-center gap-2 justify-end">
                            <span className="font-bold text-[15pt]">{tForLang(lang, 'contracts.phone')} :</span>
                            <span className="w-40 border-b-2 border-dotted border-gray-400 px-2 text-blue-900 font-black text-[15pt] text-center" dir="ltr">
                                {contract.sellerPhone || contract.landlordPhone || '..............'}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex-[2] flex items-center gap-2">
                            <span className="font-black text-[15pt] whitespace-nowrap">{tForLang(lang, 'contracts.buyer')} :</span>
                            <span className="flex-1 border-b-2 border-dotted border-gray-400 min-h-[18pt] px-2 text-blue-900 font-black text-[15pt]">
                                {contract.buyerName || contract.tenantName || '................................................'}
                            </span>
                        </div>
                        <div className="flex-1 flex items-center gap-2 justify-end">
                            <span className="font-bold text-[15pt]">{tForLang(lang, 'contracts.phone')} :</span>
                            <span className="w-40 border-b-2 border-dotted border-gray-400 px-2 text-blue-900 font-black text-[15pt] text-center" dir="ltr">
                                {contract.buyerPhone || contract.tenantPhone || '..............'}
                            </span>
                        </div>
                    </div>
                </div>

                <p className="text-[12pt] text-gray-700 mb-2 leading-tight ps-2 italic">
                    {tForLang(lang, 'contracts.template.agreementNotice')}
                </p>

                {/* Property Details Table */}
                <div className="mb-4">
                    <p className="text-[11pt] font-black mb-3 ps-2">
                        {tForLang(lang, 'contracts.template.propertyClause')}
                    </p>
                    <div className="mx-2 print:break-inside-avoid">
                        <table className="w-full table-fixed border-collapse text-[11pt]" dir="rtl">
                            <thead>
                                <tr>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.type')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.houseNo')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.chain')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.district')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.parcel')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.sectorNo')}</th>
                                    <th style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', backgroundColor: '#f3f4f6', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{tForLang(lang, 'contracts.template.propertyTable.sectorName')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', color: '#1e3a8a', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.propertyType || '....'}</td>
                                    <td dir="ltr" style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', color: '#1e3a8a', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.houseNumber || '....'}</td>
                                    <td dir="ltr" style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', color: '#1e3a8a', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.chainNumber || '....'}</td>
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', color: '#1e3a8a', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.district || '....'}</td>
                                    <td dir="ltr" style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', color: '#1e3a8a', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.parcelNumber || '....'}</td>
                                    <td dir="ltr" style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', color: '#1e3a8a', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.sectorNumber || '....'}</td>
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '6px 4px', borderLeft: '1px solid #000000', borderRight: '1px solid #000000', wordBreak: 'break-word', whiteSpace: 'normal', color: '#1e3a8a', fontWeight: 900, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{contract.sectorName || '....'}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Sale Terms - bilingual via tForLang + renderTerm */}
                <div className="text-[13.5pt] leading-[1.65] space-y-0.1 mb-0.5 px-2">
                    <p>{renderTerm(tForLang(lang, 'contracts.template.term2'), { price: <V>{contract.term2Details}</V>, deposit: <V>{contract.term2Currency}</V> })} {tForLang(lang, 'contracts.template.term2Part2')}</p>

                    <p>{renderTerm(tForLang(lang, 'contracts.template.term3'), { penalty: <V>{contract.term3Penalty}</V> })}</p>

                    <p>{renderTerm(tForLang(lang, 'contracts.template.term4'), { penalty: <V>{contract.guarantor}</V> })}</p>

                    <p>{renderTerm(tForLang(lang, 'contracts.template.term5'), { person: <V>{contract.term5Details}</V> })}</p>

                    <p>{tForLang(lang, 'contracts.template.term6')}</p>

                    <p>{renderTerm(tForLang(lang, 'contracts.template.term7'), { percent: <V>{contract.commissionPercent}</V>, name: <V>{contract.brokerName}</V> })}</p>

                    <div className="flex gap-10">
                        <p>{renderTerm(tForLang(lang, 'contracts.template.term8'), { date: <V>{fmtDate(contract.vacateDate)}</V> })}</p>
                    </div>

                    <p>{renderTerm(tForLang(lang, 'contracts.template.term9'), { rent: <V>{contract.witnessDetails}</V> })}</p>
                </div>

                {/* Notice */}
                <div className="text-10pt] mb-2 px-2">
                    <span className="font-bold text-black">{tForLang(lang, 'contracts.template.noteLabel')} </span>
                    <span className="text-gray-700">{tForLang(lang, 'contracts.template.validityNote')}</span>
                </div>

                {/* Notes */}
                {contract.notes && (
                    <div className="text-[10pt] mb-2 p-2.5 pt-2.5 mx-2 bg-gray-50 border border-gray-300 rounded">
                        <div className="-mt-2">
                            <div className="font-bold text-black mb-1">{tForLang(lang, 'contracts.template.noteLabel')}</div>
                            <pre className="text-[#2a447c] text-[10pt] whitespace-pre-wrap break-words leading-[1.7em] min-h-[4em] block font-[inherit]"
                                dir={detectTextDirection(contract.notes)}
                                style={{ textAlign: getTextAlign(contract.notes) }}>
                                {contract.notes}
                            </pre>
                        </div>
                    </div>
                )}

                {/* Signatures - 4 columns */}
                <div className="contract-signatures grid grid-cols-4 gap-4 mt-auto pb-[8px] pt-3 text-center text-[13.5pt] font-black px-2">
                    <div className="space-y-3">
                        <p>{tForLang(lang, 'contracts.template.sellerSig')}</p>
                        <p className="border-b border-dotted border-black px-2 pb-2 text-blue-900"
                            dir={detectTextDirection(contract.sellerSignatureName)}
                            style={{ textAlign: 'center' }}>
                            {contract.sellerSignatureName || '..........'}
                        </p>
                    </div>
                    <div className="space-y-3">
                        <p>{tForLang(lang, 'contracts.template.witness1Sig')}</p>
                        <p className="border-b border-dotted border-black px-2 pb-2 text-blue-900"
                            dir={detectTextDirection(contract.witness1)}
                            style={{ textAlign: 'center' }}>
                            {contract.witness1 || '..........'}
                        </p>
                    </div>
                    <div className="space-y-3">
                        <p>{tForLang(lang, 'contracts.template.witness2Sig')}</p>
                        <p className="border-b border-dotted border-black px-2 pb-2 text-blue-900"
                            dir={detectTextDirection(contract.witness2)}
                            style={{ textAlign: 'center' }}>
                            {contract.witness2 || '..........'}
                        </p>
                    </div>
                    <div className="space-y-3">
                        <p>{tForLang(lang, 'contracts.template.buyerSig')}</p>
                        <p className="border-b border-dotted border-black px-2 pb-2 text-blue-900"
                            dir={detectTextDirection(contract.buyerSignatureName)}
                            style={{ textAlign: 'center' }}>
                            {contract.buyerSignatureName || '..........'}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
