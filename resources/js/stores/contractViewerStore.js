import { create } from 'zustand'

/**
 * Global store for the FullScreenContractViewer.
 *
 * Contract item shape: { label?: string, content: ReactNode }
 *
 * Usage:
 *   import { useContractViewer } from '../hooks/useContractViewer'
 *   const { openViewer } = useContractViewer()
 *   openViewer([
 *     { label: '#100', content: <SaleContractPaper contract={c} lang={lang} /> },
 *   ])
 */
const useContractViewerStore = create((set, get) => ({
    isOpen: false,
    /** @type {Array<{ label?: string, content: import('react').ReactNode }>} */
    contracts: [],
    currentIndex: 0,

    /** Open the viewer with the given contracts array, resets to first page. */
    openViewer: (contracts) =>
        set({ isOpen: true, contracts: contracts ?? [], currentIndex: 0 }),

    /** Close the viewer without clearing contracts (avoids flash during exit). */
    closeViewer: () => set({ isOpen: false }),

    next: () => {
        const { currentIndex, contracts } = get()
        if (currentIndex < contracts.length - 1)
            set({ currentIndex: currentIndex + 1 })
    },

    prev: () => {
        const { currentIndex } = get()
        if (currentIndex > 0) set({ currentIndex: currentIndex - 1 })
    },

    goTo: (index) => {
        const { contracts } = get()
        if (index >= 0 && index < contracts.length) set({ currentIndex: index })
    },
}))

export default useContractViewerStore
