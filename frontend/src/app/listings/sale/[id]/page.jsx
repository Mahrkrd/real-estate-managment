'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuthStore } from '../../../../lib/auth'
import { usePropertyStore, useContractStore } from '../../../../lib/data'
import { 
  ArrowLeft, 
  Printer, 
  CheckCircle2,
  Building2,
  Phone,
  User,
  Hash,
  DollarSign,
  FileText,
  MapPin,
  Bed,
  Bath,
  Square,
  Download,
  Save,
  ImagePlus,
  X
} from 'lucide-react'

export default function SaleContractPage() {
  const router = useRouter()
  const params = useParams()
  const propertyId = params.id
  const contractRef = useRef(null)
  
  const { user } = useAuthStore()
  const { getPropertyById, archiveProperty } = usePropertyStore()
  const { addContract } = useContractStore()
  
  const [property, setProperty] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [companyLogo, setCompanyLogo] = useState(null)
  const [savedContract, setSavedContract] = useState(null)
  
  const [contractData, setContractData] = useState({
    // Company Info
    companyName: 'ناڤئ مەکتەبئ داخلبلکە',
    companyOwner: 'ناڤئ خو داخلبکە',
    companyPhone1: '',
    companyPhone2: '',
    companyManager: 'ناڤئ رئڤەبەری',  // Manager/Representative
    companyAddress: 'ناڤ و نیشان',
    
    // Contract Info
    contractNumber: '',
    contractDate: new Date().toISOString().split('T')[0],
    
    // Seller Info
    sellerName: '',
    sellerPhone: '',
    
    // Buyer Info
    buyerName: '',
    buyerPhone: '',
    
    // Property Details
    propertyType: 'House',
    houseNumber: '',
    sectorNumber: '',
    sectorName: '',
    parcelNumber: '',
    registrationNumber: '',
    areaDonum: '',
    areaMeter: '',
    chainNumber: '',
    district: '',
    unitType: 'meter',
    
    // Sale Info
    salePrice: '',
    paidAmount: '',
    remainingAmount: '',
    paymentDeadline: '',
    vacateDate: '',
    
    // Additional Terms
    notes: '',
    
    // Contract Term Fields
    term3Penalty: '',       // Term 3 - penalty amount if seller backs out
    guarantor: '',           // Term 4 - کەفل
    commissionPercent: '',   // Term 7 - commission percentage
    brokerName: '',          // Term 7 - broker/agent name
    witnessDetails: '',      // Term 9 - witness info
    term2Details: '',        // Term 2 - sale price agreement details (first input)
    term2Currency: '',       // Term 2 - currency type (second input - وەڵت دەسیج)
    term5Details: '',        // Term 5 - selling costs details
    
    // Signature Names
    sellerSignatureName: '', // Seller's full name for signature
    buyerSignatureName: ''   // Buyer's full name for signature
  })

  useEffect(() => {
    if (propertyId) {
      const numId = parseInt(propertyId, 10)
      const prop = getPropertyById(numId)
      if (prop) {
        setProperty(prop)
        setNotFound(false)
        setContractData(prev => ({
          ...prev,
          contractNumber: `${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`,
          sellerName: prop.ownerName || '',
          sellerPhone: prop.ownerPhone || '',
          propertyType: prop.type || 'House',
          houseNumber: prop.areaNumber || '',
          sectorName: prop.city || '',
          areaMeter: prop.area?.toString() || '',
          salePrice: prop.price?.toString() || ''
        }))
      } else {
        setNotFound(true)
      }
    }
  }, [propertyId, getPropertyById])

  const handleInputChange = (field, value) => {
    setContractData(prev => {
      const newData = { ...prev, [field]: value }
      
      // Auto-calculate remaining amount
      if (field === 'salePrice' || field === 'paidAmount') {
        const sale = parseFloat(field === 'salePrice' ? value : newData.salePrice) || 0
        const paid = parseFloat(field === 'paidAmount' ? value : newData.paidAmount) || 0
        newData.remainingAmount = Math.max(0, sale - paid).toString()
      }
      
      return newData
    })
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setCompanyLogo(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handlePrint = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const element = contractRef.current

      // Temporarily apply print-safe styles so capture matches A4 print
      const prevInline = {
        fontSize: element.style.fontSize,
        lineHeight: element.style.lineHeight,
        fontWeight: element.style.fontWeight,
        width: element.style.width,
        height: element.style.height,
        fontFamily: element.style.fontFamily,
      }
      element.style.fontFamily = "Aptos, 'Segoe UI', Arial, sans-serif"
      element.style.fontSize = '18px'
      element.style.lineHeight = '1.6'
      element.style.width = '210mm'
      element.style.height = '297mm'

      // Capture front page as image
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        scrollY: 0,
        scrollX: 0,
        backgroundColor: '#ffffff',
      })

      // restore inline styles
      element.style.fontSize = prevInline.fontSize || ''
      element.style.lineHeight = prevInline.lineHeight || ''
      element.style.fontWeight = prevInline.fontWeight || ''
      element.style.width = prevInline.width || ''
      element.style.height = prevInline.height || ''
      element.style.fontFamily = prevInline.fontFamily || ''

      const imgData = canvas.toDataURL('image/png')

      // Back page HTML (styled for A4) - larger friendly typography and RTL support
      const backHtml = `
        <div style="box-sizing:border-box;width:210mm;padding:10mm;font-family:Aptos, 'Segoe UI', Arial, sans-serif;color:#0f172a;">
          <h2 style="text-align:right;margin-bottom:8px;">تیبینی / Notes</h2>
          <div class="notes" style="direction:rtl;text-align:right;font-size:16px;line-height:1.5;">
            تیبینی :هەر ژ روژا ئیمزاکرنا هەڤبەست پئتڤیە هەردولا مامەلەتا خانی د (15) روژادا ب دوماھی بینن، بەروڤاژی وئ نڤیسیگە نەیا بەریسیاره.<br/><br/>
            <strong>بهای:</strong> $34,534,555,555,555,550<br/>
            <strong>دراو:</strong> $546<br/>
            <strong>ماوە:</strong> $34,534,555,555,555,010<br/>
            <strong>دوماهی:</strong> 12/02/2026<br/><br/>
            تیبینی : fghfghfh fhfgh fghf h fghhgfg hfhgf<br/><br/>
            <strong>ناڤ ونیمزا فروشیاری</strong><br/>hfgh<br/>دیدەڤان<br/><br/>
            <strong>ناڤ ونیمزا بکری</strong><br/>hfghfg<br/>دیدەڤان<br/>
          </div>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:12px 0;"/>

          <div style="font-size:18px;line-height:1.6;direction:rtl;text-align:right;">
            ـ هەردوو لا سەر ناڤی هەڤبەستی ل دیڤ ئەڤان مرجان ل خوارئ رئککەفتن<br/><br/>
            1. فروشیار دوپات دکەت کو ئەڤ ئاڤاهیێ ساخلەتێن وی ل خوارێ یێ فروتیە بکری.<br/><br/>
            <strong style="font-weight:700;">جورا ئاڤاهی</strong>    <strong style="font-weight:700;">ژمارا خانی</strong>    <strong style="font-weight:700;">زنجیره</strong>    <strong style="font-weight:700;">تاخ</strong>    <strong style="font-weight:700;">ژمارا پارچن</strong>    <strong style="font-weight:700;">ژمارا کورتی</strong>    <strong style="font-weight:700;">ناڤی کورتی</strong><br/>
            Villa    A-1001    546    54654    5466    546    Downtown Duhok<br/><br/>
            2. بهایێ فروتنێ ئەو ل سەر پێک هاتین 546 دینار و فروشیاری 546 وەک دەسیع<br/><br/>
            ژ بکری وەرگرتن و پشتی مامەلەت و راپورت ل تاپویێ ب دوماهیک دهێن دێ پارچن وەرگریت .<br/><br/>
            3. هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی هندێ دێ سوزێ دەت کو 546 دینارا بدەتێ و پێتڤی چ هوژداریێن فەرمی نینە .<br/><br/>
            4. هە کە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری ئەوژی پشتی مامەلەت و راپورت ل فەرمانگەها<br/>
            تاپویێ ب دوماهیک دهێن و هەکە ژ کرینێ یان هەقی لێڤەبو دێ سوزێ دەت 546 دینارا بدەتە فروشیاری و پێتڤی چ<br/>
            هوژداریێن فەرمی نینە داخازا دسبعی بکەت<br/><br/>
            5. هەمى خويكێن فروتنێ و مەزاختنین دی دێ بو 546 كه‌ڤن .<br/>
            6. باجین وەرگرتن و ژێک جوداکرن و راستکرنێ و خويکا ملكى دێ ل سه‌ر فروشيارى بن .<br/>
            7. هه‌ر دوو لا دێ سوزێ ده‌ن كو هه‌ر ئيك ژ وان ده‌لالين ب رێژا 54654 ژ سه‌دێ ب ده‌ته‌ ده‌لالى 654 يێ كو<br/>
            <br/><br/>
            تیبینی :هەر ژ روژا ئیمزاکرنا هەڤبەست پئتڤیە هەردولا مامەلەتا خانی د (15) روژادا ب دوماھی بینن، بەروڤاژی وئ نڤیسیگە
          </div>
        </div>
      `

      const printWindow = window.open('', '_blank')

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="UTF-8">
            <title>هەڤبەستا فروتنێ</title>
            <style>
              * { margin: 0; padding: 0; box-sizing: border-box; }
              @page { size: A4; margin: 0; }
              html, body { width: 210mm; }
              body { background: #fff; }
              img { display: block; width: 210mm; height: 297mm; object-fit: fill; }
              .page { width: 210mm; height: 297mm; page-break-after: always; }
              .page { font-family: Aptos, 'Segoe UI', Arial, sans-serif; font-size: 18px; line-height:1.6; }
              .back { width:210mm; min-height:297mm; padding:10mm; box-sizing:border-box; direction:rtl; }
              h1,h2,h3 { font-weight:700; margin:0 0 .5rem 0; }
              h1 { font-size:24px; }
              h2 { font-size:22px; }
              h3 { font-size:20px; }
              .notes { font-size:16px; }
              .signature { font-size:18px; font-weight:700; }
            </style>
          </head>
          <body>
            <div class="page"><img src="${imgData}" /></div>
            <div class="back">${backHtml}</div>
          </body>
        </html>
      `)

      printWindow.document.close()
      printWindow.focus()

      setTimeout(() => {
        printWindow.print()
        printWindow.close()
      }, 700)
    } catch (error) {
      console.error('Print failed:', error)
    }
  }

  const handleDownloadPDF = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default
      const { jsPDF } = await import('jspdf')
      
      const element = contractRef.current
      const contractNum = contractData.contractNumber || 'contract'
      const sellerName = contractData.sellerName || 'seller'
      const dateStr = contractData.contractDate || new Date().toISOString().split('T')[0]
      const filename = `Contract_${contractNum}_${sellerName}_${dateStr}.pdf`
      
      // Capture front page (apply temporary print-safe inline styles)
      const prevInline = {
        fontSize: element.style.fontSize,
        lineHeight: element.style.lineHeight,
        fontWeight: element.style.fontWeight,
        width: element.style.width,
        height: element.style.height,
        fontFamily: element.style.fontFamily,
      }
      element.style.fontFamily = "Aptos, 'Segoe UI', Arial, sans-serif"
      element.style.fontSize = '18px'
      element.style.lineHeight = '1.6'
      element.style.width = '210mm'
      element.style.height = '297mm'

      const canvasFront = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        scrollY: 0,
        scrollX: 0,
        backgroundColor: '#ffffff',
      })

      // restore inline styles
      element.style.fontSize = prevInline.fontSize || ''
      element.style.lineHeight = prevInline.lineHeight || ''
      element.style.fontWeight = prevInline.fontWeight || ''
      element.style.width = prevInline.width || ''
      element.style.height = prevInline.height || ''
      element.style.fontFamily = prevInline.fontFamily || ''

      const imgFront = canvasFront.toDataURL('image/jpeg', 0.95)

      // Create temporary back page element off-screen, render and capture it
      const backHtml = document.createElement('div')
      backHtml.style.position = 'fixed'
      backHtml.style.left = '-10000px'
      backHtml.style.top = '0'
      backHtml.style.width = '210mm'
      backHtml.style.height = '297mm'
      backHtml.style.padding = '10mm'                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   
      backHtml.style.boxSizing = 'border-box'
      backHtml.style.background = '#ffffff'
      backHtml.innerHTML = `
        <div style="font-family:Aptos, 'Segoe UI', Arial, sans-serif;color:#0f172a;direction:rtl;font-size:18px;line-height:1.6">
          <h2 style="text-align:right;margin-bottom:8px;">تیبینی / Notes</h2>
          <div class="notes" style="font-size:16px;direction:rtl;text-align:right;line-height:1.5;">
            تیبینی :هەر ژ روژا ئیمزاکرنا هەڤبەست پئتڤیە هەردولا مامەلەتا خانی د (15) روژادا ب دوماھی بینن، بەروڤاژی وئ نڤیسیگە نەیا بەریسیاره.<br/><br/>    
            <strong>بهای:</strong> $34,534,555,555,555,550<br/>
            <strong>دراو:</strong> $546<br/>
            <strong>ماوە:</strong> $34,534,555,555,555,010<br/>
            <strong>دوماہی:</strong> 12/02/2026<br/><br/>
            تیبینی : fghfghfh fhfgh fghf h fghhgfg hfhgf<br/><br/>
            <strong>ناڤ ونیمزا فروشیاری</strong><br/>hfgh<br/>دیدەڤان<br/><br/>
            <strong>ناڤ ونیمزا بکری</strong><br/>hfghfg<br/>دیدەڤان<br/>
          </div>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:12px 0;"/>

          <div style="font-size:18px;line-height:1.6;direction:rtl;text-align:right;">
            ـ هەردوو لا سەر ناڤی هەڤبەستی ل دیڤ ئەڤان مرجان ل خوارئ رئککەفتن<br/><br/>
            1. فروشیار دوپات دکەت کو ئەڤ ئاڤاهیێ ساخلەتێن وی ل خوارێ یێ فروتیە بکری.<br/><br/>
            <strong style="font-weight:700;">جورا ئاڤاهی</strong>    <strong style="font-weight:700;">ژمارا خانی</strong>    <strong style="font-weight:700;">زنجیره</strong>    <strong style="font-weight:700;">تاخ</strong>    <strong style="font-weight:700;">ژمارا پارچن</strong>    <strong style="font-weight:700;">ژمارا کورتی</strong>    <strong style="font-weight:700;">ناڤی کورتی</strong><br/>
            Villa    A-1001    546    54654    5466    546    Downtown Duhok<br/><br/>
            2. بهایێ فروتنێ ئەو ل سەر پێک هاتین 546 دینار و فروشیاری 546 وەک دەسیع<br/><br/>
            ژ بکری وەرگرتن و پشتی مامەلەت و راپورت ل تاپویێ ب دوماهیک دهێن دێ پارچن وەرگریت .<br/><br/>
            3. هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی هندێ دێ سوزێ دەت کو 546 دینارا بدەتێ و پێتڤی چ هوژداریێن فەرمی نینە .<br/><br/>
            4. هە کە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری ئەوژی پشتی مامەلەت و راپورت ل فەرمانگەها<br/>
            تاپویێ ب دوماهیک دهێن و هەکە ژ کرینێ یان هەقی لێڤەبو دێ سوزێ دەت 546 دینارا بدەتە فروشیاری و پێتڤی چ<br/>
            هوژداریێن فەرمی نینە داخازا دسبعی بکەت<br/><br/>
            5. هەمى خويكێن فروتنێ و مەزاختنین دی دێ بو 546 كه‌ڤن .<br/>
            6. باجین وەرگرتن و ژێک جوداکرن و راستکرنێ و خويکا ملكى دێ ل سه‌ر فروشيارى بن .<br/>
            7. هه‌ر دوو لا دێ سوزێ ده‌ن كو هه‌ر ئيك ژ وان ده‌لالين ب رێژا 54654 ژ سه‌دێ ب ده‌ته‌ ده‌لالى 654 يێ كو<br/>
            <br/><br/>
            تیبینی :هەر ژ روژا ئیمزاکرنا هەڤبەست پئتڤیە هەردولا مامەلەتا خانی د (15) روژادا ب دوماھی بینن، بەروڤاژی وئ نڤیسیگە
          </div>
        </div>
      `

      document.body.appendChild(backHtml)
      const canvasBack = await html2canvas(backHtml, { scale: 2, useCORS: true, letterRendering: true, backgroundColor: '#ffffff' })
      document.body.removeChild(backHtml)

      // Create PDF; handle multi-page back content by slicing the back canvas if needed
      const pdf = new jsPDF('p', 'mm', 'a4')
      pdf.addImage(canvasFront.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297)

      // Prepare back canvas slicing
      const pageWidthPx = canvasBack.width
      const pageHeightPx = Math.round(canvasBack.width * (297 / 210))

      if (canvasBack.height <= pageHeightPx) {
        // single back page
        const imgBack = canvasBack.toDataURL('image/jpeg', 0.95)
        pdf.addPage()
        pdf.addImage(imgBack, 'JPEG', 0, 0, 210, 297)
      } else {
        // multiple back pages: slice vertically
        let y = 0
        while (y < canvasBack.height) {
          const sliceHeight = Math.min(pageHeightPx, canvasBack.height - y)
          const tmpCanvas = document.createElement('canvas')
          tmpCanvas.width = pageWidthPx
          tmpCanvas.height = sliceHeight
          const tctx = tmpCanvas.getContext('2d')
          tctx.drawImage(canvasBack, 0, y, pageWidthPx, sliceHeight, 0, 0, pageWidthPx, sliceHeight)
          const imgPart = tmpCanvas.toDataURL('image/jpeg', 0.95)
          const imgHeightMm = (sliceHeight * 210) / pageWidthPx
          pdf.addPage()
          pdf.addImage(imgPart, 'JPEG', 0, 0, 210, imgHeightMm)
          y += sliceHeight
        }
      }

      pdf.save(filename)
    } catch (error) {
      console.error('PDF generation failed:', error)
      alert('PDF نەچووە - تکایە دووبارە هەوڵبدە.')
    }
  }

  const handleSubmit = () => {
    if (!contractData.buyerName || !contractData.buyerPhone || !contractData.salePrice) {
      alert('هیڤیە هەمی خانێن پێتڤی پڕ بکە')
      return
    }

    setIsSubmitting(true)
    
    // Archive the property with sale info
    const numId = parseInt(propertyId, 10)
    archiveProperty(
      numId,
      contractData.buyerName,
      contractData.buyerPhone,
      contractData.salePrice
    )
    
    // Save contract to contract archive
    const saved = addContract({
      // Contract Info
      contractNumber: contractData.contractNumber,
      contractDate: contractData.contractDate,
      
      // Seller Info
      sellerName: contractData.sellerName,
      sellerPhone: contractData.sellerPhone,
      
      // Buyer Info
      buyerName: contractData.buyerName,
      buyerPhone: contractData.buyerPhone,
      
      // Property Info
      propertyId: numId,
      propertyTitle: property?.title || '',
      propertyType: contractData.propertyType,
      houseNumber: contractData.houseNumber,
      sectorNumber: contractData.sectorNumber,
      sectorName: contractData.sectorName,
      parcelNumber: contractData.parcelNumber,
      chainNumber: contractData.chainNumber,
      district: contractData.district,
      areaMeter: contractData.areaMeter,
      unitType: contractData.unitType,
      
      // Payment Info
      salePrice: contractData.salePrice,
      paidAmount: contractData.paidAmount,
      remainingAmount: contractData.remainingAmount,
      paymentDeadline: contractData.paymentDeadline,
      vacateDate: contractData.vacateDate,
      
      // Contract Terms
      term3Penalty: contractData.term3Penalty,
      guarantor: contractData.guarantor,
      commissionPercent: contractData.commissionPercent,
      brokerName: contractData.brokerName,
      witnessDetails: contractData.witnessDetails,
      term2Details: contractData.term2Details,
      term2Currency: contractData.term2Currency,
      term5Details: contractData.term5Details,
      
      // Company Info
      companyName: contractData.companyName,
      companyOwner: contractData.companyOwner,
      companyPhone1: contractData.companyPhone1,
      companyPhone2: contractData.companyPhone2,
      companyManager: contractData.companyManager,
      companyAddress: contractData.companyAddress,
      companyLogo: companyLogo,
      
      // Signature Names
      sellerSignatureName: contractData.sellerSignatureName,
      buyerSignatureName: contractData.buyerSignatureName,
      
      // Notes
      notes: contractData.notes
    }, user?.id)

    // keep saved contract
    setSavedContract(saved)

    // If contract linked to client, navigate to client's A4 contracts page for printing
    try {
      if (saved && saved.clientId) {
        router.push(`/clients/${saved.clientId}/contracts/a4?autoprint=1`)
        return
      }
    } catch (e) {
      // ignore navigation errors
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '___________'
    const date = new Date(dateStr)
    return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`
  }

  const formatCurrency = (amount) => {
    if (!amount) return '___________'
    return Number(amount).toLocaleString()
  }

  const isFormValid = contractData.buyerName && 
                       contractData.buyerPhone && 
                       contractData.salePrice && 
                       contractData.paidAmount


  if (notFound) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-red-100 rounded-full">
            <FileText className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">مولک نەهاتە دیتن</h3>
          <p className="text-gray-500 mb-4">ئەو مولکێ تە لێ دگەری نەما یان هاتیە ژێبرن.</p>
          <button
            onClick={() => router.push('/listings')}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            زڤرین بۆ لیستا مولکان
          </button>
        </div>
      </div>
    )
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-gray-600">بارکرنا مولکی...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => router.back()} 
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  هەڤبەستا فروتنێ
                </h1>
                <p className="text-emerald-100 text-sm">
                  {property.title} • ${property.price?.toLocaleString()}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={handleDownloadPDF}
                disabled={!isFormValid}
                className="px-3 sm:px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                title="داگرتنا PDF"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">PDF</span>
              </button>
              <button
                onClick={handlePrint}
                disabled={!isFormValid}
                className="px-3 sm:px-4 py-2 border border-white/30 text-white rounded-lg hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                title="چاپکرنا هەڤبەستێ"
              >
                <Printer className="w-4 h-4" />
                <span className="hidden sm:inline">چاپ</span>
              </button>
              <button
                onClick={handleSubmit}
                disabled={!isFormValid || isSubmitting}
                className="px-4 sm:px-5 py-2 bg-white text-emerald-700 rounded-lg hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting ? 'خەریکە...' : 'تەمامکرنا فروتنێ'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Split Layout */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Left Side - Form */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-5 flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                Contract Details
              </h2>

              {/* Property Preview Card */}
              <div className="bg-gray-50 rounded-xl p-4 mb-6 flex gap-4">
                {property.images?.[0] && (
                  <img 
                    src={property.images[0]} 
                    alt={property.title}
                    className="w-20 h-20 rounded-lg object-cover"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 truncate">{property.title}</h3>
                  <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                    <MapPin size={12} />
                    <span>{property.city}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
                    <span className="flex items-center gap-1"><Bed size={12} /> {property.bedrooms}</span>
                    <span className="flex items-center gap-1"><Bath size={12} /> {property.bathrooms}</span>
                    <span className="flex items-center gap-1"><Square size={12} /> {property.area}m²</span>
                  </div>
                </div>
              </div>

              {/* Contract Info */}
              <div className="space-y-5">
                {/* Company Info */}
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-4 border border-emerald-100">
                  <h4 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    زانیاریێن نڤیسینگەهێ
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ناڤێ نڤیسینگەهێ</label>
                      <input
                        type="text"
                        value={contractData.companyName}
                        onChange={(e) => handleInputChange('companyName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                        dir="rtl"
                        placeholder="نڤیسینگەها مکتب"
                      />
                    </div>
                    {/* companyOwner removed per request */}
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">تەلەفون 1</label>
                      <input
                        type="tel"
                        value={contractData.companyPhone1}
                        onChange={(e) => handleInputChange('companyPhone1', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                        placeholder="0751 744 7374"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">تەلەفون 2</label>
                      <input
                        type="tel"
                        value={contractData.companyPhone2}
                        onChange={(e) => handleInputChange('companyPhone2', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                        placeholder="0750 429 5601"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1">رێڤەبەر / نوێنەر</label>
                      <input
                        type="text"
                        value={contractData.companyManager}
                        onChange={(e) => handleInputChange('companyManager', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                        dir="rtl"
                        placeholder="ئەنس برواری"
                      />
                    </div>
                    <div className="sm:col-span-2">
                       <label className="block text-xs font-medium text-gray-600 mb-1">ناڤونیشان</label>
                       <input
                         type="text"
                         value={contractData.companyAddress}
                         onChange={(e) => handleInputChange('companyAddress', e.target.value)}
                         className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm text-right"
                         dir="rtl"
                         placeholder="دەهوك - قەسارا"
                       />
                    </div>
                    {/* Logo Upload */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1">لۆگۆی مەکتەب</label>
                      {companyLogo ? (
                        <div className="flex items-center gap-3">
                          <img src={companyLogo} alt="Logo" className="w-16 h-16 object-contain rounded-lg border border-gray-200" />
                          <button
                            type="button"
                            onClick={() => setCompanyLogo(null)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="لابردن"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex items-center justify-center gap-2 w-full px-3 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/30 transition-colors">
                          <ImagePlus className="w-5 h-5 text-gray-400" />
                          <span className="text-sm text-gray-500">لۆگۆ هەلبژێرە</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">ژمارا هەڤبەستێ</label>
                    <input
                      type="text"
                      value={contractData.contractNumber}
                      onChange={(e) => handleInputChange('contractNumber', e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">رێکەفت</label>
                    <input
                      type="date"
                      value={contractData.contractDate}
                      onChange={(e) => handleInputChange('contractDate', e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all text-sm"
                    />
                  </div>
                </div>

                {/* Seller */}
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                  <h4 className="text-sm font-semibold text-blue-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    فروشیار
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ناڤ *</label>
                      <input
                        type="text"
                        value={contractData.sellerName}
                        onChange={(e) => handleInputChange('sellerName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm"
                        placeholder="ناڤێ فروشیاری"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">تەلەفون</label>
                      <input
                        type="tel"
                        value={contractData.sellerPhone}
                        onChange={(e) => handleInputChange('sellerPhone', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm"
                        placeholder="+964 750 000 0000"
                      />
                    </div>
                  </div>
                </div>

                {/* Buyer */}
                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                  <h4 className="text-sm font-semibold text-emerald-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    بکر (کڕیار) *
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ناڤ *</label>
                      <input
                        type="text"
                        value={contractData.buyerName}
                        onChange={(e) => handleInputChange('buyerName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                        placeholder="ناڤێ بکری"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">تەلەفون *</label>
                      <input
                        type="tel"
                        value={contractData.buyerPhone}
                        onChange={(e) => handleInputChange('buyerPhone', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none bg-white text-sm"
                        placeholder="+964 750 000 0000"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Property Details */}
                <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                  <h4 className="text-sm font-semibold text-amber-700 mb-3 flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    زانیاریێن مولکی
                  </h4>
                  
                  {/* Unit Type Selection */}
                  <div className="flex gap-4 mb-4 bg-white p-3 rounded-lg border border-amber-200">
                    <label className="text-sm font-medium text-gray-700">جۆرێ یەکێ:</label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="unitType"
                        value="donum"
                        checked={contractData.unitType === 'donum'}
                        onChange={(e) => handleInputChange('unitType', e.target.value)}
                        className="w-4 h-4 text-amber-600"
                      />
                      <span className="text-sm">دونەم</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="unitType"
                        value="nolk"
                        checked={contractData.unitType === 'nolk'}
                        onChange={(e) => handleInputChange('unitType', e.target.value)}
                        className="w-4 h-4 text-amber-600"
                      />
                      <span className="text-sm">نولک</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="unitType"
                        value="meter"
                        checked={contractData.unitType === 'meter'}
                        onChange={(e) => handleInputChange('unitType', e.target.value)}
                        className="w-4 h-4 text-amber-600"
                      />
                      <span className="text-sm">مەتر</span>
                    </label>
                  </div>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">جور (جۆری)</label>
                      <select
                        value={contractData.propertyType}
                        onChange={(e) => handleInputChange('propertyType', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none bg-white text-sm"
                      >
                        <option value="House">خانی</option>
                        <option value="Villa">ڤێلا</option>
                        <option value="Building">ئاڤاهی</option>
                        <option value="Land">ئەرد</option>
                        <option value="Apartment">شووقە</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ژ. خانی</label>
                      <input
                        type="text"
                        value={contractData.houseNumber}
                        onChange={(e) => handleInputChange('houseNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ژ. زنجیرە</label>
                      <input
                        type="text"
                        value={contractData.chainNumber}
                        onChange={(e) => handleInputChange('chainNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">تاخ (گەڕەک)</label>
                      <input
                        type="text"
                        value={contractData.district}
                        onChange={(e) => handleInputChange('district', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ژ. پارچە</label>
                      <input
                        type="text"
                        value={contractData.parcelNumber}
                        onChange={(e) => handleInputChange('parcelNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ژ. کەرت</label>
                      <input
                        type="text"
                        value={contractData.sectorNumber}
                        onChange={(e) => handleInputChange('sectorNumber', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ناڤێ کەرتی</label>
                      <input
                        type="text"
                        value={contractData.sectorName}
                        onChange={(e) => handleInputChange('sectorName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Payment Details */}
                <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                  <h4 className="text-sm font-semibold text-purple-700 mb-3 flex items-center gap-2">
                    <DollarSign className="w-4 h-4" />
                    دان (زانیاریێن پارەی)
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">بهایێ فروتنێ ($) *</label>
                      <input
                        type="number"
                        value={contractData.salePrice}
                        onChange={(e) => handleInputChange('salePrice', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">کوژمێ داین ($) *</label>
                      <input
                        type="number"
                        value={contractData.paidAmount}
                        onChange={(e) => handleInputChange('paidAmount', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none bg-white text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">کوژمێ ماین ($)</label>
                      <input
                        type="number"
                        value={contractData.remainingAmount}
                        readOnly
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-100 text-gray-600 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">دوماهیک ژڤانێ دانی</label>
                      <input
                        type="date"
                        value={contractData.paymentDeadline}
                        onChange={(e) => handleInputChange('paymentDeadline', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                      />
                    </div>
                  </div>
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-gray-600 mb-1">ژڤانێ چۆلکرنێ</label>
                    <input
                      type="date"
                      value={contractData.vacateDate}
                      onChange={(e) => handleInputChange('vacateDate', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white text-sm"
                    />
                  </div>
                </div>

                {/* Contract Term Fields - For dotted lines in contract */}
                <div className="bg-rose-50 rounded-xl p-4 border border-rose-100">
                  <h4 className="text-sm font-semibold text-rose-700 mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    مەرجێن هەڤبەستێ
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 2 - بهای لسەر پئکیاتین</label>
                      <input
                        type="text"
                        value={contractData.term2Details}
                        onChange={(e) => handleInputChange('term2Details', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="ئەو ل سەر پێک هاتین..."
                        dir="rtl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 2 - بهای لسەر پئکهاتەن وەک دەسیع بو فروشیاری</label>
                      <input
                        type="text"
                        value={contractData.term2Currency}
                        onChange={(e) => handleInputChange('term2Currency', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="دۆلار، دینار..."
                        dir="rtl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">  مەرجێ 3 - کوژمێ سزایێ بو فروشیاری</label>
                      <input
                        type="text"
                        value={contractData.term3Penalty}
                        onChange={(e) => handleInputChange('term3Penalty', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="کوژمی دراڤ بۆ سزا..."
                        dir="rtl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 5 - خويكێن فروتنێ و مەزاختی</label>
                      <input
                        type="text"
                        value={contractData.term5Details}
                        onChange={(e) => handleInputChange('term5Details', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="و مەزاختنێن دی دێ بۆ..."
                        dir="rtl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 4 - کوژمێ سزایێ بو بکری</label>
                      <input
                        type="text"
                        value={contractData.guarantor}
                        onChange={(e) => handleInputChange('guarantor', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="ناڤێ کەفیلی..."
                        dir="rtl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 7 - رێژا دەلالیێ</label>
                      <input
                        type="text"
                        value={contractData.commissionPercent}
                        onChange={(e) => handleInputChange('commissionPercent', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="بۆ نموونە 2%"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 7 - ناڤێ دەلالی</label>
                      <input
                        type="text"
                        value={contractData.brokerName}
                        onChange={(e) => handleInputChange('brokerName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="ناڤێ دەلالی..."
                        dir="rtl"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1">مەرجێ 9 - کریا هەیڤانە</label>
                      <input
                        type="text"
                        value={contractData.witnessDetails}
                        onChange={(e) => handleInputChange('witnessDetails', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white text-sm"
                        placeholder="زانیاریێن شاهدان..."
                        dir="rtl"
                      />
                    </div>
                  </div>
                </div>

                {/* Signature Names */}
                <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                  <h4 className="text-sm font-semibold text-indigo-700 mb-3 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    ناڤێن ئیمزاکەران
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ئیمزا فروشیاری</label>
                      <input
                        type="text"
                        value={contractData.sellerSignatureName}
                        onChange={(e) => handleInputChange('sellerSignatureName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                        placeholder="ناڤێ سیانی یێ فروشیاری..."
                        dir="rtl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">ئیمزا بکری</label>
                      <input
                        type="text"
                        value={contractData.buyerSignatureName}
                        onChange={(e) => handleInputChange('buyerSignatureName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none bg-white text-sm"
                        placeholder="ناڤێ سیانی یێ بکری..."
                        dir="rtl"
                      />
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1.5">تێبینیێن دی</label>
                  <textarea
                    value={contractData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none resize-none text-sm"
                    placeholder="هەر مەرجەکێ دی..."
                    dir="rtl"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Preview */}
          <div className="lg:sticky lg:top-6 lg:self-start">
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-6 py-3 border-b flex items-center justify-between">
                <h2 className="font-semibold text-gray-700 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  پێشبینینا هەڤبەستێ
                </h2>
                <span className="text-xs text-gray-500">پێشبینینا زیندی</span>
              </div>
              
              <div className="p-4 max-h-[calc(100vh-200px)] overflow-y-auto">
                {/* Contract Preview - Single A4 Page Design - Exact Match to Template */}
                <div ref={contractRef} className="contract-preview p-[10mm] bg-white border border-gray-400 overflow-hidden shadow-sm" style={{ fontFamily: "Aptos, 'Segoe UI', Arial, sans-serif", fontSize: '36pt', lineHeight: 1.3, color: '#0f172a', width: '210mm', height: '297mm', overflow: 'hidden', fontWeight: 800 }}>
                  
                  {/* Header - Professional Design with Logo */}
                  <div className="bg-white text-black border-b border-gray-200" dir="rtl">
                    {/* Top gold accent line */}
                    <div className="h-1.5 bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-400"></div>
                    
                    <div className="px-5 py-3">
                      <div className="flex items-center justify-between">
                        {/* Right Side - Company Info */}
                        <div className="flex-1 text-right">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-[11px] font-medium text-gray-600">مکتب</span>
                            <span className="text-[11px] font-bold text-gray-900">{contractData.companyName || 'نووسینگەها'}</span>
                          </div>
                          <p className="text-gray-900 font-bold text-lg leading-tight">{contractData.companyOwner || 'ناڤئ خو داخلبکە'}</p>
                          <p className="text-[9px] text-gray-600 mt-0.5">بو کرین و فروتنا ئەرد و خانیا و شقە</p>
                          <p className="text-[9px] text-gray-600 mt-0.5">ڕیقەبەڕیا : <span className="text-gray-900 font-medium">{contractData.companyManager || 'ناڤئ رئڤەبەری'}</span></p>
                        </div>

                        {/* Center - Logo Space */}
                        <div className="flex-shrink-0 mx-4">
                          {companyLogo ? (
                            <div className="w-[70px] h-[70px] rounded-full border-2 border-yellow-400/70 shadow-lg overflow-hidden bg-white flex items-center justify-center">
                              <img src={companyLogo} alt="Logo" className="w-full h-full object-contain p-1" />
                            </div>
                          ) : (
                            <div className="w-[70px] h-[70px] rounded-full border-2 border-dashed border-teal-300/50 flex items-center justify-center bg-teal-800/40">
                              <div className="text-center">
                                <div className="flex items-end justify-center gap-[2px] mb-1">
                                  <div className="w-[5px] h-[10px] bg-teal-400/60 rounded-t-sm"></div>
                                  <div className="w-[5px] h-[14px] bg-teal-300/60 rounded-t-sm"></div>
                                  <div className="w-[5px] h-[18px] bg-yellow-400/60 rounded-t-sm"></div>
                                </div>
                                <p className="text-[6px] text-teal-300/70">لۆگۆ</p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Left Side - Phone Numbers & Info */}
                        <div className="flex-1 text-left">
                          <div className="text-gray-800 font-bold text-sm tracking-wide font-mono leading-tight">{contractData.companyPhone1 || '0751 744 7374'}</div>
                          <div className="text-gray-800 font-bold text-sm tracking-wide font-mono leading-tight">{contractData.companyPhone2 || '0750 429 5601'}</div>
                          <div className="text-gray-600 text-[9px] mt-1">{contractData.companyAddress || 'ناڤ و نیشان'}</div>
                          <div className="text-gray-500 text-[9px]">ژ. {contractData.contractNumber || '012'}</div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Bottom gold accent line */}
                    <div className="h-0.5 bg-gradient-to-r from-yellow-400/60 via-amber-300/40 to-yellow-400/60"></div>
                  </div>

                  {/* Contract Title Row */}
                  <div className="px-4 py-2 border-b border-gray-300 bg-gray-50" dir="rtl">
                    <div className="flex justify-between items-center">
                      {/* Unit Type Checkboxes */}
                      <div className="flex gap-4 text-xs">
                        <label className="flex items-center gap-1">
                          <input type="checkbox" checked={contractData.unitType === 'donum'} readOnly className="w-3.5 h-3.5 accent-teal-600" />
                          <span className="font-medium">دونەم</span>
                        </label>
                        <label className="flex items-center gap-1">
                          <input type="checkbox" checked={contractData.unitType === 'nolk'} readOnly className="w-3.5 h-3.5 accent-teal-600" />
                          <span className="font-medium">نولک</span>
                        </label>
                        <label className="flex items-center gap-1">
                          <input type="checkbox" checked={contractData.unitType === 'meter'} readOnly className="w-3.5 h-3.5 accent-teal-600" />
                          <span className="font-medium">مەتر</span>
                        </label>
                      </div>
                      
                      {/* Title in Red Box */}
                      <div className="border-2 border-red-500 px-4 py-1 bg-white">
                        <span className="text-red-600 font-bold text-sm">هەڤبەستا فروشنی</span>
                      </div>
                      
                      {/* Date */}
                      <div className="flex items-center gap-1 text-sm font-medium">
                        <span>بەروار :</span>
                        <span className="border-b border-gray-400 px-1 min-w-[20px] text-center">{contractData.contractDate ? new Date(contractData.contractDate).getDate() : '....'}</span>
                        <span>/</span>
                        <span className="border-b border-gray-400 px-1 min-w-[20px] text-center">{contractData.contractDate ? new Date(contractData.contractDate).getMonth() + 1 : '....'}</span>
                        <span>/</span>
                        <span>202{contractData.contractDate ? new Date(contractData.contractDate).getFullYear().toString().slice(-1) : '...'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Main Content */}
                  <div className="px-4 py-3 contract-small-text leading-relaxed" dir="rtl" style={{ fontSize: '12px', lineHeight: 1.4 }}>
                    
                    {/* Seller Info Row */}
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-bold text-sm">فروشیار :</span>
                      <span className="flex-1 border-b border-dotted border-gray-500 min-h-[18px] px-1">{contractData.sellerName || '............................................................'}</span>
                      <span className="font-medium">تەلەفون :</span>
                      <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left" dir="ltr">{contractData.sellerPhone || '..........................'}</span>
                    </div>
                    
                    {/* Buyer Info Row */}
                    <div className="flex items-center gap-2 mb-3">
                      <span className="font-bold text-sm">بکر :</span>
                      <span className="flex-1 border-b border-dotted border-gray-500 min-h-[18px] px-1 mr-4">{contractData.buyerName || '............................................................'}</span>
                      <span className="font-medium">تەلەفون :</span>
                      <span className="w-32 border-b border-dotted border-gray-500 px-1 text-left" dir="ltr">{contractData.buyerPhone || '..........................'}</span>
                    </div>
                    
                    {/* Notice Line */}
                    <div className="text-[10px] text-gray-600 mb-3 leading-tight">
                      ـ هەردوو لا سەر ناڤی هەڤبەستی ل دیڤ ئەڤان مرجان ل خوارئ رئککەفتن
                    </div>

                    {/* Property Details Table */}
                    <div className="mb-3">
                      <p className="text-[10px] mb-1 font-medium">1. فروشیار دوپات دکەت کو ئەڤ ئاڤاهیێ ساخلەتێن وی ل خوارێ یێ فروتیە بکری.</p>
                      <div className="border border-gray-400">
                        <table className="w-full text-[10px]">
                          <thead className="bg-amber-50">
                            <tr>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">جورا ئاڤاهی</th>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">ژمارا خانی</th>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">زنجیره</th>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">تاخ</th>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">ژمارا پارچن</th>
                              <th className="py-1.5 px-1 border-l border-gray-400 font-bold">ژمارا کورتی</th>
                              <th className="py-1.5 px-1 font-bold">ناڤی کورتی</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-t border-gray-400">
                              <td className="py-2 px-1 border-l border-gray-400 text-center">
                                {contractData.propertyType === 'House' ? 'خانی' : 
                                 contractData.propertyType === 'Villa' ? 'ڤێلا' : 
                                 contractData.propertyType === 'Building' ? 'ئاڤاهی' : 
                                 contractData.propertyType === 'Land' ? 'ئەرد' : 
                                 contractData.propertyType === 'Apartment' ? 'شووقە' : 
                                 contractData.propertyType || '............'}
                              </td>
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{contractData.houseNumber || '............'}</td>
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{contractData.chainNumber || '............'}</td>
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{contractData.district || '............'}</td>
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{contractData.parcelNumber || '............'}</td>
                              <td className="py-2 px-1 border-l border-gray-400 text-center">{contractData.sectorNumber || '............'}</td>
                              <td className="py-2 px-1 text-center">{contractData.sectorName || '............'}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Contract Terms - 9 Terms with Dotted Input Lines */}
                    <div className="text-[10px] leading-[1.6] space-y-1 mb-3">
                      <p>2. بهایێ فروتنێ ئەو ل سەر پێک هاتین <span className="border-b border-dotted border-gray-500 px-2">{contractData.term2Details || '................................'}</span>بو فروشیاری <span className="border-b border-dotted border-gray-500 px-2">{contractData.term2Currency || '..................'}</span> وەک دەسیع</p>
                      <p className="pr-4">ژ بکری وەرگرتن و پشتی مامەلەت و راپورت ل تاپویێ ب دوماهیک دهێن دێ پارێ مای وەرگریت .</p>
                      
                      <p>3. هەکە فروشیاری مامەلە برێڤە نەبر یان لێڤەبو پێتڤیە دسبعی بو بکری بزڤرینیت . ژ بلی هندێ دێ سوزێ دەت کو <span className="border-b border-dotted border-gray-500 px-2 text-blue-600 font-medium">{contractData.term3Penalty || '..................'}</span> بدەتێ و پێتڤی چ هوژداریێن فەرمی نینە .</p>
                      
                      <p>4. هە کە بکر ب مەرجێن ل سەری رازی بوو . دێ سوزێ دەت کو هەقی کرینێ بدەتە فروشیاری ئەوژی پشتی مامەلەت و راپورت ل فەرمانگەها</p>
                      <p className="pr-4">تاپویێ ب دوماهیک دهێن و هەکە ژ کرینێ یان هەقی لێڤەبو دێ سوزێ دەت <span className="border-b border-dotted border-gray-500 px-2">{contractData.guarantor || '..............................'}</span>  بدەتە فروشیاری و پێتڤی چ</p>
                      <p className="pr-4">هوژداریێن فەرمی نینە داخازا دسبعی بکەت</p>
                      
                      <p>5. هەمى خويكێن فروتنێ و مەزاختنین دی دێ بو <span className="border-b border-dotted border-gray-500 px-2">{contractData.term5Details || '................................'}</span> كه‌ڤن .</p>
                      
                      <p>6. باجین وەرگرتن و ژێک جوداکرن و راستکرنێ و خويكا ملكى دێ ل سه‌ر فروشيارى بن .</p>
                      
                      <p>7. هه‌ر دوو لا دێ سوزێ ده‌ن كو هه‌ر ئيك ژ وان ده‌لالين ب رێژا <span className="border-b border-dotted border-gray-500 px-2">{contractData.commissionPercent || '........'}</span> ژ سه‌دێ ب ده‌ته‌ ده‌لالى <span className="border-b border-dotted border-gray-500 px-2">{contractData.brokerName || '.....................'}</span> يێ كو</p>
                      <p className="pr-4">ب ناڤبژێڤانى د هه‌ڤبه‌ستا فروتنێ دا كرى و هه‌كه‌ ئيك ژ هه‌ردوكا ل مه‌رجێن ڤێ هه‌ڤبه‌ستێ لێڤه‌بوو دێ سوزێ ده‌ت كو دووجاركى ده‌لاليا ل سه‌رى</p>
                      <p className="pr-4">بده‌ت . به‌لێ هه‌كه‌ هه‌ردو لا پێك هاتن كو ل هه‌ڤبه‌ستێ لێ ڤه‌بنه‌ڤه دێ ده‌لاليا ل سه‌رى ده‌ن ل ديف رازيبون و پيكهاتنا هه‌ردوو لا</p>
                      <p className="pr-4">ئه‌ڤ هه‌ڤبه‌سته هاته‌ ئيمزاكرن .</p>
                      
                      <p>8. ژڤانێ ڤالاکرنا خانی بەر : <span className="border-b border-dotted border-gray-500 px-3">{contractData.vacateDate ? formatDate(contractData.vacateDate) : '........ / ........ /........'}</span></p>
                      
                      <p>9. فروشیار دێ سوزێ دەت کو خانی ل ژڤانێ دیارکری ل سەری ڤالاکەت بەرەڤاژى وێ دێ کریا هەيڤانه <span className="border-b border-dotted border-gray-500 px-2">{contractData.witnessDetails || '..................'}</span>  ده‌ت .</p>
                    </div>

                    {/* Important Notice */}
                    <div className="text-[9px] mb-3 p-2 bg-gray-50 border border-gray-300 rounded">
                      <span className="font-bold text-red-600">تیبینی :</span>
                      <span className="text-gray-700">هەر ژ روژا ئیمزاکرنا هەڤبەست پئتڤیە هەردولا مامەلەتا خانی د (15) روژادا ب دوماهی بینن، بەروڤاژی وئ نڤیسیگە</span>
                      <br />
                      <span className="text-gray-700 pr-8">نەیا بەریسیاره.</span>
                    </div>

                    {/* Price Summary Box */}
                    <div className="flex items-center justify-between gap-4 mb-4 text-[11px] bg-emerald-50 px-3 py-2 rounded border border-emerald-300">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">بهای:</span>
                        <span className="text-base font-bold text-emerald-700" dir="ltr">${formatCurrency(contractData.salePrice) || ''}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">دراو:</span>
                        <span className="font-bold text-blue-600" dir="ltr">${formatCurrency(contractData.paidAmount) || ''}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">ماوە:</span>
                        <span className="font-bold text-red-600" dir="ltr">${formatCurrency(contractData.remainingAmount) || ''}</span>
                      </div>
                      {contractData.paymentDeadline && (
                        <div className="flex items-center gap-2">
                          <span className="font-medium">دوماهی:</span>
                          <span className="font-bold text-purple-600">{formatDate(contractData.paymentDeadline)}</span>
                        </div>
                      )}
                    </div>

                    {/* Additional Notes - User's Custom Notes */}
                    {contractData.notes && (
                      <div className="text-[10px] mb-3 p-2 bg-blue-50 border border-blue-200 rounded">
                        <span className="font-bold text-blue-700">تیبینی :</span>
                        <span className="text-gray-700"> {contractData.notes}</span>
                      </div>
                    )}

                    {/* Signatures Section */}
                    <div className="grid grid-cols-2 gap-8 mt-6 text-center text-[11px]">
                      {/* Right - Seller */}
                      <div className="text-right">
                        <p className="font-bold mb-2">ناڤ ونیمزا فروشیارى</p>
                        <p className="border-b border-dotted border-gray-500 pb-1 mb-4 min-h-[20px] text-blue-600 font-medium">{contractData.sellerSignatureName || '................................'}</p>
                        <div className="border-b border-gray-400 mb-2"></div>
                        <p className="text-[10px] text-gray-500">دیدەڤان</p>
                      </div>
                      
                      {/* Left - Buyer */}
                      <div className="text-left">
                        <p className="font-bold mb-2">ناڤ ونیمزا بکرى</p>
                        <p className="border-b border-dotted border-gray-500 pb-1 mb-4 min-h-[20px] text-blue-600 font-medium">{contractData.buyerSignatureName || '................................'}</p>
                        <div className="border-b border-gray-400 mb-2"></div>
                        <p className="text-[10px] text-gray-500">دیدەڤان</p>
                      </div>
                    </div>

                    {savedContract && (
                      <div className="mt-6 flex items-center gap-3">
                        <button onClick={() => router.push('/archive')} className="px-4 py-2 bg-gray-200 rounded">Done</button>
                      </div>
                    )}

                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Print & PDF Styles - Single A4 Page (210mm × 297mm)
const printStyles = `
  /* Single A4 Page - No overflow */
  @page { 
    size: A4; 
    margin: 0;
  }
  
  html, body {
    margin: 0;
    padding: 0;
    width: 210mm;
    height: 297mm;
    overflow: hidden;
  }
  
  .contract-preview {
    background: white;
    width: 210mm;
    height: 297mm;
    max-height: 297mm;
    overflow: hidden;
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    page-break-after: avoid;
    page-break-inside: avoid;
  }
  
  /* Force background colors for print */
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    color-adjust: exact !important;
  }
  
  body { 
    font-family: 'Segoe UI', Tahoma, Arial, sans-serif; 
    direction: rtl;
    font-size: 16pt;
    line-height: 1.35;
  }

  /* Enforce larger, bold, print-safe typography inside the contract preview */
  .contract-preview, .contract-preview * {
    font-family: Aptos, 'Segoe UI', Arial, sans-serif !important;
    font-size: 36pt !important;
    line-height: 1.3 !important;
    font-weight: 800 !important;
    color: #0f172a !important;
  }

  /* Main contract content uses a smaller, readable size inside the large preview */
  .contract-preview .contract-small-text, .contract-preview .contract-small-text * {
    font-size: 12px !important;
    line-height: 1.4 !important;
    font-weight: 700 !important;
  }
  
  table { 
    width: 100%; 
    border-collapse: collapse; 
    page-break-inside: avoid;
  }
  
  th, td { 
    padding: 10px 12px; 
    text-align: center; 
    border: 1px solid #374151; 
    font-size: 20pt;
  }
  
  thead { background-color: #fef3c7 !important; }
  
  /* Header gradient - print safe */
  .bg-gradient-to-l { background: linear-gradient(to left, #0d9488, #0f766e, #065f46) !important; }
  .bg-gradient-to-r { background: linear-gradient(to right, #facc15, #fbbf24, #facc15) !important; }
  .bg-emerald-600 { background-color: #059669 !important; }
  .bg-emerald-50 { background-color: #ecfdf5 !important; }
  .bg-blue-50 { background-color: #eff6ff !important; }
  .bg-amber-50 { background-color: #fffbeb !important; }
  .bg-purple-50 { background-color: #faf5ff !important; }
  .bg-gray-50 { background-color: #f9fafb !important; }
  .bg-green-50 { background-color: #f0fdf4 !important; }
  .bg-red-50 { background-color: #fef2f2 !important; }
  .bg-teal-800\\/40 { background-color: rgba(17, 94, 89, 0.4) !important; }
  
  .text-white { color: white !important; }
  .text-emerald-700 { color: #047857 !important; }
  .text-emerald-600 { color: #059669 !important; }
  .text-blue-700 { color: #1d4ed8 !important; }
  .text-blue-600 { color: #2563eb !important; }
  .text-purple-700 { color: #7e22ce !important; }
  .text-purple-600 { color: #9333ea !important; }
  .text-amber-800 { color: #92400e !important; }
  .text-gray-700 { color: #374151 !important; }
  .text-gray-600 { color: #4b5563 !important; }
  .text-gray-500 { color: #6b7280 !important; }
  .text-gray-400 { color: #9ca3af !important; }
  .text-red-600 { color: #dc2626 !important; }
  .text-green-600 { color: #16a34a !important; }
  .text-yellow-300 { color: #fde047 !important; }
  .text-yellow-400 { color: #facc15 !important; }
  .text-teal-100 { color: #ccfbf1 !important; }
  .text-teal-200 { color: #99f6e4 !important; }
  .text-teal-300 { color: #5eead4 !important; }
  
  .border { border: 1px solid #e5e7eb !important; }
  .border-emerald-200 { border-color: #a7f3d0 !important; }
  .border-emerald-300 { border-color: #6ee7b7 !important; }
  .border-blue-200 { border-color: #bfdbfe !important; }
  .border-purple-200 { border-color: #e9d5ff !important; }
  .border-amber-200 { border-color: #fde68a !important; }
  .border-gray-200 { border-color: #e5e7eb !important; }
  .border-gray-300 { border-color: #d1d5db !important; }
  .border-gray-400 { border-color: #9ca3af !important; }
  .border-green-200 { border-color: #bbf7d0 !important; }
  .border-red-200 { border-color: #fecaca !important; }
  .border-red-500 { border-color: #ef4444 !important; }
  .border-yellow-400\\/70 { border-color: rgba(250, 204, 21, 0.7) !important; }
  
  .rounded { border-radius: 4px; }
  .rounded-lg { border-radius: 8px; }
  .rounded-xl { border-radius: 12px; }
  .rounded-full { border-radius: 9999px; }
  
  .font-bold { font-weight: bold !important; }
  .font-semibold { font-weight: 600 !important; }
  .font-medium { font-weight: 500 !important; }

  /* Logo in header */
  img { max-width: 100%; height: auto; }
  
  /* Page break control */
  .page-break-before { page-break-before: always; }
  .page-break-after { page-break-after: always; }
  .avoid-break { page-break-inside: avoid; }
  
  /* Signature section - always at bottom */
  .signatures-section { 
    margin-top: 30px;
    page-break-inside: avoid;
  }
`
