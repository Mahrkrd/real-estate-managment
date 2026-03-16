import React from 'react'
import { Building2 } from 'lucide-react'

export default function RentContractPaperComponent({ contract, contractLang, tForLang, formatDate, showContractPreview }) {
    // Determine the ID and contract number from either showContractPreview (if passed) or the main contract object
    const contractId = showContractPreview?.id || contract?.id;
    const contractNum = showContractPreview?.contractNumber || contract?.contractNumber;

    return (
        <div className="contract-preview p-[10mm]"
            style={{ position: 'relative', fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '9.5pt', lineHeight: 1.45, color: '#0f172a', width: '210mm', minHeight: '297mm', fontWeight: 600 }}>

            {/* Header - Premium 3-Column Letterhead Design */}
            <div className="bg-white text-black border-b-2 border-black" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                <div className="py-2 px-1">
                    <div className="flex items-center justify-between gap-4">
                        {/* Right Side - Contact & Document Info (Now Right in RTL) */}
                        <div className="flex-1 text-right space-y-0.5">
                            <div className="text-[12pt] font-black tracking-widest font-mono text-gray-900 leading-tight">
                                {contract.companyPhone1 || '075# ### ####'}
                            </div>
                            <div className="text-[12pt] font-black tracking-widest font-mono text-gray-900 leading-tight">
                                {contract.companyPhone2 || '075# ### ####'}
                            </div>
                            <div className="text-[10.5pt] font-bold text-gray-700 pt-1">
                                {contract.companyAddress || tForLang(contractLang, 'contracts.address')}
                            </div>
                            <div className="text-[10.5pt] font-black text-blue-900/80 uppercase">
                                {contractId ? `Ref: ${contractId}` : (contractNum ? `ژ. ${contractNum}` : '')}
                            </div>
                        </div>

                        {/* Center - Logo / Identity Section */}
                        <div className="flex-shrink-0 px-2">
                            <div className="w-[26mm] h-[26mm] border border-gray-200 flex flex-col items-center justify-center bg-gray-50/50 rounded-sm shadow-inner relative overflow-hidden">
                                {contract.companyLogo ? (
                                    <img src={contract.companyLogo} alt="Logo" className="w-full h-full object-contain" crossOrigin="anonymous" />
                                ) : (
                                    <>
                                        <div className="absolute inset-0 flex items-center justify-center opacity-5">
                                            <Building2 className="w-16 h-16" />
                                        </div>
                                        <span className="text-[7pt] text-gray-400 font-bold uppercase tracking-[0.2em] relative z-10">Logo</span>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Left Side - Office Branding (Now Left in RTL) */}
                        <div className="flex-1 text-left space-y-0.5">
                            <div className="text-[18pt] font-black text-blue-900 leading-none py-1">
                                {contract.companyName || tForLang(contractLang, 'contracts.companyName')}
                            </div>
                            <div className="text-[10.5pt] font-bold text-gray-700 leading-tight">
                                {tForLang(contractLang, 'rentContract.subtitle')}
                            </div>
                            <div className="text-[10.5pt] font-bold text-gray-800 pt-0.5">
                                {tForLang(contractLang, 'contracts.template.manager')} : <span className="text-blue-900">{contract.companyManager || tForLang(contractLang, 'contracts.companyManager')}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Contract Title */}
            <div className="pt-3 pb-2 text-center" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                <h2 className="text-[14pt] font-bold text-blue-900 mb-1">{tForLang(contractLang, 'rentContract.contractTitle')}</h2>
                <div className="flex justify-between items-center text-sm font-medium mt-2">
                    <div className="flex items-center gap-1">
                        <span>{tForLang(contractLang, 'contracts.template.date')}</span>
                        {(() => {
                            const d = contract.contractDate ? new Date(contract.contractDate) : null;
                            const isValid = d && !isNaN(d.getTime());
                            return (
                                <>
                                    <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{isValid ? d.getDate() : '....'}</span>
                                    <span>/</span>
                                    <span className="border-b border-gray-400 px-1 min-w-[15pt] text-center text-blue-900 font-bold">{isValid ? d.getMonth() + 1 : '....'}</span>
                                    <span>/</span>
                                    <span className="text-blue-900 font-bold">{isValid ? d.getFullYear() : '....'}</span>
                                </>
                            );
                        })()}
                    </div>
                    <div className="flex gap-3 text-xs">
                        {['cash', 'bank', 'check'].map(m => (
                            <label key={m} className="flex items-center gap-1">
                                <input type="checkbox" checked={contract.paymentMethod === m} readOnly className="w-3.5 h-3.5 accent-black" />
                                <span className="font-medium capitalize">{m}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="py-2 text-[9.5pt] leading-relaxed" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                {/* Landlord Info */}
                <div className="flex items-center gap-2 mb-2">
                    <span className="font-bold text-sm">{tForLang(contractLang, 'rentContract.landlord')} :</span>
                    <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 text-blue-900 font-bold text-sm">{contract.landlordName || contract.sellerName || '............................................................'}</span>
                    <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                    <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{contract.landlordPhone || contract.sellerPhone || '..........................'}</span>
                </div>
                {/* Tenant Info */}
                <div className="flex items-center gap-2 mb-3">
                    <span className="font-bold text-sm">{tForLang(contractLang, 'rentContract.tenant')} :</span>
                    <span className="flex-1 border-b border-dotted border-gray-500 min-h-[13.5pt] px-1 mr-4 text-blue-900 font-bold text-sm">{contract.tenantName || contract.buyerName || '............................................................'}</span>
                    <span className="font-medium">{tForLang(contractLang, 'contracts.phone')} :</span>
                    <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left text-blue-900 font-bold" dir="ltr">{contract.tenantPhone || contract.buyerPhone || '..........................'}</span>
                </div>

                <div className="text-[11pt] text-gray-600 mb-3 leading-tight">
                    {tForLang(contractLang, 'contracts.template.agreementNotice')}
                </div>

                {/* Property Table */}
                <div className="mb-2">
                    <p className="text-[9.5pt] font-medium mb-2">{tForLang(contractLang, 'contracts.template.propertyClause')}</p>
                    <div className="border border-gray-400">
                        <table className="w-full text-[9.5pt] border-collapse">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.type')}</th>
                                    <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.houseNo')}</th>
                                    <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.chain')}</th>
                                    <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.district')}</th>
                                    <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.parcel')}</th>
                                    <th className="pb-3 pt-0 px-1 border-l border-gray-400 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.sectorNo')}</th>
                                    <th className="pb-3 pt-0 px-1 font-bold">{tForLang(contractLang, 'contracts.template.propertyTable.sectorName')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-t border-gray-400 text-blue-900 font-bold">
                                    <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center">{contract.propertyType || '............'}</td>
                                    <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{contract.houseNumber || '............'}</td>
                                    <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{contract.chainNumber || '............'}</td>
                                    <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center">{contract.district || '............'}</td>
                                    <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{contract.parcelNumber || '............'}</td>
                                    <td className="pb-3 pt-0 px-1 border-l border-gray-400 text-center" dir="ltr">{contract.sectorNumber || '............'}</td>
                                    <td className="pb-3 pt-0 px-1 text-center">{contract.sectorName || '............'}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Rent Details Box */}
                <div className="border border-gray-400 rounded p-2 mb-2 bg-blue-50/30">
                    <div className="grid grid-cols-3 gap-2 text-[9.5pt]">
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(contractLang, 'rentContract.monthlyRent')}:</span>
                            <span className="text-blue-900 font-bold">{contract.monthlyRent ? Number(contract.monthlyRent).toLocaleString() : '............'}</span>
                            <span className="text-[8pt] text-gray-600">{contract.rentCurrency === 'Dinar' ? tForLang(contractLang, 'contracts.dinar') : tForLang(contractLang, 'contracts.dollar')}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(contractLang, 'rentContract.deposit')}:</span>
                            <span className="text-blue-900 font-bold">{contract.depositAmount ? Number(contract.depositAmount).toLocaleString() : '............'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(contractLang, 'rentContract.duration')}:</span>
                            <span className="text-blue-900 font-bold">{contract.rentDurationMonths || '....'} {tForLang(contractLang, 'rentContract.months')}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(contractLang, 'rentContract.startDate')}:</span>
                            <span className="text-blue-900 font-bold">{contract.rentStartDate ? formatDate(contract.rentStartDate) : '../../....'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(contractLang, 'rentContract.endDate')}:</span>
                            <span className="text-blue-900 font-bold">{contract.rentEndDate ? formatDate(contract.rentEndDate) : '../../....'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <span className="font-bold">{tForLang(contractLang, 'rentContract.paymentMethod')}:</span>
                            <span className="text-blue-900 font-bold capitalize">{contract.paymentMethod || 'cash'}</span>
                        </div>
                    </div>
                </div>

                {/* Rent Terms */}
                <div className="text-[9.5pt] leading-[1.6] space-y-1 mb-2">
                    <p>{tForLang(contractLang, 'rentContract.term2', { amount: contract.monthlyRent ? Number(contract.monthlyRent).toLocaleString() : '................', currency: contract.rentCurrency === 'Dinar' ? tForLang(contractLang, 'contracts.dinar') : tForLang(contractLang, 'contracts.dollar') })}</p>
                    <p>{tForLang(contractLang, 'rentContract.term3', { deposit: contract.depositAmount ? Number(contract.depositAmount).toLocaleString() : '................' })}</p>
                    <p>{tForLang(contractLang, 'rentContract.term4', { start: contract.rentStartDate ? formatDate(contract.rentStartDate) : '../../....', end: contract.rentEndDate ? formatDate(contract.rentEndDate) : '../../....' })}</p>
                    {contract.term1Details && <p>{tForLang(contractLang, 'rentContract.term5_special', { details: contract.term1Details })}</p>}
                    {contract.term2Utilities && <p>{tForLang(contractLang, 'rentContract.term6_utilities', { details: contract.term2Utilities })}</p>}
                    {contract.term3Maintenance && <p>{tForLang(contractLang, 'rentContract.term7_maintenance', { details: contract.term3Maintenance })}</p>}
                    {contract.term4Penalty && <p>{tForLang(contractLang, 'rentContract.term8_penalty', { details: contract.term4Penalty })}</p>}
                    {contract.term5Renewal && <p>{tForLang(contractLang, 'rentContract.term9_renewal', { details: contract.term5Renewal })}</p>}
                </div>

                {/* Notice */}
                <div className="text-[9.5pt] mb-1 p-1 pb-2 bg-gray-50 border border-gray-300 rounded flex justify-center flex-col">
                    <div className="flex gap-1 -mt-2">
                        <span className="font-bold text-black">{tForLang(contractLang, 'contracts.template.noteLabel')}</span>
                        <span className="text-gray-700">{tForLang(contractLang, 'rentContract.validityNote')}</span>
                    </div>
                </div>

                {/* Notes */}
                {contract.notes && (
                    <div className="text-[9.5pt] mb-2 p-2.5 pt-1 bg-gray-50 border border-gray-300 rounded">
                        <div className="-mt-2">
                            <div className="font-bold text-black mb-1">{tForLang(contractLang, 'contracts.template.noteLabel')}</div>
                            <pre className="text-gray-700 font-sans text-[9.5pt] whitespace-pre-wrap break-words leading-[1.5em] min-h-[4em] block">{contract.notes}</pre>
                        </div>
                    </div>
                )}

                {/* Signatures */}
                <table className="w-full mt-4 text-[9.5pt] border-collapse table-fixed" dir={contractLang === 'en' ? 'ltr' : 'rtl'}>
                    <tbody>
                        <tr>
                            <td className="w-1/4 text-right align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'rentContract.landlordSig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contract.landlordSignatureName || contract.sellerSignatureName || ''}</p>
                            </td>
                            <td className="w-1/4 text-center align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness1Sig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contract.witness1 || ''}</p>
                            </td>
                            <td className="w-1/4 text-center align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'contracts.template.witness2Sig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contract.witness2 || ''}</p>
                            </td>
                            <td className="w-1/4 text-left align-top px-2 break-words">
                                <p className="font-bold mb-1">{tForLang(contractLang, 'rentContract.tenantSig')}</p>
                                <p className="border-b border-dotted border-gray-500 pb-1 mb-2 min-h-[15pt] text-blue-900 font-bold break-words">{contract.tenantSignatureName || contract.buyerSignatureName || ''}</p>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    )
}
