import React from 'react'

export default function FinancialReceiptA5({ contract }) {
    const formatDate = (dateStr) => {
        if (!dateStr) return '___  /  ___  /  ___'
        const d = new Date(dateStr)
        return `${d.getDate()}  /  ${d.getMonth() + 1}  /  ${d.getFullYear()}`
    }

    return (
        <div style={{
            border: '2px solid #1a1a1a',
            fontFamily: "'Arial', 'Tahoma', sans-serif",
            backgroundColor: '#ffffff',
            width: '210mm',
            minHeight: '148mm',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '5mm 8mm',
            boxSizing: 'border-box',
        }} dir="rtl">

            {/* ── Header ── */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '2mm' }}>
                {/* Right: Company text */}
                <div style={{ flex: 1, textAlign: 'right' }}>
                    <div style={{ fontSize: '14pt', fontWeight: 900, color: '#c0392b', lineHeight: 1.1 }}>
                        {contract.companyName || ''}
                    </div>
                    <div style={{ fontSize: '8.5pt', color: '#1a1aff', fontWeight: 700 }}>{contract.companySubtitle || ''}</div>
                    <div style={{ fontSize: '8pt', color: '#1a1a1a', marginTop: '0.5mm' }}>{contract.companyManager || ''}</div>
                    <div style={{ fontSize: '9.5pt', fontWeight: 900, color: '#c0392b', fontFamily: 'monospace', lineHeight: 1.3 }}>{contract.companyPhone1 || ''}</div>
                    <div style={{ fontSize: '9.5pt', fontWeight: 900, color: '#c0392b', fontFamily: 'monospace', lineHeight: 1.3 }}>{contract.companyPhone2 || ''}</div>
                    <div style={{ fontSize: '8.5pt', color: '#1a1aff', fontWeight: 700 }}>{contract.companyCity || contract.companyAddress || ''}</div>
                </div>

                {/* Center: Logo */}
                <div style={{ width: '26mm', height: '26mm', margin: '0 4mm', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #ccc', backgroundColor: '#f5f5f5' }}>
                    {contract.companyLogo
                        ? <img src={contract.companyLogo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        : <span style={{ fontSize: '8pt', color: '#999' }}>Logo</span>}
                </div>

                {/* Left: Title + Date + Amount */}
                <div style={{ flex: 1, textAlign: 'left' }}>
                    <div style={{ textAlign: 'center', fontSize: '10.5pt', fontWeight: 900, color: '#1a1a1a', border: '1.5px solid #1a1a1a', padding: '1.5px 6px', marginBottom: '2mm', display: 'inline-block' }}>
                        ( بسوولا وەرگرتنا پاری )
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2mm', fontSize: '8.5pt', marginBottom: '1.5mm' }}>
                        <span style={{ fontWeight: 700 }}>بەرووار :</span>
                        <span style={{ borderBottom: '1px solid #1a1a1a', minWidth: '30mm' }}>{formatDate(contract.receiptDate || contract.contractDate)}</span>
                    </div>
                    {/* Amount box */}
                    <div style={{ border: '2px solid #1a1a1a', textAlign: 'center', padding: '1.5mm 5mm', display: 'inline-block', minWidth: '32mm', maxWidth: '40mm' }}>
                        <div style={{ fontSize: '7.5pt', fontWeight: 700, borderBottom: '1px solid #1a1a1a', paddingBottom: '0.5mm', marginBottom: '0.5mm', letterSpacing: '2px' }}>
                            {contract.currencyType ? contract.currencyType.split('').join(' ') : 'د و ل ا ر'}
                        </div>
                        <div style={{ fontSize: '12pt', fontWeight: 900, color: '#1a1aff', minHeight: '7mm', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                            {contract.amount || contract.salePrice || ''}
                        </div>
                    </div>
                </div>
            </div>

            {/* No. */}
            <div style={{ fontSize: '9pt', fontWeight: 700, marginBottom: '2mm', direction: 'ltr', textAlign: 'left' }}>
                No.&nbsp;<span style={{ borderBottom: '1px solid #1a1a1a', minWidth: '16mm', display: 'inline-block', fontFamily: 'monospace' }}>{contract.contractNumber || contract.id}</span>
            </div>

            {/* ── Fields ── */}
            <div style={{ fontSize: '9.5pt', lineHeight: 1.6, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2mm', marginBottom: '0.5mm' }}>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', fontSize: '9pt' }}>من وەرگرت ژبەرێنز :</span>
                    <span style={{ flex: 1, borderBottom: '1.5px dotted #555', color: '#1a1aff', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{contract.receivedFrom || contract.buyerName || ''}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2mm', marginBottom: '0.5mm' }}>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', fontSize: '9pt' }}>هندەك پارە کو بنقیسن دبیتە :</span>
                    <span style={{ flex: 1, borderBottom: '1.5px dotted #555', color: '#1a1aff', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{contract.paymentPurpose || ''}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2mm', marginBottom: '0.5mm' }}>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', fontSize: '9pt' }}>ژبە‌ ر :</span>
                    <span style={{ flex: 1, borderBottom: '1.5px dotted #555', color: '#1a1aff', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{contract.reason || ''}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2mm', marginBottom: '0.5mm' }}>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', fontSize: '9pt' }}>سەرجەمی پارەی :</span>
                    <span style={{ flex: 1, borderBottom: '1.5px dotted #555', color: '#1a1aff', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{contract.totalAmount || ''}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2mm', marginBottom: '0.5mm' }}>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', fontSize: '9pt' }}>پاری گەهشتی :</span>
                    <span style={{ flex: 1, borderBottom: '1.5px dotted #555', color: '#1a1aff', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{contract.cashAmount || ''}</span>
                    <span style={{ fontWeight: 900, whiteSpace: 'nowrap', marginRight: '3mm', fontSize: '9pt' }}>پاری́ مایی :</span>
                    <span style={{ width: '28mm', borderBottom: '1.5px dotted #555', color: '#c0392b', fontWeight: 700, minHeight: '13pt', paddingBottom: '1px' }}>{contract.remainingAmount || ''}</span>
                </div>
            </div>

            {/* Red separator */}
            <div style={{ height: '1.5px', backgroundColor: '#c0392b', margin: '3mm 0' }} />

            {/* ── Signatures ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: '9pt' }}>
                <div style={{ textAlign: 'center', minWidth: '40mm' }}>
                    <div style={{ borderBottom: '1.5px dotted #555', minHeight: '11pt', marginBottom: '1mm', color: '#1a1aff', fontWeight: 700 }}>{contract.payerName || contract.buyerSignatureName || ''}</div>
                    <div style={{ fontWeight: 900 }}>یی دایەشی</div>
                </div>
                <div style={{ textAlign: 'center', minWidth: '40mm' }}>
                    <div style={{ borderBottom: '1.5px dotted #555', minHeight: '11pt', marginBottom: '1mm', color: '#1a1aff', fontWeight: 700 }}>{contract.receiverName || contract.sellerSignatureName || ''}</div>
                    <div style={{ fontWeight: 900 }}>یی وەرگرتی</div>
                </div>
            </div>
        </div>
    )
}
