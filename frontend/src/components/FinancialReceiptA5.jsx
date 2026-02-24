import React from 'react'

export default function FinancialReceiptA5({ contract }) {
    const formatDate = (dateStr) => {
        if (!dateStr) return '___  /  ___  /  ___'
        const d = new Date(dateStr)
        return `${d.getDate()}  /  ${d.getMonth() + 1}  /  ${d.getFullYear()}`
    }

    return (
        <div className="finance-a5-content" style={{
            width: '190mm',
            height: '140mm',
            border: '2px solid #000',
            padding: '6mm 8mm',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            direction: 'rtl',
            backgroundColor: '#ffffff',
            color: '#000',
            fontFamily: "'Arial', 'Tahoma', sans-serif",
            marginLeft: 'auto',
            marginRight: 'auto'
        }}>
            {/* ── Header ── */}
            <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                borderBottom: '2px solid #000',
                paddingBottom: '3mm',
                marginBottom: '4mm'
            }}>
                {/* Right Side: Dinar Box */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <div style={{
                        border: '2px solid #000',
                        borderRadius: '4px',
                        textAlign: 'center',
                        width: '45mm',
                        marginTop: '2mm'
                    }}>
                        <div style={{ fontSize: '15px', fontWeight: 'bold', borderBottom: '1px solid #000', padding: '3px' }}>
                            {contract.currencyType || 'دینار'}
                        </div>
                        <div style={{ fontSize: '20px', fontWeight: 'bold', padding: '5px', color: '#B91C1C' }}>
                            {contract.totalAmount || ''}
                        </div>
                    </div>
                </div>

                {/* Center: Logo, Company Name, Phones */}
                <div style={{ flex: 1.5, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                    <div style={{
                        width: '24mm',
                        height: '24mm',
                        border: contract.companyLogo ? 'none' : '1px solid #ccc',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '4px'
                    }}>
                        {contract.companyLogo ? (
                            <img src={contract.companyLogo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        ) : (
                            <span style={{ fontSize: '10px', color: '#999' }}>Logo</span>
                        )}
                    </div>
                    <div style={{ fontSize: '22px', fontWeight: '900', color: '#B91C1C', marginBottom: '2px' }}>
                        {contract.companyName || 'نڤیسیگەها مکتب'}
                    </div>
                    {contract.companySubtitle && (
                        <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#1E3A8A', marginBottom: '4px' }}>
                            {contract.companySubtitle}
                        </div>
                    )}
                    <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#B91C1C', direction: 'ltr', lineHeight: '1.4' }}>
                        {contract.companyPhone1 && <span>{contract.companyPhone1}</span>}
                        {contract.companyPhone2 && <span>{contract.companyPhone1 ? ' / ' : ''}{contract.companyPhone2}</span>}
                    </div>
                </div>

                {/* Left Side: Receipt Title, Date, No */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', textAlign: 'right' }}>
                    <div style={{
                        border: '2px solid #000',
                        borderRadius: '8px',
                        padding: '4px 12px',
                        fontSize: '16px',
                        fontWeight: 'bold',
                        marginBottom: '6px',
                        marginTop: '2mm'
                    }}>
                        ( بسوولا وەرگرتنا پارەی )
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold', lineHeight: '1.8', width: '100%' }}>
                        <div style={{ borderBottom: '1px dotted #ccc', paddingBottom: '2px' }}>ڕێکەفت: {formatDate(contract.receiptDate || contract.contractDate)}</div>
                        <div style={{ direction: 'ltr', textAlign: 'right', marginTop: '2px' }}>No. <span>{contract.contractNumber || contract.id || '_____'}</span></div>
                    </div>
                </div>
            </div>

            {/* ── Body Area ── */}
            <div style={{ flex: 1, fontSize: '15px', fontWeight: 'bold', lineHeight: '2.4', padding: '0 2mm' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px' }}>
                    <span style={{ whiteSpace: 'nowrap', marginLeft: '6px' }}>من وەرگرت ژبەرێز :</span>
                    <span style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px' }}>{contract.receivedFrom || contract.buyerName || ''}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px' }}>
                    <span style={{ whiteSpace: 'nowrap', marginLeft: '6px' }}>هندەک پارە کو بنڤئسین دبیتە :</span>
                    <span style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px' }}>{contract.paymentPurpose || ''}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px' }}>
                    <span style={{ whiteSpace: 'nowrap', marginLeft: '6px' }}>ژبەر :</span>
                    <span style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px' }}>{contract.reason || ''}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: '4px' }}>
                    <span style={{ whiteSpace: 'nowrap', marginLeft: '6px' }}>سەرجەمی پارەی :</span>
                    <span style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: 'center' }}>{contract.totalAmount || ''}</span>
                    <span style={{ whiteSpace: 'nowrap', margin: '0 6px' }}>پارەی گەهشتی :</span>
                    <span style={{ flex: 1, borderBottom: '2px dotted #000', color: '#1E3A8A', paddingBottom: '2px', textAlign: 'center' }}>{contract.cashAmount || ''}</span>
                    <span style={{ whiteSpace: 'nowrap', margin: '0 6px' }}>پارەی مایی :</span>
                    <span style={{ flex: 1, borderBottom: '2px dotted #000', color: '#B91C1C', paddingBottom: '2px', textAlign: 'center' }}>{contract.remainingAmount || ''}</span>
                </div>
            </div>

            {/* ── Signatures ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', padding: '0 10mm', marginBottom: '2mm' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '14px', fontWeight: 'bold' }}>یێ وەلگرتی</div>
                    <div style={{ width: '45mm', borderBottom: '2px dotted #000', margin: '14mm auto 4mm auto' }}></div>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#1E3A8A' }}>{contract.payerName || contract.buyerSignatureName || ''}</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '14px', fontWeight: 'bold' }}>یێ دایەڤێ</div>
                    <div style={{ width: '45mm', borderBottom: '2px dotted #000', margin: '14mm auto 4mm auto' }}></div>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#1E3A8A' }}>{contract.receiverName || contract.sellerSignatureName || ''}</div>
                </div>
            </div>
        </div>
    )
}
