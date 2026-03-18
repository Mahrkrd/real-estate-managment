import { Building2 } from 'lucide-react'
import { useAuthStore } from '../lib/auth'
import { useLanguageStore } from '../lib/data'

const detectTextDirection = (text) => {
    if (!text || typeof text !== 'string') return 'ltr'
    return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text) ? 'rtl' : 'ltr'
}
const getTextAlign = (text) => detectTextDirection(text) === 'rtl' ? 'right' : 'left'
const fmtDate = (d) => { if (!d) return '../../....'; return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) }
const V = ({ children }) => <span className="border-b border-dotted border-gray-500 font-bold px-2 text-blue-900 inline-block min-w-[40px]">{children || '............'}</span>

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
        <div className="contract-preview p-[4px]"
            style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', minHeight: '297mm', fontWeight: 600 }}>

            {/* Header - Premium 3-Column Letterhead Design */}
            <div className="bg-white text-black border-b-2 border-black" dir="rtl">
                <div className="py-3 px-2">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 text-right space-y-0.5">
                            <div className="pt-2"></div>
                            <div className="text-[20pt] font-black text-blue-900 leading-none py-1">
                                مكتب {branded.companyName || 'ابو یوسف'}
                            </div>
                            <div className="text-[10pt] font-bold text-gray-700 leading-tight">
                                {branded.companySubtitle || 'بو فروتن و کرین و کرێکرنا خانوان و ناخان'}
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
            <div className="py-2 border-b border-gray-200 mb-4" dir="rtl">
                <div className="flex justify-between items-center px-2">
                    <div className="flex items-center gap-1 text-[10pt] font-bold">
                        <span>بەروار :</span>
                        <span className="text-blue-900 font-black">
                            {contract.contractDate ? new Date(contract.contractDate).toLocaleDateString('en-GB').replace(/\//g, ' / ') : '../../....'}
                        </span>
                    </div>
                    <div className="text-[18pt] font-black text-black">هەڤبەستا فروتنێ</div>
                    <div className="flex gap-4 text-[9.5pt] font-bold">
                        {[{ value: 'donum', label: 'دونەم' }, { value: 'nolk', label: 'نولک' }, { value: 'meter', label: 'مەتر' }].map(u => (
                            <label key={u.value} className="flex items-center gap-1.5">
                                <input type="checkbox" checked={contract.unitType === u.value} readOnly className="w-4 h-4 accent-black" />
                                <span>{u.label}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="py-2 text-[9.5pt] leading-relaxed" dir="rtl">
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

                <p className="text-[10pt] text-gray-700 mb-4 leading-tight ps-2 italic">
                    هەردوو لا سەر ناڤی هەڤبەستی ل دیڤ ئەڤان مرجان ل خوارئ رئککەفتن
                </p>

                {/* Property Details Table */}
                <div className="mb-4">
                    <p className="text-[10pt] font-black mb-3 ps-2">
                        1. فروشیار دوپات دکەت کو ئەڤ ئاڤاهیێ ساخلەتێن وی ل خوارێ یێ فروتیە بکری.
                    </p>
                    <div className="border-2 border-black overflow-hidden rounded-sm mx-2">
                        <table className="w-full text-[10pt] border-collapse text-center">
                            <thead className="bg-gray-100 border-b-2 border-black">
                                <tr>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">جورا ئاڤاهی</th>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">ژمارا خانی</th>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">زنجیرە</th>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">تاخ</th>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">ژمارا پارچن</th>
                                    <th className="py-2.5 px-1 border-e-2 border-black font-black">ژمارا کورتی</th>
                                    <th className="py-2.5 px-1 font-black">ناڤی کورتی</th>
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

                {/* Sale Terms - Full Kurdish legal text matching the printed contract */}
                <div className="text-[9.5pt] leading-[1.8] space-y-2 mb-3 px-2">
                    <p>2. بهایێ فروتنێ ئەو ل سەر پێک هاتین <V>{contract.term2Details}</V> بو فروشیاری <V>{contract.term2Currency}</V> وەک دەسیع ژ بکری وەرگرتن و پشتی مامەلات و رایوت ل تایوب ب دوماهیک دەهن دێ پارچن وەرگریت .</p>

                    <p>3. هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی هندێ دێ سوزێ دەت کو <V>{contract.term3Penalty || '0'}</V> بدەتێ و پتنقی ح هوزدارینین فەرمی نینە.</p>

                    <p>4. هە کە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری ئەوژ پشتی مامەلات و رایورت ل فەرمایگەها تایون ب دوماهیک دەهن و هەکە ژ گرینێن یان هەقی لێقەبو دێ سوزێ دەت کو <V>{contract.guarantor || '0'}</V> بدەتە فروشیاری و پتنقی ح هوزدارینین فەرمی نینە داخازا دسیعی بکەت .</p>

                    <p>5. هەمی خویکێن فروتنێ و مەزاختنین دی دێ بو <V>{contract.term5Details}</V> کەڤن .</p>

                    <p>6. باجین وەرگرتن و ژنک جواکرن و راستکرنت و خویکا ملکی دێل ل سەر فروشیاری بن .</p>

                    <p>7. هەر دوو لا دێ سوزێ دەن کو هەر نیک ژ وان دەلالین ب رێژا <V>{contract.commissionPercent || '1'}%</V> ژ سەدی ب دەت دەلالی <V>{contract.brokerName}</V> بن کو ب ناڤێرتقاندی ل هەڤبەستا فروتنێ دا کری و هەکە نیک ژ هەردوکا لا مەرجێن ڤی هەڤبەستی لێقەبو دێ سوزێ دەت کو دووجارکی دەلالیا لا سەری بدەت . بەلنی هەکە هەردوو لا پێک هاتن کول لی هەڤبەستی لېی ڤەبنەفە دەلالیا لا سەری دەن ل دیڤ رازبون و پکوتاها هەردوو لا نەف هەڤبەستە هاتنە نیمزاکرن.</p>

                    <div className="flex gap-10">
                        <p>8. ژڤانێ ڤالاکرنا خانی بەر : <V>{fmtDate(contract.vacateDate)}</V></p>
                    </div>

                    <p>9. فروشیار دێ سوزێ دەت کو خانی ل ژڤانی دبارکری ل سەری ڤالاکت بەرەفازی وی دێ کریا هەیڤانە <V>{contract.witnessDetails || '0'}</V> دەت .</p>
                </div>

                {/* Notice */}
                <div className="text-[9.5pt] mb-2 px-2">
                    <span className="font-bold text-black">تیبینی : </span>
                    <span className="text-gray-700">هەر ژ روژا نیمزاکرنا هەڤبەستە پتنقی هەردولا مامەلەتا خانی د (15) روژادا ب دوماهی بینن، بەروڤازی وێ نقیسییکە نەبا بەرسیاریە.</span>
                </div>

                {/* Notes */}
                {contract.notes && (
                    <div className="text-[9.5pt] mb-2 px-2">
                        <div className="font-bold text-black mb-1">تیبینی :</div>
                        <pre className="text-gray-700 font-sans text-[9.5pt] whitespace-pre-wrap break-words leading-[1.5em] block"
                            dir={detectTextDirection(contract.notes)}
                            style={{ textAlign: getTextAlign(contract.notes) }}>
                            {contract.notes}
                        </pre>
                    </div>
                )}

                {/* Signatures - 4 columns */}
                <div className="grid grid-cols-4 gap-4 mt-8 pt-8 text-center text-[9pt] font-black px-2">
                    <div className="space-y-3">
                        <p>ناڤن نیمزا فروشەری</p>
                        <p className="border-b border-dotted border-black px-2 pb-2 text-blue-900"
                            dir={detectTextDirection(contract.sellerSignatureName)}
                            style={{ textAlign: 'center' }}>
                            {contract.sellerSignatureName || '..........'}
                        </p>
                    </div>
                    <div className="space-y-3">
                        <p>ناف و واژویا شاهیدێ 1</p>
                        <p className="border-b border-dotted border-black px-2 pb-2 text-blue-900"
                            dir={detectTextDirection(contract.witness1)}
                            style={{ textAlign: 'center' }}>
                            {contract.witness1 || '..........'}
                        </p>
                    </div>
                    <div className="space-y-3">
                        <p>ناڤ و واژویا شاهیدێ 2</p>
                        <p className="border-b border-dotted border-black px-2 pb-2 text-blue-900"
                            dir={detectTextDirection(contract.witness2)}
                            style={{ textAlign: 'center' }}>
                            {contract.witness2 || '..........'}
                        </p>
                    </div>
                    <div className="space-y-3">
                        <p>ناڤن نیمزایا کریاری</p>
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
