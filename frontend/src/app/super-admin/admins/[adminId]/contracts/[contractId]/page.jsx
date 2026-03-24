'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuthStore } from '../../../../../../lib/auth'
import { useAdminStore, useContractStore, useLanguageStore, usePropertyStore } from '../../../../../../lib/data'
import {
    ArrowLeft,
    Download,
    Printer,
    FileText,
    User,
    Phone,
    Calendar,
    Building2,
    DollarSign,
    CheckCircle2,
    AlertCircle,
    Clock
} from 'lucide-react'
import FinancialReceiptA5 from '../../../../../../components/FinancialReceiptA5'

export default function AdminContractViewPage() {
    const router = useRouter()
    const { adminId, contractId } = useParams()
    const { user } = useAuthStore()
    const { getAdminById, fetchAdmins } = useAdminStore()
    const { getContractById, fetchContracts } = useContractStore()
    const { fetchProperties } = usePropertyStore()
    const { t, language } = useLanguageStore()

    const [admin, setAdmin] = useState(null)
    const [contract, setContract] = useState(null)
    const [loading, setLoading] = useState(true)
    const [dataReady, setDataReady] = useState(false)
    const [previewTab, setPreviewTab] = useState('land') // 'land' or 'finance'
    const contractRef = useRef(null)

    // Fetch all data on mount to ensure stores are populated
    useEffect(() => {
        if (user && user.role === 'super_admin') {
            Promise.all([
                fetchAdmins(),
                fetchContracts(),
                fetchProperties()
            ]).then(() => setDataReady(true))
        }
    }, [user, fetchAdmins, fetchContracts, fetchProperties])

    useEffect(() => {
        if (!user) {
            router.push('/login')
            return
        }

        if (user.role !== 'super_admin') {
            router.push('/dashboard')
            return
        }

        if (!dataReady) return

        const adminData = getAdminById(parseInt(adminId))
        const contractData = getContractById(parseInt(contractId))

        if (!adminData || !contractData) {
            router.push(`/super-admin/admins/${adminId}`)
            return
        }

        setAdmin(adminData)
        setContract(contractData)

        // If it's only a financial receipt, default to finance tab
        if (contractData.type === 'financial_receipt') {
            setPreviewTab('finance')
        }

        setLoading(false)
    }, [user, adminId, contractId, getAdminById, getContractById, router, dataReady])

    const handleDownloadPDF = async () => {
        try {
            const html2canvas = (await import('html2canvas')).default
            const { jsPDF } = await import('jspdf')

            const element = contractRef.current
            const contractNum = contract.contractNumber || contract.id
            const sellerName = contract.sellerName || 'seller'
            const dateStr = contract.contractDate || new Date().toISOString().split('T')[0]
            const filename = `Contract_${contractNum}_${sellerName}_${dateStr}.pdf`

            const canvas = await html2canvas(element, {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff',
            })

            const isReceipt = contract.type === 'financial_receipt' || previewTab === 'finance'
            const pdf = isReceipt ? new jsPDF('l', 'mm', 'a5') : new jsPDF('p', 'mm', 'a4')
            const imgData = canvas.toDataURL('image/jpeg', 0.95)

            if (isReceipt) {
                pdf.addImage(imgData, 'JPEG', 0, 0, 210, 148)
            } else {
                pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297)
            }
            pdf.save(filename)
        } catch (error) {
            console.error('PDF generation failed:', error)
            alert(t('errors.pdfFailed'))
        }
    }

    const handlePrint = async () => {
        const element = contractRef.current
        const printWindow = window.open('', '_blank')
        const html2canvas = (await import('html2canvas')).default

        const canvas = await html2canvas(element, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
        })

        const imgData = canvas.toDataURL('image/png')
        const isReceipt = contract.type === 'financial_receipt' || previewTab === 'finance'

        printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Contract #${contract.contractNumber || contract.id}</title>
        <style>
          @page { size: A4 portrait; margin: 0; }
          * { margin:0; padding:0; box-sizing: border-box; }
          body { 
            width: 210mm; 
            height: 297mm; 
            display: flex; 
            justify-content: center; 
            align-items: center; 
            background: white; 
            padding: 1px;
          }
          img { 
            width: calc(210mm - 2px); 
            height: ${isReceipt ? 'auto' : 'calc(297mm - 2px)'}; 
            object-fit: ${isReceipt ? 'contain' : 'fill'};
            display: block; 
          }
        </style>
      </head>
      <body>
        <img src="${imgData}" />
      </body>
      </html>
    `)

        printWindow.document.close()
        printWindow.focus()
        setTimeout(() => {
            printWindow.print()
            printWindow.close()
        }, 500)
    }

    const formatDate = (dateStr) => {
        if (!dateStr) return '-'
        return new Date(dateStr).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        })
    }

    if (loading || !admin || !contract) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-12">
            {/* Top Header / Breadcrumbs */}
            <div className="bg-white border-b sticky top-0 z-20">
                <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => router.push(`/super-admin/admins/${adminId}?tab=contracts`)}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600"
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                {t('details')}
                            </h1>
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <span>{t('navigation.admins')}</span>
                                <span>&gt;</span>
                                <span className="font-medium text-primary cursor-pointer hover:underline" onClick={() => router.push(`/super-admin/admins/${adminId}`)}>{t('actions.view')}</span>
                                <span>&gt;</span>
                                <span className="font-medium text-primary cursor-pointer hover:underline" onClick={() => router.push(`/super-admin/admins/${adminId}?tab=contracts`)}>{t('navigation.contracts-archive')}</span>
                                <span>&gt;</span>
                                <span>{t('actions.details')}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={handlePrint}
                            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-xl font-bold transition-all"
                        >
                            <Printer size={18} />
                            {t('actions.print') || 'Print'}
                        </button>
                        <button
                            onClick={handleDownloadPDF}
                            className="flex items-center gap-2 px-4 py-2 bg-primary text-white hover:bg-primary/90 rounded-xl font-bold transition-all shadow-lg shadow-primary/20"
                        >
                            <Download size={18} />
                            {t('actions.download') || 'Download PDF'}
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 mt-8">
                <div className="grid grid-cols-1 lg:grid-cols-[1fr,350px] gap-8">
                    {/* Main Preview Column */}
                    <div className="space-y-6">
                        {/* Tab Switcher if has both */}
                        {contract.financeContract && (
                            <div className="bg-white p-1.5 rounded-2xl shadow-sm border flex gap-1 w-fit mx-auto lg:mx-0">
                                <button
                                    onClick={() => setPreviewTab('land')}
                                    className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${previewTab === 'land' ? 'bg-primary text-white shadow-lg' : 'text-gray-500 hover:bg-gray-50'
                                        }`}
                                >
                                    {t('contracts.step1')}
                                </button>
                                <button
                                    onClick={() => setPreviewTab('finance')}
                                    className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${previewTab === 'finance' ? 'bg-primary text-white shadow-lg' : 'text-gray-500 hover:bg-gray-50'
                                        }`}
                                >
                                    {t('contracts.step2')}
                                </button>
                            </div>
                        )}

                        {/* The Actual Document View */}
                        <div className="bg-gray-200 p-8 rounded-3xl shadow-inner overflow-x-auto min-h-[800px] flex justify-center">
                            <div ref={contractRef} className="bg-white shadow-2xl flex-shrink-0">
                                {previewTab === 'finance' ? (
                                    <div className="p-8">
                                        <FinancialReceiptA5 contract={contract.financeContract?.receipt_data || contract.financeContract || contract} />
                                    </div>
                                ) : (
                                    /* Premium UI for Step 1 - Ported from main archive */
                                    <div className="document-preview-container" style={{ width: '210mm', minHeight: '297mm', padding: '15mm', boxSizing: 'border-box' }}>
                                        {/* Copy the layout from archive page's preview */}
                                        <div className="border-[1.5pt] border-gray-800 p-0.5" style={{ minHeight: 'calc(297mm - 30mm)' }}>
                                            <div className="border-[1.5pt] border-gray-800 p-6 flex flex-col h-full bg-white relative">

                                                {/* Header */}
                                                <div className="flex justify-between items-start mb-6">
                                                    <div className="flex flex-col gap-3">
                                                        <div className="flex items-center gap-1.5 mb-2">
                                                            <span className="font-bold text-black border-2 border-black px-2 py-0.5 rounded text-lg">No.</span>
                                                            <span className="text-blue-900 border-b-2 border-dotted border-gray-600 px-4 min-w-[60pt] text-center font-black text-xl">
                                                                {contract.contractNumber || contract.id}
                                                            </span>
                                                        </div>
                                                        <div className="flex gap-4 text-xs font-bold text-black" dir={language === 'en' ? 'ltr' : 'rtl'}>
                                                            <div className="flex items-center gap-1">
                                                                <div className={`w-3.5 h-3.5 border border-black flex items-center justify-center ${contract.unitType === 'donum' ? 'bg-black' : ''}`}>
                                                                    {contract.unitType === 'donum' && <div className="w-1.5 h-1.5 bg-white" />}
                                                                </div>
                                                                <span>دونەم</span>
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <div className={`w-3.5 h-3.5 border border-black flex items-center justify-center ${contract.unitType === 'nolk' ? 'bg-black' : ''}`}>
                                                                    {contract.unitType === 'nolk' && <div className="w-1.5 h-1.5 bg-white" />}
                                                                </div>
                                                                <span>نولک</span>
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <div className={`w-3.5 h-3.5 border border-black flex items-center justify-center ${contract.unitType === 'meter' ? 'bg-black' : ''}`}>
                                                                    {contract.unitType === 'meter' && <div className="w-1.5 h-1.5 bg-white" />}
                                                                </div>
                                                                <span>مەتر</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="text-center font-black text-2xl border-2 border-black px-8 py-2">
                                                        هەڤبەستا فروتنێ
                                                    </div>

                                                    <div className="flex flex-col items-end gap-1">
                                                        <div className="flex items-center gap-1 text-sm font-bold">
                                                            <span className="text-blue-900 border-b border-gray-400 px-1 min-w-[20pt] text-center">
                                                                {contract.contractDate ? new Date(contract.contractDate).getDate() : '..'}
                                                            </span>
                                                            <span>/</span>
                                                            <span className="text-blue-900 border-b border-gray-400 px-1 min-w-[20pt] text-center">
                                                                {contract.contractDate ? new Date(contract.contractDate).getMonth() + 1 : '..'}
                                                            </span>
                                                            <span>/</span>
                                                            <span className="text-blue-900 font-black">
                                                                202{contract.contractDate ? new Date(contract.contractDate).getFullYear().toString().slice(-1) : '..'}
                                                            </span>
                                                            <span className="mr-1">: بەروار</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Main content in Kurdish */}
                                                <div className="text-right space-y-4" dir={language === 'en' ? 'ltr' : 'rtl'}>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold">فروشیار :</span>
                                                        <span className="flex-1 border-b border-dotted border-gray-500 text-blue-900 font-bold px-2">{contract.sellerName}</span>
                                                        <span className="font-bold">تەلەفون :</span>
                                                        <span className="w-40 border-b border-dotted border-gray-500 text-left text-blue-900 font-bold px-2" dir="ltr">{contract.sellerPhone}</span>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold">بکر :</span>
                                                        <span className="flex-1 border-b border-dotted border-gray-500 text-blue-900 font-bold px-2">{contract.buyerName}</span>
                                                        <span className="font-bold">تەلەفون :</span>
                                                        <span className="w-40 border-b border-dotted border-gray-500 text-left text-blue-900 font-bold px-2" dir="ltr">{contract.buyerPhone}</span>
                                                    </div>

                                                    <p className="text-gray-700 italic border-b border-gray-100 pb-2">هەردوو لا سەر ناڤی هەڤبەستی ل دیڤ ئەڤان مرجان ل خوارئ رئککەفتن</p>

                                                    <div className="space-y-3">
                                                        <p className="font-medium">1. فروشیار دوپات دکەت کو ئەڤ ئاڤاهیێ ساخلەتێن وی ل خوارێ یێ فروتیە بکری.</p>
                                                        <div className="border-2 border-black overflow-hidden">
                                                            <table className="w-full text-center border-collapse">
                                                                <thead className="bg-gray-50 border-b-2 border-black">
                                                                    <tr className="text-xs font-black">
                                                                        <th className="border-l border-black py-2">جورا ئاڤاهی</th>
                                                                        <th className="border-l border-black py-2">ژمارا خانی</th>
                                                                        <th className="border-l border-black py-2">زنجیره</th>
                                                                        <th className="border-l border-black py-2">تاخ</th>
                                                                        <th className="border-l border-black py-2">ژمارا پارچن</th>
                                                                        <th className="border-l border-black py-2">ژمارا کورتی</th>
                                                                        <th className="py-2">ناڤی کورتی</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody className="text-sm font-black text-blue-900">
                                                                    <tr>
                                                                        <td className="border-l border-black py-2.5">{contract.propertyType || '—'}</td>
                                                                        <td className="border-l border-black py-2.5" dir="ltr">{contract.houseNumber || '—'}</td>
                                                                        <td className="border-l border-black py-2.5" dir="ltr">{contract.chainNumber || '—'}</td>
                                                                        <td className="border-l border-black py-2.5">{contract.district || '—'}</td>
                                                                        <td className="border-l border-black py-2.5" dir="ltr">{contract.parcelNumber || '—'}</td>
                                                                        <td className="border-l border-black py-2.5" dir="ltr">{contract.sectorNumber || '—'}</td>
                                                                        <td className="py-2.5">{contract.sectorName || '—'}</td>
                                                                    </tr>
                                                                </tbody>
                                                            </table>
                                                        </div>

                                                        <div className="space-y-4 pt-4 text-sm leading-relaxed">
                                                            <p>2. بهایێ فروتنێ ئەو ل سەر پێک هاتین <span className="border-b border-dotted border-gray-500 font-bold px-4 text-blue-900">{contract.term2Details}</span>  بو فروشیاری <span className="border-b border-dotted border-gray-500 font-bold px-4 text-blue-900">{contract.term2Currency}</span> وەک دەسیع ژ بکری وەرگرتن.</p>
                                                            <p>3. هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی هندێ دێ سوزێ دەت کو <span className="border-b border-dotted border-gray-500 font-bold px-4 text-blue-900">{contract.term3Penalty || '0'}</span>  بدەتێ.</p>
                                                            <p>4. هەکە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری.</p>
                                                            <p>5. هەمى خويكێن فروتنێ و مەزاختنین دی دێ بو <span className="border-b border-dotted border-gray-500 font-bold px-4 text-blue-900">{contract.term5Details}</span> كه‌ڤن .</p>
                                                            <p>7. هه‌ر دوو لا دێ سوزێ ده‌ن كو هه‌ر ئيك ژ وان ده‌لالين ب رێژا <span className="border-b border-dotted border-gray-500 font-bold px-2 text-blue-900" dir="ltr">{contract.commissionPercent || '1'}%</span> بدەتە ده‌لالى.</p>
                                                            <div className="flex gap-10">
                                                                <p>8. ژڤانێ ڤالاکرنا خانی بەر : <span className="border-b border-dotted border-gray-500 font-bold px-4 text-blue-900">{formatDate(contract.vacateDate)}</span></p>
                                                                <p>9. کریا هەيڤانه : <span className="border-b border-dotted border-gray-500 font-bold px-4 text-blue-900">${contract.witnessDetails || '0'}</span></p>
                                                            </div>
                                                        </div>

                                                        {contract.notes && (
                                                            <div className="mt-6 p-4 border border-gray-300 rounded bg-gray-50/50">
                                                                <div className="font-bold mb-2">{t('contracts.template.noteLabel')}</div>
                                                                <div className="text-blue-900 font-bold whitespace-pre-wrap">{contract.notes}</div>
                                                            </div>
                                                        )}

                                                        <div className="grid grid-cols-4 gap-4 mt-12 pt-12 text-center text-xs font-black">
                                                            <div className="space-y-12">
                                                                <p>ناڤ و نیمزا فروشیاری</p>
                                                                <p className="border-b border-dotted border-black px-2 pb-1 text-blue-900">{contract.sellerSignatureName}</p>
                                                            </div>
                                                            <div className="space-y-12">
                                                                <p>ناڤ و نیمزا شاهید 1</p>
                                                                <p className="border-b border-dotted border-black px-2 pb-1 text-blue-900">{contract.witness1 || '..........'}</p>
                                                            </div>
                                                            <div className="space-y-12">
                                                                <p>ناڤ و نیمزا شاهید 2</p>
                                                                <p className="border-b border-dotted border-black px-2 pb-1 text-blue-900">{contract.witness2 || '..........'}</p>
                                                            </div>
                                                            <div className="space-y-12">
                                                                <p>ناڤ و نیمزا بکری</p>
                                                                <p className="border-b border-dotted border-black px-2 pb-1 text-blue-900">{contract.buyerSignatureName}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Sidebar Column */}
                    <div className="space-y-6">
                        <div className="bg-white rounded-3xl shadow-lg p-6 border">
                            <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                                <FileText className="text-primary" size={20} />
                                {t('contracts.metadata')}
                            </h3>

                            <div className="space-y-4">
                                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                    <p className="text-xs text-gray-500 font-medium mb-1">{t('contracts.createdBy')}</p>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
                                            {admin.name[0].toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-900">{admin.name}</p>
                                            <p className="text-xs text-gray-500">{admin.email}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                        <p className="text-xs text-gray-500 font-medium mb-1">{t('property.status') || 'Status'}</p>
                                        {contract.status === 'hidden' ? (
                                            <span className="text-xs font-black text-red-600 uppercase flex items-center gap-1">
                                                <AlertCircle size={12} /> {t('listings.hidden')}
                                            </span>
                                        ) : (
                                            <span className="text-xs font-black text-emerald-600 uppercase flex items-center gap-1">
                                                <CheckCircle2 size={12} /> {t('status.active')}
                                            </span>
                                        )}
                                    </div>
                                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                        <p className="text-xs text-gray-500 font-medium mb-1">{t('contracts.progress')}</p>
                                        {contract.financeContract ? (
                                            <span className="text-xs font-black text-emerald-600 uppercase">{t('contracts.completed')}</span>
                                        ) : (
                                            <span className="text-xs font-black text-amber-600 uppercase">{t('contracts.pending')}</span>
                                        )}
                                    </div>
                                </div>

                                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                    <p className="text-xs text-gray-500 font-medium mb-1">{t('contracts.totalValue') || 'Contract Value'}</p>
                                    <p className="text-2xl font-black text-gray-900">
                                        ${parseFloat(contract.salePrice || 0).toLocaleString()}
                                    </p>
                                </div>

                                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                    <p className="text-xs text-gray-500 font-medium mb-1">{t('contracts.systemLogs')}</p>
                                    <div className="space-y-3 mt-3">
                                        <div className="flex items-start gap-2">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5" />
                                            <div className="text-[11px]">
                                                <p className="font-bold text-gray-700">{t('contracts.generated')}</p>
                                                <p className="text-gray-400">{new Date(contract.createdAt || contract.contractDate).toLocaleString()}</p>
                                            </div>
                                        </div>
                                        {contract.financeContract && (
                                            <div className="flex items-start gap-2">
                                                <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5" />
                                                <div className="text-[11px]">
                                                    <p className="font-bold text-gray-700">{t('contracts.financeAdded')}</p>
                                                    <p className="text-gray-400">{t('contracts.step2Complete')}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-indigo-600 rounded-3xl shadow-lg p-6 text-white overflow-hidden relative group">
                            <div className="relative z-10">
                                <h4 className="font-black text-lg mb-2">{t('contracts.readOnlyNotice')}</h4>
                                <p className="text-indigo-100 text-sm leading-relaxed">
                                    {t('contracts.readOnlyDesc')}
                                </p>
                            </div>
                            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform">
                                <FileText size={120} />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
