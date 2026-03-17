import { Building2 } from 'lucide-react'
import { useAuthStore } from '../lib/auth'
import { useLanguageStore } from '../lib/data'

const detectTextDirection = (text) => {
    if (!text || typeof text !== 'string') return 'ltr'
    return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text) ? 'rtl' : 'ltr'
}
const getTextAlign = (text) => detectTextDirection(text) === 'rtl' ? 'right' : 'left'
const fmtDate = (d) => { if (!d) return '-'; return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) }

export default function SaleContractPaper({ contract, lang }) {
    const { user } = useAuthStore()
    const { tForLang } = useLanguageStore()
    const branded = !contract || !user ? (contract || {}) : {
        ...contract,
        companyName: user.office_name || contract.companyName || '',
        companySubtitle: tForLang(lang, 'saleContract.subtitle') || tForLang(lang, 'contracts.subtitle') || contract.companySubtitle || '',
        companyPhone1: user.phone_1 || contract.companyPhone1 || '',
        companyPhone2: user.phone_2 || contract.companyPhone2 || '',
        companyAddress: user.address || contract.companyAddress || '',
        companyManager: user.manager_name || contract.companyManager || '',
        companyLogo: user.office_logo || contract.companyLogo || '',
    }

    return (
        <div className="contract-preview p-[10mm]"
            style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', minHeight: '297mm', fontWeight: 600 }}>

            {/* Header - Premium 3-Column Letterhead Design */}
            <div className="bg-white text-black border-b-2 border-black" dir={lang === 'en' ? 'ltr' : 'rtl'}>
                <div className="py-3 px-2">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 text-right space-y-0.5">
                            <div className="pt-2"></div>
                            <div className="text-[20pt] font-black text-blue-900 leading-none py-1">
                                مكتب {branded.companyName || 'ابو یوسف'}
                            </div>
                            <div className="text-[10pt] font-bold text-gray-700 leading-tight">
                                {branded.companySubtitle || 'بو کرین و فروتنا ئەرد و خانیا و شقە'}
                            </div>
                            <div className="text-[10pt] font-bold text-gray-800 pt-0.5">
                                رێڤەبەریا : <span className="text-blue-900 font-bold">{branded.companyManager || 'ناڤێ رێڤەبەری'}</span>
                            </div>
                        </div>
                        <div className="flex-shrink-0 px-4">
                            <div className="w-[28mm] h-[28mm] border-2 border-gray-300 flex flex-col items-center justify-center bg-white rounded-lg shadow-sm overflow-hidden">
                                {branded.companyLogo ? (
                                    <img src={branded.companyLogo} alt="Logo" className="w-full h-full object-contain" crossOrigin="anonymous" />
                                ) : (
                                    <Building2 className="w-12 h-12 text-gray-300" />
                                )}
                            </div>
                        </div>
                        <div className="flex-1 text-left space-y-1 ps-4">
                            <div className="text-[11.5pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                                {branded.companyPhone1 || '0750 000 0000'}
                            </div>
                            <div className="text-[11.5pt] font-black tracking-widest font-mono text-gray-900 leading-tight" dir="ltr">
                                {branded.companyPhone2 || '0751 000 0000'}
                            </div>
                            <div className="text-[9.5pt] font-bold text-gray-700 pt-1">
                                {branded.companyAddress || 'دەهوك - ناڤ و نیشان'}
                            </div>
                            <div className="text-[11.5pt] font-black text-blue-900/80 uppercase">
                                ژ. {contract.contractNumber || contract.id}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Sub-Header: Date, Title, Unit Type */}
            <div className="py-2 border-b border-gray-200 mb-4" dir={lang === 'en' ? 'ltr' : 'rtl'}>
                <div className="flex justify-between items-center px-2">
                    <div className="flex items-center gap-1 text-[10pt] font-bold">
                        <span>بەروار :</span>
                        <span className="text-blue-900 font-black">
                            {contract.contractDate ? new Date(contract.contractDate).toLocaleDateString('en-GB').replace(/\//g, ' / ') : '../../....'}
                        </span>
                    </div>
                    <div className="text-[18pt] font-black text-black">هەڤبەستا فروتنێ</div>
                    <div className="flex gap-4 text-[9.5pt] font-bold">
                        {['دونەم', 'نولک', 'مەتر'].map(u => (
                            <label key={u} className="flex items-center gap-1.5">
                                <input type="checkbox" checked={contract.unitType === u || (u === 'مەتر' && contract.unitType === 'm²')} readOnly className="w-4 h-4 accent-black" />
                                <span>{u}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="py-2 text-[9.5pt] leading-relaxed" dir={lang === 'en' ? 'ltr' : 'rtl'}>
                {/* Parties Section */}
                <div className="space-y-4 mb-3 px-2">
                    <div className="flex items-center gap-4">
                        <div className="flex-[2] flex items-center gap-2">
                            <span className="font-black text-[11pt] whitespace-nowrap">فروشیار :</span>
                            <span className="flex-1 border-b-2 border-dotted border-gray-400 min-h-[22pt] px-2 text-blue-900 font-black text-[12pt]">
                                {contract.sellerName || contract.landlordName || '................................................'}
                            </span>
                        </div>
                        <div className="flex-1 flex items-center gap-2 justify-end">
                            <span className="font-bold text-[10pt]">تەلەفون :</span>
                            <span className="w-40 border-b-2 border-dotted border-gray-400 px-2 text-blue-900 font-black text-[11pt] text-center" dir="ltr">
                                {contract.sellerPhone || contract.landlordPhone || '..............'}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex-[2] flex items-center gap-2">
                            <span className="font-black text-[11pt] whitespace-nowrap">بکر :</span>
                            <span className="flex-1 border-b-2 border-dotted border-gray-400 min-h-[22pt] px-2 text-blue-900 font-black text-[12pt]">
                                {contract.buyerName || contract.tenantName || '................................................'}
                            </span>
                        </div>
                        <div className="flex-1 flex items-center gap-2 justify-end">
                            <span className="font-bold text-[10pt]">تەلەفون :</span>
                            <span className="w-40 border-b-2 border-dotted border-gray-400 px-2 text-blue-900 font-black text-[11pt] text-center" dir="ltr">
                                {contract.buyerPhone || contract.tenantPhone || '..............'}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="text-[10pt] text-gray-700 mb-4 leading-tight ps-2">
                    {tForLang(lang, 'contracts.template.agreementNotice')}
                </div>

                {/* Property Details Table */}
                <div className="mb-4">
                    <p className="text-[10pt] font-black mb-3 ps-2">
                        {tForLang(lang, 'contracts.template.propertyClause')}
                    </p>
                    <div className="border-2 border-black overflow-hidden rounded-sm mx-2">
                        <table className="w-full text-[10pt] border-collapse text-center">
                            <thead className="bg-gray-100 border-b-2 border-black">
                                <tr>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">{tForLang(lang, 'contracts.template.propertyTable.type')}</th>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">{tForLang(lang, 'contracts.template.propertyTable.houseNo')}</th>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">{tForLang(lang, 'contracts.template.propertyTable.chain')}</th>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">تاخ</th>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">ژمارا پارچن</th>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">{tForLang(lang, 'contracts.template.propertyTable.sectorNo')}</th>
                                    <th className="py-2.5 px-1 font-black">{tForLang(lang, 'contracts.template.propertyTable.sectorName')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-t border-black text-blue-900 font-black">
                                    <td className="py-3 px-1 border-e-2 border-black">{contract.propertyType || '....'}</td>
                                    <td className="py-3 px-1 border-e-2 border-black" dir="ltr">{contract.houseNumber || '....'}</td>
                                    <td className="py-3 px-1 border-e-2 border-black" dir="ltr">{contract.chainNumber || '....'}</td>
                                    <td className="py-3 px-1 border-e-2 border-black">{contract.district || '....'}</td>
                                    <td className="py-3 px-1 border-e-2 border-black" dir="ltr">{contract.parcelNumber || '....'}</td>
                                    <td className="py-3 px-1 border-e-2 border-black" dir="ltr">{contract.sectorNumber || '....'}</td>
                                    <td className="py-3 px-1">{contract.sectorName || '....'}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Sale Terms */}
                <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-2">
                    <p>{tForLang(lang, 'saleContract.term2', { amount: contract.totalPrice ? Number(contract.totalPrice).toLocaleString() : '................', currency: contract.currency === 'Dinar' ? tForLang(lang, 'contracts.dinar') : tForLang(lang, 'contracts.dollar') })}</p>
                    <p>{tForLang(lang, 'saleContract.term2Part2')}</p>
                    {contract.term1Details && <p>{tForLang(lang, 'saleContract.term3', { details: contract.term1Details })}</p>}
                    {contract.term2Utilities && <p>{tForLang(lang, 'saleContract.term4', { details: contract.term2Utilities })}</p>}
                    {contract.term3Maintenance && <p>{tForLang(lang, 'saleContract.term5', { details: contract.term3Maintenance })}</p>}
                    {contract.term4Penalty && <p>{tForLang(lang, 'saleContract.term6', { details: contract.term4Penalty })}</p>}
                    {contract.term5Renewal && <p>{tForLang(lang, 'saleContract.term7', { details: contract.term5Renewal })}</p>}
                    {contract.term6Additional && <p>{tForLang(lang, 'saleContract.term8', { details: contract.term6Additional })}</p>}
                    {contract.term7Final && <p>{tForLang(lang, 'saleContract.term9', { details: contract.term7Final })}</p>}
                </div>

                {/* Notice */}
                <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col">
                    <div className="flex gap-1 -mt-2">
                        <span className="font-bold text-black">{tForLang(lang, 'contracts.template.noteLabel')}</span>
                        <span className="text-gray-700">{tForLang(lang, 'saleContract.validityNote')}</span>
                    </div>
                </div>

                {/* Notes */}
                {contract.notes && (
                    <div className="text-[9.5pt] mb-2 p-2.5 pt-1 bg-gray-50 border border-gray-300 rounded">
                        <div className="-mt-2">
                            <div className="font-bold text-black mb-1">{tForLang(lang, 'contracts.template.noteLabel')}</div>
                            <pre className="text-gray-700 font-sans text-[9.5pt] whitespace-pre-wrap break-words leading-[1.5em] min-h-[4em] block"
                                dir={detectTextDirection(contract.notes)}
                                style={{ textAlign: getTextAlign(contract.notes) }}>
                                {contract.notes}
                            </pre>
                        </div>
                    </div>
                )}

                {/* Signatures */}
                <table className="w-full mt-4 text-[9.5pt] border-collapse table-fixed" dir={lang === 'en' ? 'ltr' : 'rtl'}>
                    <tr>
                        <td className="w-1/4 text-center align-top px-2 break-words">
                            <p className="font-bold mb-1">فروشیار</p>
                            <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words"
                                dir={detectTextDirection(contract.sellerSignatureName || contract.landlordSignatureName)}
                                style={{ textAlign: 'center' }}>
                                {contract.sellerSignatureName || contract.landlordSignatureName || ''}
                            </p>
                        </td>
                        <td className="w-1/4 text-center align-top px-2 break-words">
                            <p className="font-bold mb-1">{tForLang(lang, 'contracts.template.witness1Sig')}</p>
                            <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words"
                                dir={detectTextDirection(contract.witness1)}
                                style={{ textAlign: 'center' }}>
                                {contract.witness1 || ''}
                            </p>
                        </td>
                        <td className="w-1/4 text-center align-top px-2 break-words">
                            <p className="font-bold mb-1">{tForLang(lang, 'contracts.template.witness2Sig')}</p>
                            <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words"
                                dir={detectTextDirection(contract.witness2)}
                                style={{ textAlign: 'center' }}>
                                {contract.witness2 || ''}
                            </p>
                        </td>
                        <td className="w-1/4 text-center align-top px-2 break-words">
                            <p className="font-bold mb-1">بکر</p>
                            <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words"
                                dir={detectTextDirection(contract.buyerSignatureName || contract.tenantSignatureName)}
                                style={{ textAlign: 'center' }}>
                                {contract.buyerSignatureName || contract.tenantSignatureName || ''}
                            </p>
                        </td>
                    </tr>
                </table>
            </div>
        </div>
    )
}
