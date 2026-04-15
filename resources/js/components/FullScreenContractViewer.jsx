import { useEffect, useRef, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { X, ChevronLeft, ChevronRight, Printer, Download, Loader2 } from 'lucide-react'
import useContractViewerStore from '../stores/contractViewerStore'

// ─── Constants ────────────────────────────────────────────────────────────────
const TOOLBAR_H = 48   // px — height of the top toolbar
const A4_W      = 794  // px — A4 width  @ 96 dpi (210 mm)
const A4_H      = 1123 // px — A4 height @ 96 dpi (297 mm)
const V_PAD     = 24   // px — vertical  padding around the contract
const H_PAD     = 32   // px — horizontal padding around the contract

/**
 * Print CSS injected dynamically while the viewer is open.
 *
 * Strategy (visibility trick):
 *  - Screen: #fcv-print-root is pinned off-screen with visibility:hidden
 *            (NOT display:none — display:none blocks browser rendering for print)
 *  - Print:  * { visibility: hidden } hides everything, then
 *            #fcv-print-root,* { visibility: visible } reveals only the print root.
 *            ID selector (0,1,0,0) beats universal+type selectors regardless of
 *            source order, so the override is reliable.
 */
const PRINT_CSS = `
@media screen {
  #fcv-print-root {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 210mm !important;
    visibility: hidden !important;
    pointer-events: none !important;
    z-index: -1 !important;
    opacity: 0 !important;
  }
}

@media print {
  /* Hide the whole page */
  * { visibility: hidden !important; }

  /* Reveal only the print root */
  #fcv-print-root,
  #fcv-print-root * {
    visibility: visible !important;
  }

  #fcv-print-root {
    position: fixed !important;
    inset: 0 !important;
    z-index: 2147483647 !important;
    background: white !important;
    overflow: visible !important;
    width: 100% !important;
    height: auto !important;
  }

  /* Each contract on its own page */
  .fcv-page {
    page-break-after: always;
    break-after: page;
    page-break-inside: avoid;
    break-inside: avoid;
    background: white;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .fcv-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }

  /* Only print the currently visible page */
  .fcv-page:not(.fcv-current) {
    display: none !important;
    visibility: hidden !important;
  }
}
`

// ─── Component ────────────────────────────────────────────────────────────────
export default function FullScreenContractViewer() {
    const { isOpen, contracts, currentIndex, closeViewer, next, prev, goTo } =
        useContractViewerStore()

    const [scale, setScale] = useState(1)
    const [isPdfLoading, setIsPdfLoading] = useState(false)
    const contentAreaRef = useRef(null)
    const location = useLocation()

    // Auto-close on route change so the viewer never bleeds across pages.
    useEffect(() => {
        if (isOpen) closeViewer()
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.pathname])

    // Calculate transform scale so the A4 contract fits perfectly in the
    // available space (full screen minus toolbar and padding).
    const recalcScale = useCallback(() => {
        const availW = window.innerWidth  - H_PAD * 2
        const availH = window.innerHeight - TOOLBAR_H - V_PAD * 2
        const s = Math.min(availW / A4_W, availH / A4_H)
        setScale(s > 0 ? s : 1)
    }, [])

    useEffect(() => {
        if (!isOpen) return
        recalcScale()
        window.addEventListener('resize', recalcScale)
        return () => window.removeEventListener('resize', recalcScale)
    }, [isOpen, recalcScale])

    // Lock body scroll while the viewer is open.
    useEffect(() => {
        if (!isOpen) return
        const prev = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => { document.body.style.overflow = prev }
    }, [isOpen])

    // Keyboard navigation: ← → to cycle, Esc to close.
    useEffect(() => {
        if (!isOpen) return
        const onKey = (e) => {
            if (e.key === 'Escape')                          closeViewer()
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); next() }
            if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   { e.preventDefault(); prev() }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [isOpen, closeViewer, next, prev])

    // Inject print CSS when the viewer opens; remove it when it closes.
    useEffect(() => {
        if (!isOpen) return
        const el = document.createElement('style')
        el.id = 'fcv-print-style'
        el.textContent = PRINT_CSS
        document.head.appendChild(el)
        return () => document.getElementById('fcv-print-style')?.remove()
    }, [isOpen])

    if (!isOpen || !contracts.length) return null

    const current   = contracts[currentIndex]
    const total     = contracts.length
    const hasMulti  = total > 1

    const handlePrint = () => window.print()

    const handlePDF = async () => {
        const root = document.getElementById('fcv-print-root')
        if (!root) return
        setIsPdfLoading(true)

        // Temporarily reveal the print root so html2canvas can render it.
        // Inline !important beats the injected stylesheet !important.
        // z-index stays at -1 so the user sees no flash (hidden behind the overlay).
        root.style.setProperty('visibility', 'visible', 'important')
        root.style.setProperty('opacity',    '1',       'important')
        root.style.setProperty('background', 'white',   'important')
        // Let the browser repaint before capturing
        await new Promise(r => setTimeout(r, 120))

        try {
            const html2canvas = (await import('html2canvas')).default
            const { jsPDF }   = await import('jspdf')

            const pageEls = root.querySelectorAll('.fcv-page')
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

            for (let i = 0; i < pageEls.length; i++) {
                const canvas = await html2canvas(pageEls[i], {
                    scale:           2,
                    useCORS:         true,
                    allowTaint:      true,
                    backgroundColor: '#ffffff',
                    logging:         false,
                    width:           pageEls[i].scrollWidth,
                    height:          pageEls[i].scrollHeight,
                })
                if (i > 0) pdf.addPage()
                const pdfW = pdf.internal.pageSize.getWidth()   // 210 mm
                const pdfH = pdf.internal.pageSize.getHeight()  // 297 mm
                pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pdfW, pdfH)
            }

            // Build a filename from the first contract label
            const label = (contracts[0]?.label || `contract-${Date.now()}`)
                .replace(/[^\w\-#]/g, '_')
            pdf.save(`${label}.pdf`)
        } catch (err) {
            console.error('PDF export failed:', err)
        } finally {
            root.style.removeProperty('visibility')
            root.style.removeProperty('opacity')
            root.style.removeProperty('background')
            setIsPdfLoading(false)
        }
    }

    // ── Print portal (rendered into document.body, outside #app) ─────────────
    // Must live in document.body so no ancestor has display:none during printing.
    const printPortal = createPortal(
        <div id="fcv-print-root">
            {contracts.map((c, i) => (
                <div key={i} className={`fcv-page${i === currentIndex ? ' fcv-current' : ''}`}>{c.content}</div>
            ))}
        </div>,
        document.body,
    )

    // ── Scaled-contract helpers ───────────────────────────────────────────────
    // transform: scale() does not affect normal document flow, so we wrap the
    // transformed element in a placeholder that occupies the *scaled* dimensions.
    const scaledW = A4_W * scale
    const scaledH = A4_H * scale

    return (
        <>
            {printPortal}

            {/* ── Full-screen overlay ── */}
            <div
                className="fixed inset-0 flex flex-col"
                style={{ zIndex: 200000, background: 'rgba(12, 12, 18, 0.97)' }}
                role="dialog"
                aria-modal="true"
            >
                {/* ── Toolbar ── */}
                <div
                    className="flex items-center gap-2 px-3 text-white flex-shrink-0 select-none"
                    style={{
                        height:       TOOLBAR_H,
                        background:   'rgba(28, 28, 38, 0.98)',
                        borderBottom: '1px solid rgba(255,255,255,0.07)',
                    }}
                >
                    {/* Prev / Next */}
                    {hasMulti && (
                        <div className="flex items-center gap-0.5">
                            <button
                                onClick={prev}
                                disabled={currentIndex === 0}
                                title="Previous (←)"
                                className="p-1.5 rounded-lg transition-colors hover:bg-white/10 disabled:opacity-25 disabled:cursor-not-allowed"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-[11px] text-gray-400 bg-white/10 px-2 py-0.5 rounded-full tabular-nums">
                                {currentIndex + 1}&nbsp;/&nbsp;{total}
                            </span>
                            <button
                                onClick={next}
                                disabled={currentIndex === total - 1}
                                title="Next (→)"
                                className="p-1.5 rounded-lg transition-colors hover:bg-white/10 disabled:opacity-25 disabled:cursor-not-allowed"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    <div className="flex-1" />

                    {/* Print button */}
                    <button
                        onClick={handlePrint}
                        title="Print"
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 transition-colors"
                    >
                        <Printer className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Print</span>
                    </button>

                    {/* Close */}
                    <button
                        onClick={closeViewer}
                        title="Close (Esc)"
                        className="p-1.5 rounded-lg transition-colors hover:bg-white/10 ms-1"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* ── Contract display area ── */}
                <div
                    ref={contentAreaRef}
                    className="flex-1 overflow-hidden relative flex items-center justify-center"
                    style={{ padding: `${V_PAD}px ${H_PAD}px` }}
                >
                    {/*
                        Outer placeholder holds the *scaled* dimensions in the flow,
                        so flex centering works correctly.
                        Inner div applies the CSS transform without affecting layout.
                    */}
                    <div
                        style={{
                            width:    scaledW,
                            height:   scaledH,
                            flexShrink: 0,
                            position: 'relative',
                        }}
                    >
                        <div
                            style={{
                                transform:       `scale(${scale})`,
                                transformOrigin: 'top left',
                                width:           A4_W,
                                position:        'absolute',
                                top:   0,
                                left:  0,
                                overflow: 'hidden',
                            }}
                        >
                            {current.content}
                        </div>
                    </div>

                    {/* Dot pagination — only when there are multiple contracts */}
                    {hasMulti && (
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                            {contracts.map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => goTo(i)}
                                    title={`Go to contract ${i + 1}`}
                                    className="rounded-full transition-all duration-200"
                                    style={{
                                        width:      i === currentIndex ? 20 : 8,
                                        height:     8,
                                        background: i === currentIndex
                                            ? 'rgba(255,255,255,0.9)'
                                            : 'rgba(255,255,255,0.3)',
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    )
}
