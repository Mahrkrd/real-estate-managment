import useContractViewerStore from '../stores/contractViewerStore'

/**
 * Convenience hook for opening/closing the full-screen contract viewer.
 *
 * Example:
 *   const { openViewer } = useContractViewer()
 *
 *   openViewer([
 *     { label: '#100', content: <SaleContractPaper contract={c} lang={lang} /> },
 *     { label: '#100 (Finance)', content: <FinancialReceiptA5 ... /> },
 *   ])
 */
export function useContractViewer() {
    const openViewer = useContractViewerStore((s) => s.openViewer)
    const closeViewer = useContractViewerStore((s) => s.closeViewer)
    return { openViewer, closeViewer }
}
