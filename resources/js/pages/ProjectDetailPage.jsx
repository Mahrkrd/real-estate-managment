import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { useProjectStore, usePropertyStore, useLanguageStore, useBuildingStore, useListingTypeStore, useContractStore } from '../lib/data'
import { apiClient } from '../lib/api'
import OwnerSelectionModal from '../components/OwnerSelectionModal'
import OwnerListingsPanel from '../components/OwnerListingsPanel'
import OwnerContractsPanel from '../components/OwnerContractsPanel'
import OwnerArchivePanel from '../components/OwnerArchivePanel'
import FinancialReceiptA5 from '../components/FinancialReceiptA5'
import TypeSelect from '../components/TypeSelect'
import PropertyCard from '../components/PropertyCard'
import PropertyListItem from '../components/PropertyListItem'
import Pagination from '../components/Pagination'
import ProjectFavoritesTab from '../components/ProjectFavoritesTab'
import ProjectArchiveTab from '../components/ProjectArchiveTab'
import ProjectContractsTab from '../components/ProjectContractsTab'
import {
  Building2,
  MapPin,
  Users,
  User,
  ChevronLeft,
  ChevronRight,
  X,
  Edit3,
  Save,
  Loader2,
  Upload,
  Home,
  DollarSign,
  Plus,
  Layers,
  Phone,
  Trash2,
  Pencil,
  FileText,
  ScrollText,
  Heart,
  Archive,
  RotateCcw,
  Bed,
  Bath,
  Square,
  ShoppingBag,
  CheckCircle,
  Edit,
  Building,
  Star,
  Calendar,
  Eye,
  Maximize2,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Receipt,
  Globe,
  Mail,
  UserPlus,
} from 'lucide-react'

const STATUS_COLOR = {
  Sale: 'bg-green-100 text-green-700',
  Rent: 'bg-blue-100 text-blue-700',
  Sold: 'bg-red-100 text-red-700',
  Rented: 'bg-purple-100 text-purple-700',
}

const CONTRACT_TYPE_COLOR = {
  sale: 'bg-green-100 text-green-700',
  rent: 'bg-blue-100 text-blue-700',
  land: 'bg-amber-100 text-amber-700',
  finance: 'bg-purple-100 text-purple-700',
}

export default function ProjectDetailPage() {
  const navigate = useNavigate()
  const params = useParams()
  const projectId = params.id
  const { user } = useAuthStore()
  const { can, canUseContractLanguage } = useAuthStore()
  const { t, language, tForLang } = useLanguageStore()
  const { updateContract } = useContractStore()
  const { fetchProject, updateProject, removeListing, addProjectBuilding, attachOwner, detachOwner } = useProjectStore()
  const { addProperty, addApartment, updateProperty, deleteProperty, fetchApartmentsPaginated, toggleFavorite, isFavorite, archiveProperty, restoreProperty, isBuildingFavorite, toggleBuildingFavorite, syncProjectFavorites } = usePropertyStore()
  const { addListingToBuilding } = useBuildingStore()
  const { fetchTypes: fetchListingTypes, typeAllows, types: listingTypes, getSubunitTypes } = useListingTypeStore()

  // Helper: Clear form fields that are not allowed for the selected type
  const clearIrrelevantFields = (typeName, currentFormData) => {
    const baseFields = { type: typeName, status: currentFormData.status || 'Sale' }
    const fieldMapping = {
      price: 'price', area: 'area', areaNumber: 'areaNumber',
      bedrooms: 'bedrooms', bathrooms: 'bathrooms', rooms: 'rooms',
      floors: 'floors', facing: 'facing', description: 'description',
      yearBuilt: 'year_built', furnished: 'furnished', balcony: 'balcony'
    }
    Object.keys(fieldMapping).forEach(formKey => {
      const dbField = fieldMapping[formKey]
      if (typeAllows(typeName, dbField)) {
        baseFields[formKey] = currentFormData[formKey] || ''
      } else {
        baseFields[formKey] = '' // Clear field not allowed for this type
      }
    })
    return baseFields
  }

  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [imageIndex, setImageIndex] = useState(0)
  const [activeTab, setActiveTab] = useState('all')
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [editImages, setEditImages] = useState([])
  const [saving, setSaving] = useState(false)

  // Add Villa modal
  const [showAddListingModal, setShowAddListingModal] = useState(false)
  const [addListingForm, setAddListingForm] = useState({
    type: 'Villa', status: 'Sale', price: '', area: '', areaNumber: '',
    rooms: '', bedrooms: '', bathrooms: '', floors: '',
    facing: 'North', description: '', yearBuilt: '',
  })
  const [addListingImages, setAddListingImages] = useState([])
  const [addListingImageError, setAddListingImageError] = useState('')
  const [addListingSaving, setAddListingSaving] = useState(false)

  // Add Building modal
  const [showAddBuildingModal, setShowAddBuildingModal] = useState(false)
  const [buildingForm, setBuildingForm] = useState({
    name: '', city: '', country: '', district: '', fullAddress: '', areaNumber: '',
    totalFloors: '', yearBuilt: '', ownerName: '', ownerPhone: '', description: '', priority: '0',
  })
  const [buildingImages, setBuildingImages] = useState([])
  const [addBuildingSaving, setAddBuildingSaving] = useState(false)
  const [addBuildingError, setAddBuildingError] = useState('')

  // Edit Building modal
  const [showEditBuildingModal, setShowEditBuildingModal] = useState(false)
  const [editBuildingData, setEditBuildingData] = useState(null)
  const [editBuildingImages, setEditBuildingImages] = useState([])
  const [editBuildingSaving, setEditBuildingSaving] = useState(false)

  // Building apartments view modal
  const [showApartmentsModal, setShowApartmentsModal] = useState(false)
  const [selectedBuildingIsListing, setSelectedBuildingIsListing] = useState(false)
  const [selectedBuilding, setSelectedBuilding] = useState(null)
  const [buildingApartments, setBuildingApartments] = useState([])
  const [apartmentsLoading, setApartmentsLoading] = useState(false)
  const [apartmentReloadKey, setApartmentReloadKey] = useState(0)

  // Add Apartment modal (inside building)
  const [showAddApartmentModal, setShowAddApartmentModal] = useState(false)
  const [apartmentForm, setApartmentForm] = useState({
    title: '', unitNumber: '', type: 'Apartment', status: 'Sale', price: '', area: '',
    rooms: '', bedrooms: '', bathrooms: '', floors: '', facing: 'North',
    ownerName: '', ownerPhone: '', description: '',
  })
  const [apartmentImages, setApartmentImages] = useState([])
  const [addApartmentSaving, setAddApartmentSaving] = useState(false)
  const [addApartmentError, setAddApartmentError] = useState('')

  // Edit Apartment modal
  const [showEditApartmentModal, setShowEditApartmentModal] = useState(false)
  const [editApartmentData, setEditApartmentData] = useState(null)
  const [editApartmentImages, setEditApartmentImages] = useState([])
  const [editApartmentSaving, setEditApartmentSaving] = useState(false)
  const [showOwnerModalEditApartment, setShowOwnerModalEditApartment] = useState(false)
  const [selectedEditApartmentOwner, setSelectedEditApartmentOwner] = useState(null)

  // Page-level tab: listings | favorites | archive | contracts
  const [pageTab, setPageTab] = useState('listings')
  const [contracts, setContracts] = useState([])
  const [contractsLoading, setContractsLoading] = useState(false)
  const [contractLang, setContractLang] = useState(() => {
    const authUser = useAuthStore.getState().user
    return authUser?.default_contract_language || language || 'badini'
  })

  // Finance (Step 2) modal for contracts tab
  const [financeModalContract, setFinanceModalContract] = useState(null)
  const [financialData, setFinancialData] = useState({})
  const [isSavingFinance, setIsSavingFinance] = useState(false)

  // Track image indices for each listing card
  const [cardImageIndices, setCardImageIndices] = useState({})

  // Track image indices for building cards
  const [buildingCardImageIndices, setBuildingCardImageIndices] = useState({})

  // Search within project listings
  const [listingSearch, setListingSearch] = useState('')

  // Listings tab: view mode, filters, pagination
  const [listingViewMode, setListingViewMode] = useState('grid')
  const [listingFilters, setListingFilters] = useState({ type: 'all', status: 'all', priceRange: 'all' })
  const [showListingFilters, setShowListingFilters] = useState(false)
  const [listingCurrentPage, setListingCurrentPage] = useState(1)
  const listingItemsPerPage = 24

  // Image gallery modal
  const [showImageGallery, setShowImageGallery] = useState(false)
  const [galleryImages, setGalleryImages] = useState([])
  const [galleryIndex, setGalleryIndex] = useState(0)

  // Edit Listing modal
  const [showEditListingModal, setShowEditListingModal] = useState(false)
  const [editListingData, setEditListingData] = useState(null)
  const [editListingImages, setEditListingImages] = useState([])
  const [editListingSaving, setEditListingSaving] = useState(false)

  // Delete Listing confirmation
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteListingId, setDeleteListingId] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Archive Listing
  const [showArchiveModal, setShowArchiveModal] = useState(false)
  const [archiveListingId, setArchiveListingId] = useState(null)
  const [archiveData, setArchiveData] = useState({ ownerName: '', ownerPhone: '', soldPrice: '' })

  // Owner selection modals
  const [showOwnerModalListing, setShowOwnerModalListing] = useState(false)
  const [selectedListingOwner, setSelectedListingOwner] = useState(null)
  const [showOwnerModalEditListing, setShowOwnerModalEditListing] = useState(false)
  const [selectedEditListingOwner, setSelectedEditListingOwner] = useState(null)
  const [showOwnerModalBuilding, setShowOwnerModalBuilding] = useState(false)
  const [selectedBuildingOwner, setSelectedBuildingOwner] = useState(null)
  const [showOwnerModalEditBuilding, setShowOwnerModalEditBuilding] = useState(false)
  const [selectedEditBuildingOwner, setSelectedEditBuildingOwner] = useState(null)
  const [showOwnerModalApartment, setShowOwnerModalApartment] = useState(false)
  const [selectedApartmentOwner, setSelectedApartmentOwner] = useState(null)
  const [showContractOwnerModal, setShowContractOwnerModal] = useState(false)
  const [pendingContractUrl, setPendingContractUrl] = useState('')
  const [selectedContractOwner, setSelectedContractOwner] = useState(null)

  // Inline Owner Profile (owners tab)
  const [selectedOwnerProfile, setSelectedOwnerProfile] = useState(null)
  const [ownerProfileLoading, setOwnerProfileLoading] = useState(false)
  const [ownerProfileEditing, setOwnerProfileEditing] = useState(false)
  const [ownerProfileForm, setOwnerProfileForm] = useState({ name: '', phone: '', phone2: '', default_phone: '', email: '', address: '', notes: '' })
  const [ownerProfileSaving, setOwnerProfileSaving] = useState(false)
  const [ownerProfileTab, setOwnerProfileTab] = useState('listings')
  const [ownerProfileStats, setOwnerProfileStats] = useState({ listings: 0, contracts: 0, archived: 0 })
  const [showAddOwnerToProjectModal, setShowAddOwnerToProjectModal] = useState(false)
  const [ownerDetaching, setOwnerDetaching] = useState(null)
  const [ownerSidebarSearch, setOwnerSidebarSearch] = useState('')

  useEffect(() => {
    if (user && projectId) {
      loadProject()
    }
  }, [user, projectId])

  useEffect(() => { fetchListingTypes() }, [])

  useEffect(() => {
    if (projectId && pageTab === 'contracts') {
      loadContracts()
    }

  }, [pageTab, projectId])

  const loadProject = async () => {
    setLoading(true)
    try {
      const data = await fetchProject(projectId)
      // Ensure all buildings have is_favorite field
      if (data.buildings) {
        data.buildings = data.buildings.map(b => ({
          ...b,
          is_favorite: b.is_favorite || b.isFavorite || false
        }))
      }
      setProject(data)
      // Sync is_favorite flags from backend response into the favorites store so
      // isFavorite(listingId) works correctly without a separate loadFavorites call.
      syncProjectFavorites(data, user?.id)
      setEditForm({
        name: data.name,
        description: data.description || '',
        city: data.city || '',
        lat: data.lat || '',
        lng: data.lng || '',
        status: data.status || 'active',
      })
      setEditImages((data.images || []).map(url => ({ url, file: null })))
    } catch (err) {
      console.error('Failed to load project', err)
    } finally {
      setLoading(false)
    }
  }

  const canEdit = user?.role === 'super_admin' || project?.addedBy === user?.id

  // -- Inline Owner Profile handlers --------------------------------------
  const loadOwnerProfile = async (ownerId) => {
    setOwnerProfileLoading(true)
    setOwnerProfileEditing(false)
    setOwnerProfileTab('listings')

    // Use owner data already in project payload so profile shows immediately,
    // even if the standalone API call later fails (e.g. 403 for another admin's owner).
    const existingOwner = (project?.owners || []).find(o => String(o.id) === String(ownerId))
    const applyOwnerData = (data) => {
      setSelectedOwnerProfile(data)
      setOwnerProfileForm({
        name: data.name || '',
        phone: data.phone || '',
        phone2: data.phone2 || '',
        default_phone: data.default_phone || data.phone || '',
        email: data.email || '',
        address: data.address || '',
        notes: data.notes || '',
      })
    }

    if (existingOwner) {
      applyOwnerData(existingOwner)
      setOwnerProfileLoading(false)
      fetchOwnerProfileStats(ownerId)
    }

    // Also try the dedicated endpoint for the freshest data (with relations).
    try {
      const res = await apiClient.get(`/owners/${ownerId}`)
      const data = res?.data || res
      if (data && data.id) {
        applyOwnerData(data)
        fetchOwnerProfileStats(ownerId)
      }
    } catch {
      // Keep showing project.owners data if API fails; only clear if we had nothing.
      if (!existingOwner) setSelectedOwnerProfile(null)
    } finally {
      setOwnerProfileLoading(false)
    }
  }

  const fetchOwnerProfileStats = async (ownerId) => {
    try {
      const pid = project?.id
      const [l, c, a] = await Promise.all([
        apiClient.get('/listings', { params: { owner_id: ownerId, listing_status: 'available', per_page: 1, ...(pid ? { project_id: pid } : {}) } }),
        apiClient.get('/contracts', { params: { owner_id: ownerId, per_page: 1, ...(pid ? { project_id: pid } : {}) } }),
        apiClient.get('/listings', { params: { owner_id: ownerId, listing_status: 'archived,rented', per_page: 1, ...(pid ? { project_id: pid } : {}) } }),
      ])
      setOwnerProfileStats({
        listings: l?.total ?? l?.data?.length ?? 0,
        contracts: c?.total ?? c?.data?.length ?? 0,
        archived: a?.total ?? a?.data?.length ?? 0,
      })
    } catch { /* silent */ }
  }

  const handleOwnerProfileSave = async (e) => {
    e.preventDefault()
    if (!selectedOwnerProfile) return
    setOwnerProfileSaving(true)
    try {
      const res = await apiClient.put(`/owners/${selectedOwnerProfile.id}`, ownerProfileForm)
      const updated = res?.data || res
      setSelectedOwnerProfile(prev => ({ ...prev, ...updated }))
      // Keep the project owners list in sync so the left sidebar shows fresh data
      setProject(prev => prev ? {
        ...prev,
        owners: (prev.owners || []).map(o => String(o.id) === String(selectedOwnerProfile.id) ? { ...o, ...updated } : o)
      } : prev)
      setOwnerProfileEditing(false)
    } catch (err) {
      alert(err.message || 'Failed to update owner')
    } finally {
      setOwnerProfileSaving(false)
    }
  }

  const handleOwnerProfileDelete = async () => {
    if (!selectedOwnerProfile) return
    if (!confirm(t('owners.confirmDelete') || 'Delete this owner and unlink all listings?')) return
    try {
      await apiClient.delete(`/owners/${selectedOwnerProfile.id}`)
      setSelectedOwnerProfile(null)
      loadProject()
    } catch (err) {
      alert(err.message || 'Failed to delete owner')
    }
  }

  const handleAddOwnerToProject = async (owner) => {
    setShowAddOwnerToProjectModal(false)
    try {
      await attachOwner(project.id, owner.id)
      setProject(prev => {
        if (!prev) return prev
        const alreadyIn = (prev.owners || []).some(o => String(o.id) === String(owner.id))
        if (alreadyIn) return prev
        const updated = [...(prev.owners || []), owner].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
        return { ...prev, owners: updated }
      })
      loadOwnerProfile(owner.id)
    } catch (err) {
      alert(err.message || 'Failed to add owner to project')
    }
  }

  const handleDetachOwnerFromProject = async (ownerId) => {
    if (!confirm(t('owners.confirmRemoveFromProject') || 'Remove this owner from the project?')) return
    setOwnerDetaching(String(ownerId))
    try {
      await detachOwner(project.id, ownerId)
      if (String(selectedOwnerProfile?.id) === String(ownerId)) {
        setSelectedOwnerProfile(null)
      }
      setProject(prev => prev ? {
        ...prev,
        owners: (prev.owners || []).filter(o => String(o.id) !== String(ownerId))
      } : prev)
    } catch (err) {
      alert(err.message || 'Failed to remove owner')
    } finally {
      setOwnerDetaching(null)
    }
  }

  const loadContracts = async () => {
    setContractsLoading(true)
    try {
      const response = await apiClient.get('/contracts', { params: { project_id: projectId, per_page: 500 } })
      const items = Array.isArray(response) ? response : (response.data || [])
      // Use the store's normalizer to ensure all fields (including contract_data spreads) are correct
      const { _normalizeContract } = useContractStore.getState()
      const normalized = items.map(c => _normalizeContract(c))
      setContracts(normalized)
    } catch (err) {
      console.error('Failed to load contracts', err)
    } finally {
      setContractsLoading(false)
    }
  }

  // -- Finance (Step 2) helpers ---------------------------------
  const getCurrencyKey = (currency) => {
    if (!currency) return 'dollar'
    const n = String(currency).toLowerCase()
    if (n.includes('?????') || n.includes('dinar') || n === '?????') return 'dinar'
    if (n.includes('?????') || n.includes('dollar') || n === '?????' || n === '?????') return 'dollar'
    return 'dollar'
  }

  const openFinanceModal = (contract) => {
    setFinanceModalContract(contract)
    const currencyKey = getCurrencyKey(contract.term2Currency)
    setFinancialData({
      companyName: user?.office_name || contract.companyName || t('contracts.companyName'),
      companySubtitle: contract.companySubtitle || t('contracts.subtitle'),
      receiptDate: new Date().toISOString().split('T')[0],
      paymentPurpose: '',
      reason: '',
      totalAmount: String(contract.salePrice || contract.sale_price || ''),
      cashAmount: String(contract.paidAmount || contract.paid_amount || ''),
      remainingAmount: String(contract.remainingAmount || contract.remaining_amount || ''),
      contractNumber: contract.contractNumber || contract.contract_number || '',
      receivedFrom: contract.buyerName || contract.buyer_name || '',
      amount: String(contract.paidAmount || contract.paid_amount || ''),
      currencyType: t(`contracts.${currencyKey}`),
      receiverName: contract.sellerName || contract.seller_name || '',
      payerName: contract.buyerName || contract.buyer_name || '',
      companyPhone1: user?.phone_1 || contract.companyPhone1 || '',
      companyPhone2: user?.phone_2 || contract.companyPhone2 || '',
      companyManager: user?.manager_name || contract.companyManager || '',
      companyCity: user?.address || contract.companyAddress || '',
      companyLogo: user?.office_logo || contract.companyLogo || '',
    })
  }

  const handleFinancialInput = (field, value) => {
    setFinancialData(prev => {
      const newData = { ...prev, [field]: value }
      if (field === 'totalAmount' || field === 'cashAmount') {
        const total = parseFloat(field === 'totalAmount' ? value : newData.totalAmount) || 0
        const cash = parseFloat(field === 'cashAmount' ? value : newData.cashAmount) || 0
        newData.remainingAmount = Math.max(0, total - cash).toString()
        newData.amount = newData.totalAmount
      }
      return newData
    })
  }

  const handleFinancialSave = async () => {
    if (!financeModalContract || !financeModalContract.id) return
    if (!financialData.receivedFrom || !financialData.totalAmount) {
      alert(t('messages.fillRequired') || 'Please fill required fields')
      return
    }
    setIsSavingFinance(true)
    const financePayload = {
      contractNumber: financialData.contractNumber,
      contractDate: financialData.receiptDate,
      type: 'financial_receipt',
      contractStep: 2,
      receivedFrom: financialData.receivedFrom,
      paymentPurpose: financialData.paymentPurpose,
      reason: financialData.reason,
      salePrice: financialData.totalAmount,
      totalAmount: financialData.totalAmount,
      cashAmount: financialData.cashAmount,
      remainingAmount: financialData.remainingAmount,
      receiptDate: financialData.receiptDate,
      term2Currency: financialData.currencyType,
      sellerName: financialData.receiverName,
      buyerName: financialData.payerName,
      companyName: financialData.companyName,
      companyPhone1: financialData.companyPhone1,
      companyPhone2: financialData.companyPhone2,
      companyCity: financialData.companyCity,
      companyAddress: financialData.companyCity,
      companyManager: financialData.companyManager,
      companySubtitle: financialData.companySubtitle,
      companyLogo: financialData.companyLogo,
      buyerSignatureName: financialData.payerName,
      sellerSignatureName: financialData.receiverName,
    }
    try {
      const updatedResp = await apiClient.put(`/contracts/${financeModalContract.id}`, {
        finance_details: financePayload,
        status: 'finished',
      })
      // Normalize the updated contract and refresh local state
      const updatedNormalized = {
        ...updatedResp,
        financeContract: updatedResp.finance_contract || updatedResp.financeContract || financePayload,
        landContract: updatedResp.land_contract || updatedResp.landContract || null,
        contractNumber: updatedResp.contract_number || updatedResp.contractNumber,
        sellerName: updatedResp.seller_name || updatedResp.sellerName || '',
        buyerName: updatedResp.buyer_name || updatedResp.buyerName || '',
        salePrice: updatedResp.sale_price || updatedResp.salePrice || 0,
        contractDate: updatedResp.contract_date || updatedResp.contractDate,
      }
      setContracts(prev => prev.map(c => c.id === financeModalContract.id ? updatedNormalized : c))
      setFinanceModalContract(null)
    } catch (e) {
      console.error('Failed to save finance contract', e)
      alert(t('errors.errorOccurred') + ': ' + (e?.response?.data?.message || e?.message || 'Error'))
    } finally {
      setIsSavingFinance(false)
    }
  }



  const handleRestoreListing = async (listing, restoreExtra) => {
    try {
      if (restoreExtra) {
        if (restoreExtra.isRentalRestore) {
          // Rental: just restore status and price — landlord (original owner) stays the same
          await apiClient.put(`/listings/${listing.id}`, {
            listing_status: 'available',
            price: parseFloat(restoreExtra.price)
          })
        } else {
          // Sale: update to new owner (buyer)
          await restoreProperty(listing.id, restoreExtra.price, restoreExtra.ownerName, restoreExtra.ownerPhone, restoreExtra.ownerId)
        }
      } else {
        await updateProperty(listing.id, { listingStatus: 'available', listing_status: 'available' })
      }
      await loadProject()
    } catch (err) {
      throw err
    }
  }

  // Filter listings by tab (active only)
  const activeListings = () => {
    if (!project?.listings) return []
    return project.listings.filter(l => {
      const ls = l.listingStatus || l.listing_status || 'active'
      return ls !== 'archived' && ls !== 'rented'
    })
  }

  const listingsByTab = () => {
    if (activeTab === 'buildings') return [] // buildings rendered separately
    let all = activeListings()
    if (listingSearch.trim()) {
      const q = listingSearch.trim().toLowerCase()
      all = all.filter(l =>
        l.title?.toLowerCase().includes(q) ||
        l.ownerName?.toLowerCase().includes(q) ||
        l.ownerPhone?.toLowerCase().includes(q) ||
        l.city?.toLowerCase().includes(q)
      )
    }
    if (activeTab !== 'all') {
      all = all.filter(l => l.type?.toLowerCase() === activeTab)
    }
    // Status filter
    if (listingFilters.status !== 'all') {
      all = all.filter(l => l.status === listingFilters.status)
    }
    // Type filter
    if (listingFilters.type !== 'all') {
      all = all.filter(l => l.type === listingFilters.type)
    }
    // Price range filter
    if (listingFilters.priceRange !== 'all') {
      const price = (l) => parseFloat(l.price) || 0
      switch (listingFilters.priceRange) {
        case 'under-100k': all = all.filter(l => price(l) < 100000); break
        case '100k-300k': all = all.filter(l => price(l) >= 100000 && price(l) <= 300000); break
        case '300k-500k': all = all.filter(l => price(l) >= 300000 && price(l) <= 500000); break
        case 'over-500k': all = all.filter(l => price(l) > 500000); break
      }
    }
    return all
  }

  // Favorites = active listings that are favorited (including building favorites)
  const favoriteListings = () => {
    if (!project) return []
    // Direct favorited standalone listings
    const directFav = (project.listings || []).filter(l => isFavorite(l.id, user?.id))
    // Buildings that are fully favorited (building-level)
    const favBuildings = (project.buildings || []).filter(b => isBuildingFavorite(b.id, user?.id))
    // Buildings NOT fully favorited but with individually favorited apartments
    const buildingsWithFavApts = (project.buildings || [])
      .filter(b => !isBuildingFavorite(b.id, user?.id))
      .filter(b => (b.listings || []).some(a => isFavorite(a.id, user?.id)))
    return [...directFav, ...favBuildings, ...buildingsWithFavApts]
  }

  // Archived / rented listings (including building apartments)
  const archivedListings = () => {
    if (!project) return []
    const directArchived = (project.listings || []).filter(l => {
      const ls = l.listingStatus || l.listing_status
      return ls === 'archived' || ls === 'rented'
    })
    const buildingArchived = (project.buildings || []).flatMap(b =>
      (b.apartmentListings || b.apartment_listings || []).filter(a => {
        const ls = a.listingStatus || a.listing_status
        return ls === 'archived' || ls === 'rented'
      })
    )
    return [...directArchived, ...buildingArchived]
  }

  const tabs = [
    { id: 'all', label: t('projects.all') || 'All' },
  ]

  const tabCounts = {
    all: activeListings().length,
  }

  const handleEditSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      let imageUrls = await Promise.all(
        editImages.map(img => img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url))
      )
      const updated = await updateProject(projectId, { ...editForm, images: imageUrls })
      setProject(prev => ({ ...prev, ...updated }))
      setShowEditModal(false)
    } catch (err) {
      alert(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleAddListingSubmit = async (e) => {
    e.preventDefault()
    setAddListingSaving(true)
    setAddListingImageError('')
    try {
      const imageUrls = await Promise.all(
        addListingImages.map(img => img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url))
      )
      await addProperty({
        ...addListingForm,
        title: addListingForm.title || project.name,
        projectId: parseInt(projectId),
        lat: project.lat,
        lng: project.lng,
        city: project.city,
        images: imageUrls,
        ownerId: selectedListingOwner?.id || undefined,
        ownerName: selectedListingOwner?.name || '',
        ownerPhone: selectedListingOwner?.phone || '',
      })
      setShowAddListingModal(false)
      setSelectedListingOwner(null)
      setAddListingForm({
        type: 'Villa', status: 'Sale', price: '', area: '', areaNumber: '',
        rooms: '', bedrooms: '', bathrooms: '', floors: '',
        facing: 'North', description: '', yearBuilt: '',
      })
      setAddListingImages([])
      await loadProject()
    } catch (err) {
      setAddListingImageError(err.message || 'Failed to save listing')
    } finally {
      setAddListingSaving(false)
    }
  }

  const handleRemove = async (listingId) => {
    if (!confirm(t('projects.confirmRemoveListing') || 'Remove this listing from project?')) return
    try {
      await removeListing(projectId, listingId)
      setProject(prev => ({
        ...prev,
        listings: prev.listings.filter(l => l.id !== listingId),
      }))
    } catch (err) {
      alert(err.message)
    }
  }

  const handleEditListing = (listing) => {
    setEditListingData({ ...listing })
    setEditListingImages((listing.images || []).map(url => ({ url, file: null })))
    if (listing.owner) {
      setSelectedEditListingOwner(listing.owner)
    } else if (listing.ownerId || listing.owner_id) {
      setSelectedEditListingOwner({ id: listing.ownerId || listing.owner_id, name: listing.ownerName || listing.owner_name, phone: listing.ownerPhone || listing.owner_phone })
    } else {
      setSelectedEditListingOwner(null)
    }
    setShowEditListingModal(true)
  }

  const handleEditListingSave = async (e) => {
    e.preventDefault()
    if (!editListingData) return
    setEditListingSaving(true)
    try {
      const imageUrls = await Promise.all(
        editListingImages.map(img => img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url))
      )
      await updateProperty(editListingData.id, {
        title: editListingData.title,
        price: parseFloat(editListingData.price) || 0,
        area: parseFloat(editListingData.area) || 0,
        ownerId: selectedEditListingOwner?.id || undefined,
        ownerName: selectedEditListingOwner?.name || editListingData.ownerName || '',
        ownerPhone: selectedEditListingOwner?.phone || editListingData.ownerPhone || '',
        status: editListingData.status,
        rooms: parseInt(editListingData.rooms) || 0,
        bedrooms: parseInt(editListingData.bedrooms) || 0,
        bathrooms: parseInt(editListingData.bathrooms) || 0,
        floors: parseInt(editListingData.floors) || 0,
        facing: editListingData.facing || '',
        areaNumber: editListingData.areaNumber || '',
        description: editListingData.description || '',
        images: imageUrls,
      })
      setShowEditListingModal(false)
      setEditListingData(null)
      setSelectedEditListingOwner(null)
      await loadProject()
    } catch (err) {
      alert(err.message)
    } finally {
      setEditListingSaving(false)
    }
  }

  const handleDeleteListing = (id) => {
    setDeleteListingId(id)
    setShowDeleteModal(true)
  }

  const confirmDeleteListing = async () => {
    if (!deleteListingId) return
    setIsDeleting(true)
    try {
      await deleteProperty(deleteListingId)
      setShowDeleteModal(false)
      setDeleteListingId(null)
      await loadProject()
    } catch (err) {
      alert(err.message)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleContractClick = (listing) => {
    const contractUrl = listing.status === 'Rent'
      ? `/listings/rent/${listing.id}`
      : `/listings/sale/${listing.id}`

    setPendingContractUrl(contractUrl)
    setShowContractOwnerModal(true)
  }

  const goToContractWithOwner = (ownerId) => {
    if (!ownerId || !pendingContractUrl) return
    const separator = pendingContractUrl.includes('?') ? '&' : '?'
    navigate(`${pendingContractUrl}${separator}owner_id=${ownerId}`)
    setPendingContractUrl('')
  }

  const handleArchiveListing = (listing) => {
    setArchiveListingId(listing.id)
    setShowArchiveModal(true)
  }

  const handleArchiveSubmit = () => {
    if (archiveListingId && archiveData.ownerName && archiveData.ownerPhone && archiveData.soldPrice) {
      archiveProperty(archiveListingId, archiveData.ownerName, archiveData.ownerPhone, parseFloat(archiveData.soldPrice))
      setShowArchiveModal(false)
      setArchiveListingId(null)
      setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
      loadProject()
    }
  }

  const closeArchiveModal = () => {
    setShowArchiveModal(false)
    setArchiveListingId(null)
    setArchiveData({ ownerName: '', ownerPhone: '', soldPrice: '' })
  }

  // -- Building handlers --------------------------------------
  const handleAddBuildingSubmit = async (e) => {
    e.preventDefault()
    setAddBuildingError('')
    setAddBuildingSaving(true)
    try {
      const imageUrls = await Promise.all(
        buildingImages.map(img => img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url))
      )
      await addProjectBuilding(parseInt(projectId), {
        ...buildingForm,
        totalFloors: buildingForm.totalFloors ? parseInt(buildingForm.totalFloors) : undefined,
        yearBuilt: buildingForm.yearBuilt ? parseInt(buildingForm.yearBuilt) : undefined,
        priority: buildingForm.priority !== '' ? parseInt(buildingForm.priority) : 0,
        images: imageUrls,
        ownerId: selectedBuildingOwner?.id || undefined,
        ownerName: selectedBuildingOwner?.name || '',
        ownerPhone: selectedBuildingOwner?.phone || '',
      })
      setShowAddBuildingModal(false)
      setSelectedBuildingOwner(null)
      resetBuildingForm()
      await loadProject()
    } catch (err) {
      const msg = err?.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(', ')
        : (err.message || 'Failed to create building')
      setAddBuildingError(msg)
    } finally {
      setAddBuildingSaving(false)
    }
  }

  const resetBuildingForm = () => {
    setBuildingForm({
      name: '', city: '', country: '', district: '', fullAddress: '', areaNumber: '',
      totalFloors: '', yearBuilt: '', ownerName: '', ownerPhone: '', description: '', priority: '0',
    })
    setBuildingImages([])
  }

  const openBuildingApartments = async (building) => {
    setSelectedBuilding(building)
    setSelectedBuildingIsListing(false)
    setShowApartmentsModal(true)
    await loadBuildingApartments(building.id)
  }

  const openListingBuildingApartments = async (listing) => {
    setSelectedBuilding({
      id: listing.id,
      name: listing.title,
      totalFloors: listing.floors || 0,
      city: listing.city,
      country: '',
      district: '',
      fullAddress: '',
      listingsCount: 0,
    })
    setSelectedBuildingIsListing(true)
    setShowApartmentsModal(true)
    await loadListingBuildingApartments(listing.id)
  }

  const loadListingBuildingApartments = async (listingId) => {
    setApartmentsLoading(true)
    try {
      const res = await fetchApartmentsPaginated(listingId, 1, 1000, false, false)
      setBuildingApartments(res.data || [])
    } catch (err) {
      console.error('Failed to load apartments', err)
    } finally {
      setApartmentsLoading(false)
    }
  }

  const loadBuildingApartments = async (buildingId) => {
    setApartmentsLoading(true)
    try {
      const res = await fetchApartmentsPaginated(buildingId, 1, 1000, true, false)
      setBuildingApartments(res.data || [])
    } catch (err) {
      console.error('Failed to load apartments', err)
    } finally {
      setApartmentsLoading(false)
    }
  }

  const handleEditApartment = (apartment) => {
    setEditApartmentData({ ...apartment })
    setEditApartmentImages((apartment.images || []).map(url => ({ url, file: null })))
    if (apartment.owner) {
      setSelectedEditApartmentOwner(apartment.owner)
    } else if (apartment.ownerId || apartment.owner_id) {
      setSelectedEditApartmentOwner({ id: apartment.ownerId || apartment.owner_id, name: apartment.ownerName || apartment.owner_name, phone: apartment.ownerPhone || apartment.owner_phone })
    } else {
      setSelectedEditApartmentOwner(null)
    }
    setShowEditApartmentModal(true)
  }

  const handleEditApartmentSave = async (e) => {
    e.preventDefault()
    if (!editApartmentData) return
    setEditApartmentSaving(true)
    try {
      const imageUrls = await Promise.all(
        editApartmentImages.map(img => img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url))
      )
      await updateProperty(editApartmentData.id, {
        title: editApartmentData.title,
        unitNumber: editApartmentData.unitNumber,
        type: editApartmentData.type,
        status: editApartmentData.status,
        price: parseFloat(editApartmentData.price) || 0,
        area: parseFloat(editApartmentData.area) || 0,
        rooms: parseInt(editApartmentData.rooms) || 0,
        bedrooms: parseInt(editApartmentData.bedrooms) || 0,
        bathrooms: parseInt(editApartmentData.bathrooms) || 0,
        floors: parseInt(editApartmentData.floors) || 0,
        facing: editApartmentData.facing || '',
        description: editApartmentData.description || '',
        ownerId: selectedEditApartmentOwner?.id || undefined,
        ownerName: selectedEditApartmentOwner?.name || editApartmentData.ownerName || '',
        ownerPhone: selectedEditApartmentOwner?.phone || editApartmentData.ownerPhone || '',
        images: imageUrls,
      })
      setShowEditApartmentModal(false)
      setEditApartmentData(null)
      setSelectedEditApartmentOwner(null)
      if (selectedBuildingIsListing) {
        await loadListingBuildingApartments(selectedBuilding.id)
      } else {
        await loadBuildingApartments(selectedBuilding.id)
      }
    } catch (err) {
      alert(err.message)
    } finally {
      setEditApartmentSaving(false)
    }
  }

  const handleDeleteApartment = async (aptId) => {
    if (!confirm(t('listings.confirmDelete') || 'Delete this unit?')) return
    try {
      await deleteProperty(aptId)
      if (selectedBuildingIsListing) {
        await loadListingBuildingApartments(selectedBuilding.id)
      } else {
        await loadBuildingApartments(selectedBuilding.id)
      }
    } catch (err) {
      alert(err.message)
    }
  }

  // NEW: Open owner selection FIRST when adding apartment to building
  const handleStartAddApartment = () => {
    setSelectedApartmentOwner(null) // Reset owner selection
    setApartmentForm({ // Reset form
      title: '', unitNumber: '', type: 'Apartment', status: 'Sale', price: '', area: '',
      rooms: '', bedrooms: '', bathrooms: '', floors: '', facing: 'North',
      ownerName: '', ownerPhone: '', description: '',
    })
    setApartmentImages([]) // Reset images
    setAddApartmentError('') // Clear any previous errors
    // Open owner modal FIRST (not apartment form)
    setShowOwnerModalApartment(true)
  }

  const handleAddApartmentSubmit = async (e) => {
    e.preventDefault()
    if (!selectedBuilding) return
    if (!selectedApartmentOwner) {
      setAddApartmentError(t('errors.ownerRequired') || 'Please select an owner profile before adding a listing.')
      return
    }
    setAddApartmentError('')
    setAddApartmentSaving(true)
    const type = apartmentForm.type
    const showLiving = typeAllows(type, 'bedrooms')
    const showStudioBath = typeAllows(type, 'bathrooms') && !typeAllows(type, 'bedrooms')
    const showFloorFacing = typeAllows(type, 'floors')
    try {
      const imageUrls = await Promise.all(
        apartmentImages.map(img => img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url))
      )
      const aptData = {
        title: apartmentForm.title || `Unit ${apartmentForm.unitNumber}`,
        unit_number: apartmentForm.unitNumber,
        type,
        status: apartmentForm.status,
        price: parseFloat(apartmentForm.price) || 0,
        area: parseFloat(apartmentForm.area) || 0,
        rooms: showLiving ? (parseInt(apartmentForm.rooms) || 0) : 0,
        bedrooms: showLiving ? (parseInt(apartmentForm.bedrooms) || 0) : 0,
        bathrooms: (showLiving || showStudioBath) ? (parseInt(apartmentForm.bathrooms) || 0) : 0,
        floors: showFloorFacing ? (parseInt(apartmentForm.floors) || 0) : 0,
        facing: showFloorFacing ? apartmentForm.facing : null,
        ownerName: selectedApartmentOwner?.name || apartmentForm.ownerName || '',
        ownerPhone: selectedApartmentOwner?.phone || apartmentForm.ownerPhone || '',
        ownerId: selectedApartmentOwner?.id || undefined,
        description: apartmentForm.description,
        city: selectedBuilding.city,
        country: selectedBuilding.country,
        district: selectedBuilding.district,
        full_address: selectedBuilding.fullAddress,
        images: imageUrls,
      }
      if (selectedBuildingIsListing) {
        await addProperty({
          ...aptData,
          parentListingId: selectedBuilding.id,
          projectId: parseInt(projectId),
        })
        await loadListingBuildingApartments(selectedBuilding.id)
      } else {
        await addListingToBuilding(selectedBuilding.id, aptData)
        await loadBuildingApartments(selectedBuilding.id)
      }
      setShowAddApartmentModal(false)
      setSelectedApartmentOwner(null)
      setApartmentForm({
        title: '', unitNumber: '', type: 'Apartment', status: 'Sale', price: '', area: '',
        rooms: '', bedrooms: '', bathrooms: '', floors: '', facing: 'North',
        ownerName: '', ownerPhone: '', description: '',
      })
      setApartmentImages([])
      setApartmentReloadKey(k => k + 1)
    } catch (err) {
      const msg = err?.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(', ')
        : (err.message || 'Failed to add apartment')
      setAddApartmentError(msg)
    } finally {
      setAddApartmentSaving(false)
    }
  }

  const nextBuildingImage = (buildingId, total) =>
    setBuildingCardImageIndices(prev => ({ ...prev, [buildingId]: ((prev[buildingId] || 0) + 1) % total }))
  const prevBuildingImage = (buildingId, total) =>
    setBuildingCardImageIndices(prev => ({ ...prev, [buildingId]: ((prev[buildingId] || 0) - 1 + total) % total }))

  // PropertyCard helper functions
  const getCardImageIndex = (propertyId) => cardImageIndices[propertyId] || 0
  const nextCardImage = (propertyId, total) =>
    setCardImageIndices(prev => ({ ...prev, [propertyId]: ((prev[propertyId] || 0) + 1) % total }))
  const prevCardImage = (propertyId, total) =>
    setCardImageIndices(prev => ({ ...prev, [propertyId]: ((prev[propertyId] || 0) - 1 + total) % total }))

  const handleOpenImageGallery = (propertyId, imageIndex) => {
    const listing = (project?.listings || []).find(l => l.id === propertyId)
    if (!listing) return
    const imgs = Array.isArray(listing.images) && listing.images.length > 0 ? listing.images : (listing.image ? [listing.image] : [])
    if (imgs.length === 0) return
    setGalleryImages(imgs)
    setGalleryIndex(imageIndex || 0)
    setShowImageGallery(true)
  }

  const handleViewOnMap = (property) => {
    if (property.lat && property.lng) {
      navigate(`/map?lat=${property.lat}&lng=${property.lng}&zoom=17`)
    }
  }

  const handleDeleteBuilding = async (buildingId) => {
    if (!confirm(t('projects.confirmDeleteBuilding') || 'Delete this building and all its apartments?')) return
    try {
      await apiClient.delete(`/buildings/${buildingId}`)
      setProject(prev => ({
        ...prev,
        buildings: (prev.buildings || []).filter(b => b.id !== buildingId)
      }))
    } catch (err) {
      alert(err.message)
    }
  }

  const handleEditBuildingSubmit = async (e) => {
    e.preventDefault()
    if (!editBuildingData) return
    setEditBuildingSaving(true)
    try {
      const imageUrls = await Promise.all(
        editBuildingImages.map(img => img.file ? apiClient.uploadImage(img.file) : Promise.resolve(img.url))
      )
      await apiClient.put(`/buildings/${editBuildingData.id}`, {
        name: editBuildingData.name,
        city: editBuildingData.city,
        country: editBuildingData.country,
        district: editBuildingData.district,
        fullAddress: editBuildingData.fullAddress,
        areaNumber: editBuildingData.areaNumber,
        totalFloors: editBuildingData.totalFloors ? parseInt(editBuildingData.totalFloors) : undefined,
        yearBuilt: editBuildingData.yearBuilt ? parseInt(editBuildingData.yearBuilt) : undefined,
        ownerName: selectedEditBuildingOwner?.name || editBuildingData.ownerName || '',
        ownerPhone: selectedEditBuildingOwner?.phone || editBuildingData.ownerPhone || '',
        ownerId: selectedEditBuildingOwner?.id || undefined,
        description: editBuildingData.description,
        priority: editBuildingData.priority !== '' ? parseInt(editBuildingData.priority) : 0,
        images: imageUrls,
      })
      setShowEditBuildingModal(false)
      setEditBuildingData(null)
      setEditBuildingImages([])
      setSelectedEditBuildingOwner(null)
      await loadProject()
    } catch (err) {
      alert(err.message || 'Failed to update building')
    } finally {
      setEditBuildingSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 size={36} className="animate-spin text-primary" />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3">
        <Building2 size={48} className="text-gray-300" />
        <p className="text-gray-500">{t('projects.notFound') || 'Project not found'}</p>
        <button onClick={() => navigate('/projects')} className="px-4 py-2 bg-primary text-white rounded-xl text-sm">
          {t('projects.backToProjects') || '? Back to Projects'}
        </button>
      </div>
    )
  }

  const displayedListings = listingsByTab()

  // Pagination for listings
  const listingTotalItems = displayedListings.length
  const paginatedListings = displayedListings.slice(
    (listingCurrentPage - 1) * listingItemsPerPage,
    listingCurrentPage * listingItemsPerPage
  )

  // Active filters count
  const listingActiveFiltersCount = [listingFilters.type, listingFilters.status, listingFilters.priceRange].filter(f => f !== 'all').length

  // Shared prop bundle for PropertyCard / PropertyListItem
  const listingCardProps = {
    user,
    isFavorite,
    onToggleFavorite: (propertyId) => toggleFavorite(propertyId, user?.id),
    onOpenGallery: handleOpenImageGallery,
    onViewOnMap: handleViewOnMap,
    onEdit: canEdit ? handleEditListing : null,
    onDelete: canEdit ? (propertyId) => handleDeleteListing(propertyId) : null,
    onContract: canEdit ? handleContractClick : null,
    onArchive: canEdit ? handleArchiveListing : null,
    onShowApartments: (property) => {
      if (property.type === 'Building') openListingBuildingApartments(property)
    },
    getCardImageIndex,
    nextCardImage,
    prevCardImage,
    adminMap: {},
    t,
    can,
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* -- HERO BANNER -- */}
      <div className="relative bg-gray-900 overflow-hidden" style={{ height: '260px' }}>
        {project.images && project.images.length > 0 ? (
          <img src={project.images[imageIndex]} alt={project.name}
            className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/70 via-primary/40 to-indigo-900/60" />
        )}
        {/* Dark gradient overlay for text readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />

        {/* Image navigation */}
        {project.images && project.images.length > 1 && (
          <>
            <button onClick={() => setImageIndex(prev => prev === 0 ? project.images.length - 1 : prev - 1)}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white rounded-full transition-all">
              <ChevronLeft size={20} />
            </button>
            <button onClick={() => setImageIndex(prev => prev === project.images.length - 1 ? 0 : prev + 1)}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white rounded-full transition-all">
              <ChevronRight size={20} />
            </button>
            <div className="absolute bottom-16 start-1/2 -translate-x-1/2 flex gap-1.5">
              {project.images.slice(0, 7).map((_, idx) => (
                <button key={idx} onClick={() => setImageIndex(idx)}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${idx === imageIndex ? 'bg-white w-4' : 'bg-white/50'}`} />
              ))}
            </div>
          </>
        )}

        {/* Back button — top left */}
        <button onClick={() => navigate('/projects')}
          className="absolute top-4 start-4 flex items-center gap-1.5 bg-black/40 hover:bg-black/60 backdrop-blur-sm text-white px-3 py-1.5 rounded-xl text-sm transition-all border border-white/10">
          <ChevronLeft size={16} /> {t('actions.back') || 'Back'}
        </button>

        {/* Status + Edit — top right */}
        <div className="absolute top-4 end-4 flex items-center gap-2">
          <span className={`px-2.5 py-1 rounded-full text-xs font-bold backdrop-blur-sm ${
            project.status === 'completed' ? 'bg-green-500/90 text-white' : 'bg-blue-500/90 text-white'
          }`}>
            {project.status === 'completed' ? (t('projects.completed') || 'Completed') : (t('projects.active') || 'Active')}
          </span>
          {canEdit && (
            <button onClick={() => setShowEditModal(true)}
              className="flex items-center gap-1 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white px-2.5 py-1 rounded-xl text-xs font-medium border border-white/10 transition-all">
              <Edit3 size={12} /> {t('actions.edit') || 'Edit'}
            </button>
          )}
        </div>

        {/* Project name + meta overlaid at bottom */}
        <div className="absolute bottom-0 start-0 end-0 px-5 pb-5 pt-8">
          <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight drop-shadow-lg mb-1.5">{project.name}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-white/80">
            {project.developerName && (
              <span className="flex items-center gap-1.5">
                <Users size={13} className="text-white/60" /> {project.developerName}
              </span>
            )}
            {project.city && (
              <span className="flex items-center gap-1.5">
                <MapPin size={13} className="text-white/60" />
                {project.city}{project.country && `, ${project.country}`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* -- STATS BAR -- */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-3">
          <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto">
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div className="flex items-center gap-2 shrink-0">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Home size={15} className="text-primary" />
                </div>
                <div>
                  <p className="text-lg font-black text-gray-900 leading-none">{tabCounts.all}</p>
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{t('nav.listings') || 'Listings'}</p>
                </div>
              </div>
              {(project.buildings || []).length > 0 && (
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                    <Building2 size={15} className="text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-lg font-black text-gray-900 leading-none">{(project.buildings || []).length}</p>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{t('property.building') || 'Buildings'}</p>
                  </div>
                </div>
              )}
              {archivedListings().length > 0 && (
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                    <Archive size={15} className="text-red-400" />
                  </div>
                  <div>
                    <p className="text-lg font-black text-gray-900 leading-none">{archivedListings().length}</p>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{t('nav.archive') || 'Sold'}</p>
                  </div>
                </div>
              )}
              {project.description && (
                <p className="text-sm text-gray-500 truncate hidden sm:block flex-1">{project.description}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* -- STICKY PAGE TABS -- */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-0 overflow-x-auto">
            {[
              { id: 'listings', label: t('projects.listings') || 'Listings', icon: <Home size={13} />, count: tabCounts.all },
              { id: 'favorites', label: t('nav.favorites') || 'Favorites', icon: <Heart size={13} />, count: favoriteListings().length },
              { id: 'archive', label: t('nav.archive') || 'Archive', icon: <Archive size={13} />, count: archivedListings().length },
              { id: 'contracts', label: t('nav.contracts') || 'Contracts', icon: <ScrollText size={13} />, count: contracts.length },
              { id: 'owners', label: t('navigation.owners') || 'Owners', icon: <Users size={13} />, count: (project?.owners || []).length },
            ].map(tab => (
              <button key={tab.id} onClick={() => setPageTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-3.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  pageTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-200'
                }`}>
                {tab.icon} {tab.label}
                {(tab.count > 0 || tab.id === 'listings') && (
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                    pageTab === tab.id ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* -- MAIN CONTENT -- */}
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-5">

        {/* -- LISTINGS TAB -- */}
        {pageTab === 'listings' && (
          <>
            {/* Search + Filters + View toggle + Add buttons */}
            <div className="flex flex-col md:flex-row gap-3 mb-4">
              <div className="relative flex-1 group">
                <Search size={17} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" />
                <input type="text" value={listingSearch} onChange={e => { setListingSearch(e.target.value); setListingCurrentPage(1) }}
                  placeholder={t('listings.searchPlaceholder') || 'Search listings\u2026'}
                  className="w-full ps-10 pe-4 py-2.5 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-medium placeholder:text-gray-400 shadow-sm" />
                {listingSearch && (
                  <button onClick={() => { setListingSearch(''); setListingCurrentPage(1) }}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Filter Toggle */}
              <button onClick={() => setShowListingFilters(!showListingFilters)}
                className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl border transition-all font-black text-[11px] uppercase tracking-widest shadow-sm whitespace-nowrap ${
                  showListingFilters || listingActiveFiltersCount > 0
                    ? 'bg-primary text-white border-primary shadow-primary/20'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}>
                <SlidersHorizontal size={16} />
                <span>{t('listings.filters') || 'Filters'}</span>
                {listingActiveFiltersCount > 0 && (
                  <span className={`w-5 h-5 flex items-center justify-center text-[10px] rounded-full ring-2 ring-white/20 ${showListingFilters ? 'bg-white text-primary' : 'bg-primary text-white'}`}>
                    {listingActiveFiltersCount}
                  </span>
                )}
              </button>

              {/* View Mode Toggle */}
              <div className="flex items-center bg-gray-100 rounded-lg p-1">
                <button onClick={() => setListingViewMode('grid')}
                  className={`p-2 rounded-md transition-colors ${listingViewMode === 'grid' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
                  <LayoutGrid size={18} />
                </button>
                <button onClick={() => setListingViewMode('list')}
                  className={`p-2 rounded-lg transition-all ${listingViewMode === 'list' ? 'bg-white text-primary shadow-sm ring-1 ring-gray-200' : 'text-gray-400 hover:text-gray-600'}`}>
                  <List size={18} />
                </button>
              </div>

              {canEdit && (
                <button onClick={() => setShowOwnerModalListing(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-blue-700 text-white rounded-2xl text-sm font-bold transition-all shadow-sm shadow-primary/20 whitespace-nowrap">
                  <Plus size={15} /> {t('property.addListing') || 'Add Listing'}
                </button>
              )}
            </div>

            {/* Filter Options Panel */}
            {showListingFilters && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5 p-5 bg-gray-50/50 rounded-2xl border border-gray-100 animate-in slide-in-from-top-2 duration-300">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ps-1">{t('listings.typeFilter') || 'Type'}</label>
                  <TypeSelect value={listingFilters.type === 'all' ? '' : listingFilters.type}
                    onChange={(name) => { setListingFilters(f => ({ ...f, type: name || 'all' })); setListingCurrentPage(1) }}
                    showAll allLabel={t('listings.allTypes') || 'All Types'}
                    excludeSubunits
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-bold shadow-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ps-1">{t('listings.statusFilter') || 'Status'}</label>
                  <select value={listingFilters.status}
                    onChange={(e) => { setListingFilters(f => ({ ...f, status: e.target.value })); setListingCurrentPage(1) }}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-bold shadow-sm">
                    <option value="all">{t('listings.allStatus') || 'All Status'}</option>
                    <option value="Sale">{t('property.forSale') || 'For Sale'}</option>
                    <option value="Rent">{t('property.forRent') || 'For Rent'}</option>
                  </select>
                </div>
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ps-1">{t('listings.priceFilter') || 'Price Range'}</label>
                  <select value={listingFilters.priceRange}
                    onChange={(e) => { setListingFilters(f => ({ ...f, priceRange: e.target.value })); setListingCurrentPage(1) }}
                    className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-bold shadow-sm">
                    <option value="all">{t('listings.allPrices') || 'All Prices'}</option>
                    <option value="under-100k">{t('listings.under100k') || 'Under $100K'}</option>
                    <option value="100k-300k">{t('listings.100k300k') || '$100K - $300K'}</option>
                    <option value="300k-500k">{t('listings.300k500k') || '$300K - $500K'}</option>
                    <option value="over-500k">{t('listings.over500k') || 'Over $500K'}</option>
                  </select>
                </div>
              </div>
            )}

            {/* Sub-type filter chips */}
            {(tabCounts.villa > 0 || tabCounts.buildings > 0) && (
              <div className="flex items-center gap-2 mb-5 pb-4 border-b border-gray-100 overflow-x-auto">
                {tabs.filter(tab => tab.id === 'all' || tabCounts[tab.id] > 0).map(tab => (
                  <button key={tab.id} onClick={() => { setActiveTab(tab.id); setListingCurrentPage(1) }}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-2xl text-sm font-semibold whitespace-nowrap transition-all ${
                      activeTab === tab.id
                        ? 'bg-primary text-white shadow-sm shadow-primary/20'
                        : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                    }`}>
                    {tab.label}
                    <span className={`text-xs font-black px-1.5 py-0.5 rounded-full ${
                      activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {tabCounts[tab.id]}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Unified cards grid - buildings + listings */}
            {(((activeTab === 'all' || activeTab === 'buildings') && (project?.buildings || []).length > 0) ||
              (activeTab !== 'buildings' && displayedListings.length > 0)) && (
              <div className={
                listingViewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6 sm:gap-8'
                  : 'flex flex-col gap-6 max-w-5xl mx-auto'
              }>
                {/* Building cards */}
                {(activeTab === 'all' || activeTab === 'buildings') && listingViewMode === 'grid' && (project?.buildings || []).sort((a, b) => a.priority - b.priority).map(building => {
                      const bImgs = building.images && building.images.length > 0 ? building.images : []
                      const bIdx = buildingCardImageIndices[building.id] || 0
                      const favorited = isBuildingFavorite(building.id, user?.id)
                      return (
                        <div key={building.id} className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 group flex flex-col h-full">
                          {/* Image Section */}
                          <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                            {bImgs.length > 0 ? (
                              <img src={bImgs[bIdx]} alt={building.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
                                onClick={() => openBuildingApartments(building)} />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-50 to-indigo-100 cursor-pointer"
                                onClick={() => openBuildingApartments(building)}>
                                <Building2 size={48} className="text-indigo-300" />
                              </div>
                            )}
                            {bImgs.length > 1 && (
                              <>
                                <button onClick={(e) => { e.stopPropagation(); prevBuildingImage(building.id, bImgs.length) }}
                                  className="absolute start-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                                  <ChevronLeft size={18} className="text-gray-700" />
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); nextBuildingImage(building.id, bImgs.length) }}
                                  className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                                  <ChevronRight size={18} className="text-gray-700" />
                                </button>
                                <div className="absolute bottom-3 start-1/2 -translate-x-1/2 flex gap-1">
                                  {bImgs.slice(0, 5).map((_, idx) => (
                                    <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === bIdx ? 'bg-white' : 'bg-white/50'}`} />
                                  ))}
                                </div>
                              </>
                            )}
                            <div className="absolute top-3 start-3 end-3 flex justify-between items-start">
                              <div className="flex flex-col gap-1">
                                {building.priority > 0 && (
                                  <span className="flex items-center gap-1 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                    <Star size={9} fill="currentColor" /> #{building.priority}
                                  </span>
                                )}
                                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-indigo-600 text-white">
                                  {t('property.building') || 'Building'}
                                </span>
                              </div>
                              <button onClick={() => toggleBuildingFavorite(building.id, user?.id)}
                                className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${favorited ? 'bg-red-500 text-white' : 'bg-white/90 text-gray-600 hover:bg-white hover:text-red-500'}`}>
                                <Heart size={16} className={favorited ? 'fill-current' : ''} />
                              </button>
                            </div>
                            <button onClick={() => openBuildingApartments(building)}
                              className="absolute bottom-3 end-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                              <Maximize2 size={14} className="text-gray-700" />
                            </button>
                          </div>
                          <div className="p-2 sm:p-3 flex flex-col flex-1 bg-white">
                            <h3 className="text-[13px] font-bold text-gray-900 mb-1 line-clamp-1 leading-tight">{building.name}</h3>
                            {(building.city || building.fullAddress) && (
                              <div className="flex items-center text-[11px] text-gray-500 mb-2 truncate">
                                <MapPin className="me-1 flex-shrink-0 text-gray-400 w-3 h-3" />
                                <span className="truncate">{building.city || building.fullAddress}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-3 text-[11px] text-gray-600 mb-2.5 pb-2 border-b border-gray-50">
                              {building.totalFloors > 0 && (
                                <div className="flex items-center gap-1"><Layers className="text-gray-400 w-3 h-3" /><span>{building.totalFloors} {t('property.floors') || 'fl.'}</span></div>
                              )}
                              <div className="flex items-center gap-1">
                                <Building className="text-blue-400 w-3 h-3" />
                                <span className="font-medium">{building.listingsCount} {t('nav.listings') || 'units'}</span>
                              </div>
                              {building.yearBuilt && (
                                <div className="flex items-center gap-1 text-gray-400"><Calendar className="w-3 h-3" /><span>{building.yearBuilt}</span></div>
                              )}
                            </div>
                            {building.ownerName && (
                              <div className="mb-3 bg-gray-50/50 p-1.5 rounded-lg border border-gray-100/50">
                                <div className="flex items-start gap-1.5 mb-0.5">
                                  <div className="w-1.5 h-1.5 rounded-full bg-primary/40 mt-1 flex-shrink-0"></div>
                                  <p className="text-[11px] font-bold text-gray-900 leading-tight break-words">{building.ownerName}</p>
                                </div>
                                {building.ownerPhone && <p className="text-[10px] text-primary font-medium ps-3">{building.ownerPhone}</p>}
                              </div>
                            )}
                            <div className="mt-auto space-y-1.5">
                              {canEdit && (
                                <div className="flex gap-1.5 items-center justify-end">
                                  <button onClick={() => {
                                    setEditBuildingData(building)
                                    if (building.owner) {
                                      setSelectedEditBuildingOwner(building.owner)
                                    } else if (building.ownerName || building.owner_name) {
                                      setSelectedEditBuildingOwner({ name: building.ownerName || building.owner_name, phone: building.ownerPhone || building.owner_phone })
                                    } else {
                                      setSelectedEditBuildingOwner(null)
                                    }
                                    setShowEditBuildingModal(true)
                                  }}
                                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                                    title={t('actions.edit') || 'Edit'}><Edit size={14} /></button>
                                  <button onClick={() => handleDeleteBuilding(building.id)}
                                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                    title={t('actions.delete') || 'Delete'}><Trash2 size={14} /></button>
                                </div>
                              )}
                              <button onClick={() => openBuildingApartments(building)}
                                className="w-full px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200">
                                <Building size={14} /> {t('property.viewApartments') || 'View Apartments'} ({building.listingsCount})
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                })}
                {/* Listing cards — using shared PropertyCard / PropertyListItem */}
                {activeTab !== 'buildings' && paginatedListings.map(listing => (
                  listingViewMode === 'grid' ? (
                    <div key={listing.id} className="animate-in fade-in slide-in-from-bottom-3 duration-500 h-full">
                      <PropertyCard property={listing} {...listingCardProps} />
                    </div>
                  ) : (
                    <div key={listing.id} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                      <PropertyListItem property={listing} {...listingCardProps} />
                    </div>
                  )
                ))}
              </div>
            )}

            {/* Pagination */}
            {activeTab !== 'buildings' && listingTotalItems > listingItemsPerPage && (
              <div className="mt-6">
                <Pagination
                  currentPage={listingCurrentPage}
                  totalItems={listingTotalItems}
                  itemsPerPage={listingItemsPerPage}
                  onPageChange={setListingCurrentPage}
                />
              </div>
            )}

            {/* Empty state */}
            {activeTab === 'buildings' && (project?.buildings || []).length === 0 && (
              <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
                <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-indigo-50 rounded-2xl">
                  <Building2 size={28} className="text-indigo-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{t('projects.noBuildings') || 'No Buildings Yet'}</h3>
                <p className="text-sm text-gray-500 mb-5">{t('projects.noBuildingsHint') || 'Add a building to manage apartments inside this project.'}</p>
                {canEdit && (
                  <button onClick={() => setShowAddBuildingModal(true)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-2xl text-sm font-bold shadow-sm shadow-indigo-600/20">
                    <Plus size={15} /> {t('property.building') || 'Add Building'}
                  </button>
                )}
              </div>
            )}
            {activeTab !== 'buildings' && displayedListings.length === 0 && (project?.buildings || []).length === 0 && !listingSearch && (
              <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
                <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl border border-gray-100">
                  <Home size={28} className="text-gray-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{t('listings.noProperties') || 'No Listings Yet'}</h3>
                <p className="text-sm text-gray-500 mb-5">{t('dashboard.noProperties') || 'Start adding villas or buildings to this project.'}</p>
              </div>
            )}
            {(listingSearch || listingActiveFiltersCount > 0) && displayedListings.length === 0 && (
              <div className="bg-white rounded-2xl p-10 text-center border border-gray-100 shadow-sm">
                <Search size={28} className="text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">
                  {listingSearch
                    ? <>{t('pagination.noResults') || 'No results for'} &ldquo;{listingSearch}&rdquo;</>
                    : (t('pagination.noFilterResults') || 'No listings match the selected filters')
                  }
                </p>
                <button onClick={() => { setListingSearch(''); setListingFilters({ type: 'all', status: 'all', priceRange: 'all' }); setListingCurrentPage(1); }} className="mt-3 text-primary text-sm hover:underline">{t('actions.clearAll') || 'Clear all filters'}</button>
              </div>
            )}


          </>
        )}

        {/* -- FAVORITES TAB -- */}
        {pageTab === 'favorites' && (
          <ProjectFavoritesTab
            project={project}
            user={user}
            t={t}
            can={can}
            canEdit={canEdit}
            isFavorite={isFavorite}
            toggleFavorite={toggleFavorite}
            isBuildingFavorite={isBuildingFavorite}
            toggleBuildingFavorite={toggleBuildingFavorite}
            onEditListing={handleEditListing}
            onDeleteListing={handleDeleteListing}
            onContractClick={handleContractClick}
            onArchiveListing={handleArchiveListing}
            onShowApartments={(building) => {
              // Use the pre-filtered apartmentListings from the favorites card
              // (only the favorited apartments, not all) instead of reloading from API.
              setSelectedBuilding(building)
              setSelectedBuildingIsListing(false)
              setBuildingApartments(building.apartmentListings || [])
              setShowApartmentsModal(true)
            }}
          />
        )}

        {/* -- ARCHIVE TAB -- */}
        {pageTab === 'archive' && (
          <ProjectArchiveTab
            project={project}
            user={user}
            t={t}
            can={can}
            canEdit={canEdit}
            onRestoreListing={handleRestoreListing}
            onDeleteListing={handleDeleteListing}
            onContractClick={handleContractClick}
            isFavorite={isFavorite}
            toggleFavorite={toggleFavorite}
          />
        )}

        {/* -- CONTRACTS TAB -- */}
        {pageTab === 'contracts' && (
          <ProjectContractsTab
            contracts={contracts}
            contractsLoading={contractsLoading}
            projectId={projectId}
            user={user}
            t={t}
            can={can}
            onContractDeleted={loadContracts}
            onContractUpdated={(updatedContract) => {
              setContracts(prev => prev.map(c => c.id === updatedContract.id ? updatedContract : c))
            }}
          />
        )}
        {/* -- OWNERS TAB -- */}
        {pageTab === 'owners' && (() => {
          const ownerAvatarColors = [
            'bg-violet-500','bg-blue-500','bg-emerald-500','bg-amber-500',
            'bg-rose-500','bg-cyan-500','bg-fuchsia-500','bg-teal-500',
            'bg-orange-500','bg-indigo-500',
          ]
          const getOwnerColor = (name = '') => {
            let h = 0; for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h)
            return ownerAvatarColors[Math.abs(h) % ownerAvatarColors.length]
          }
          const filteredOwners = (project?.owners || []).filter(o =>
            !ownerSidebarSearch.trim() ||
            o.name?.toLowerCase().includes(ownerSidebarSearch.toLowerCase()) ||
            (o.phone || '').includes(ownerSidebarSearch)
          )
          return (
            <>
              {(project?.owners || []).length === 0 ? (
                /* ── Empty state ── */
                <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-16 text-center">
                  <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-primary/5 flex items-center justify-center">
                    <Users size={32} className="text-primary/30" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{t('owners.noOwners') || 'No Owners Yet'}</h3>
                  <p className="text-sm text-gray-400 mb-6 max-w-sm mx-auto leading-relaxed">
                    {t('projects.ownersHint') || 'Add owners directly, or link listings with owners to auto-populate this section.'}
                  </p>
                  <button
                    onClick={() => setShowAddOwnerToProjectModal(true)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl text-sm font-semibold hover:bg-primary/90 transition-all shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5"
                  >
                    <UserPlus size={16} />
                    {t('owners.addOwner') || 'Add Owner'}
                  </button>
                </div>
              ) : (
                /* ── Two-column layout ── */
                <div className="flex gap-5 items-start">

                  {/* ─── LEFT: Owner sidebar ─── */}
                  <div className="shrink-0 flex flex-col gap-3" style={{ width: '260px' }}>
                    {/* Header */}
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        {(project.owners).length} {t('navigation.owners') || 'Owners'}
                      </span>
                      <button
                        onClick={() => setShowAddOwnerToProjectModal(true)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors group"
                      >
                        <span className="w-4 h-4 rounded-md bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
                          <UserPlus size={10} className="text-primary" />
                        </span>
                        {t('owners.addOwner') || 'Add'}
                      </button>
                    </div>

                    {/* Search — only if more than 3 owners */}
                    {(project.owners).length > 3 && (
                      <div className="relative">
                        <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                        <input
                          type="text"
                          value={ownerSidebarSearch}
                          onChange={e => setOwnerSidebarSearch(e.target.value)}
                          placeholder={t('actions.search') || 'Search owners...'}
                          className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition shadow-sm"
                        />
                      </div>
                    )}

                    {/* Owner cards */}
                    <div className="flex flex-col gap-1.5">
                      {filteredOwners.length === 0 ? (
                        <p className="text-xs text-center text-gray-400 py-6">{t('search.noResults') || 'No owners match'}</p>
                      ) : filteredOwners.map(owner => {
                        const isActive = selectedOwnerProfile?.id === owner.id
                        const avatarColor = getOwnerColor(owner.name || '')
                        return (
                          <div key={owner.id} className={`relative rounded-2xl border transition-all duration-200 group ${
                            isActive
                              ? 'bg-gradient-to-r from-primary to-primary/85 border-transparent shadow-lg shadow-primary/25'
                              : 'bg-white border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200'
                          }`}>
                            <button
                              onClick={() => loadOwnerProfile(owner.id)}
                              className="w-full text-left p-3 flex items-center gap-3"
                            >
                              {/* Colored initial avatar */}
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm font-bold text-white transition-all ${
                                isActive ? 'bg-white/20 shadow-inner' : avatarColor
                              }`}>
                                {owner.name?.charAt(0)?.toUpperCase() || '?'}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className={`font-semibold text-sm truncate leading-snug ${isActive ? 'text-white' : 'text-gray-900'}`}>
                                  {owner.name}
                                </p>
                                {(owner.default_phone || owner.phone) && (
                                  <p className={`text-xs mt-0.5 truncate ${isActive ? 'text-white/60' : 'text-gray-400'}`}>
                                    {owner.default_phone || owner.phone}
                                  </p>
                                )}
                              </div>
                              <ChevronRight size={13} className={`shrink-0 ${isActive ? 'text-white/40' : 'text-gray-300 group-hover:text-gray-400'}`} />
                            </button>
                            {/* Remove from project — appears on hover */}
                            <button
                              onClick={e => { e.stopPropagation(); handleDetachOwnerFromProject(owner.id) }}
                              disabled={ownerDetaching === String(owner.id)}
                              title={t('owners.removeFromProject') || 'Remove from project'}
                              className={`absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all z-10 border shadow-sm ${
                                isActive
                                  ? 'bg-red-500 border-red-600 text-white'
                                  : 'bg-white border-gray-200 text-gray-400 hover:bg-red-50 hover:text-red-500 hover:border-red-200'
                              }`}
                            >
                              {ownerDetaching === String(owner.id)
                                ? <Loader2 size={9} className="animate-spin" />
                                : <X size={9} />
                              }
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* ─── RIGHT: Owner profile ─── */}
                  <div className="flex-1 min-w-0">

                    {/* Loading state */}
                    {ownerProfileLoading && (
                      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-16 flex flex-col items-center justify-center gap-3">
                        <div className="relative">
                          <div className="w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center">
                            <Loader2 size={28} className="animate-spin text-primary/50" />
                          </div>
                        </div>
                        <p className="text-sm text-gray-400 font-medium">{t('actions.loading') || 'Loading profile...'}</p>
                      </div>
                    )}

                    {/* Placeholder — no owner selected */}
                    {!ownerProfileLoading && !selectedOwnerProfile && (
                      <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-16 flex flex-col items-center justify-center gap-3 text-center min-h-72">
                        <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center">
                          <User size={26} className="text-gray-300" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-400">{t('owners.selectOwner') || 'Select an owner to view their profile'}</p>
                          <p className="text-xs text-gray-300 mt-1">Click any owner from the list</p>
                        </div>
                      </div>
                    )}

                    {/* Profile card */}
                    {!ownerProfileLoading && selectedOwnerProfile && (() => {
                      const avatarColor = getOwnerColor(selectedOwnerProfile.name || '')
                      const statConfig = [
                        {
                          key: 'listings', icon: Home,
                          label: t('owners.activeListings') || 'Listings',
                          count: ownerProfileStats.listings,
                          iconBg: 'bg-primary/10', iconColor: 'text-primary',
                          ring: 'ring-primary/25', underline: 'bg-primary',
                        },
                        {
                          key: 'contracts', icon: FileText,
                          label: t('navigation.contracts') || 'Contracts',
                          count: ownerProfileStats.contracts,
                          iconBg: 'bg-blue-50', iconColor: 'text-blue-500',
                          ring: 'ring-blue-200', underline: 'bg-blue-500',
                        },
                        {
                          key: 'archived', icon: Archive,
                          label: t('admin.archived') || 'Archived',
                          count: ownerProfileStats.archived,
                          iconBg: 'bg-amber-50', iconColor: 'text-amber-500',
                          ring: 'ring-amber-200', underline: 'bg-amber-500',
                        },
                      ]

                      return (
                        <div className="rounded-3xl overflow-hidden shadow-xl border border-gray-100/80 bg-white">

                          {/* ── Hero section ── */}
                          <div className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-[#1a1a2e] to-gray-900">
                            {/* Decorative blobs */}
                            <div className={`absolute -top-12 -right-12 w-48 h-48 rounded-full opacity-20 blur-3xl ${avatarColor}`} />
                            <div className="absolute -bottom-8 -left-8 w-36 h-36 rounded-full bg-white/5 blur-2xl" />
                            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                            <div className="relative px-7 pt-7 pb-6">
                              {ownerProfileEditing ? (
                                /* Edit form */
                                <form onSubmit={handleOwnerProfileSave}>
                                  <div className="flex items-start gap-5 mb-5">
                                    <div className={`rounded-2xl ${avatarColor} flex items-center justify-center shrink-0 text-2xl font-bold text-white shadow-2xl ring-2 ring-white/20`} style={{width:64,height:64}}>
                                      {(ownerProfileForm.name || selectedOwnerProfile.name)?.charAt(0)?.toUpperCase() || '?'}
                                    </div>
                                    <div className="flex-1 min-w-0 space-y-2.5">
                                      <input required value={ownerProfileForm.name}
                                        onChange={e => setOwnerProfileForm(p => ({ ...p, name: e.target.value }))}
                                        placeholder={t('placeholders.fullName') || 'Full Name'}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white placeholder-white/30 font-bold text-lg outline-none focus:bg-white/15 focus:border-white/30 transition"
                                      />
                                      <div className="grid grid-cols-2 gap-2.5">
                                        <div className="space-y-1.5">
                                          <div className="flex items-center justify-between">
                                            <span className="text-white/50 text-xs">{t('placeholders.phone1') || 'Phone 1'}</span>
                                            <label className="flex items-center gap-1 cursor-pointer select-none">
                                              <input type="radio" name="ownerDp"
                                                checked={ownerProfileForm.default_phone === ownerProfileForm.phone || !ownerProfileForm.default_phone}
                                                onChange={() => setOwnerProfileForm(p => ({ ...p, default_phone: p.phone }))}
                                                className="accent-yellow-400" />
                                              <span className="text-yellow-300 text-xs">★</span>
                                            </label>
                                          </div>
                                          <input value={ownerProfileForm.phone}
                                            onChange={e => setOwnerProfileForm(p => ({ ...p, phone: e.target.value }))}
                                            placeholder="0750..." className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white placeholder-white/30 text-sm outline-none focus:border-white/30 transition" />
                                        </div>
                                        <div className="space-y-1.5">
                                          <div className="flex items-center justify-between">
                                            <span className="text-white/50 text-xs">{t('placeholders.phone2') || 'Phone 2'}</span>
                                            <label className="flex items-center gap-1 cursor-pointer select-none">
                                              <input type="radio" name="ownerDp"
                                                checked={ownerProfileForm.default_phone === ownerProfileForm.phone2 && !!ownerProfileForm.phone2}
                                                onChange={() => setOwnerProfileForm(p => ({ ...p, default_phone: p.phone2 }))}
                                                className="accent-yellow-400" />
                                              <span className="text-yellow-300 text-xs">★</span>
                                            </label>
                                          </div>
                                          <input value={ownerProfileForm.phone2}
                                            onChange={e => setOwnerProfileForm(p => ({ ...p, phone2: e.target.value }))}
                                            placeholder="0770..." className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white placeholder-white/30 text-sm outline-none focus:border-white/30 transition" />
                                        </div>
                                      </div>
                                      <div className="grid grid-cols-2 gap-2.5">
                                        <input value={ownerProfileForm.email}
                                          onChange={e => setOwnerProfileForm(p => ({ ...p, email: e.target.value }))}
                                          placeholder={t('user.email') || 'Email'}
                                          className="px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white placeholder-white/30 text-sm outline-none focus:border-white/30 transition" />
                                        <input value={ownerProfileForm.address}
                                          onChange={e => setOwnerProfileForm(p => ({ ...p, address: e.target.value }))}
                                          placeholder={t('property.address') || 'Address'}
                                          className="px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white placeholder-white/30 text-sm outline-none focus:border-white/30 transition" />
                                      </div>
                                      <textarea rows={2} value={ownerProfileForm.notes}
                                        onChange={e => setOwnerProfileForm(p => ({ ...p, notes: e.target.value }))}
                                        placeholder={t('property.notes') || 'Notes...'}
                                        className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-white placeholder-white/30 text-sm outline-none resize-none focus:border-white/30 transition" />
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <button type="submit" disabled={ownerProfileSaving}
                                      className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-900 rounded-xl text-sm font-bold hover:bg-gray-50 disabled:opacity-60 transition-all shadow-lg shadow-black/20">
                                      {ownerProfileSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                      {t('actions.save')}
                                    </button>
                                    <button type="button" onClick={() => setOwnerProfileEditing(false)}
                                      className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white/70 rounded-xl text-sm transition-all">
                                      <X size={14} /> {t('actions.cancel')}
                                    </button>
                                  </div>
                                </form>
                              ) : (
                                /* View mode */
                                <div className="flex items-start gap-5">
                                  {/* Avatar */}
                                  <div className={`rounded-2xl ${avatarColor} flex items-center justify-center shrink-0 text-3xl font-bold text-white shadow-2xl ring-4 ring-white/10`}
                                    style={{width:76,height:76}}>
                                    {selectedOwnerProfile.name?.charAt(0)?.toUpperCase() || '?'}
                                  </div>

                                  {/* Info */}
                                  <div className="flex-1 min-w-0 pt-1">
                                    {/* Name + actions row */}
                                    <div className="flex items-start justify-between gap-3 mb-3.5">
                                      <h2 className="text-[1.6rem] font-extrabold text-white leading-tight tracking-tight">
                                        {selectedOwnerProfile.name}
                                      </h2>
                                      <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                                        <button onClick={() => setOwnerProfileEditing(true)}
                                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/18 text-white/90 rounded-xl text-xs font-semibold border border-white/12 backdrop-blur-sm transition-all hover:border-white/25">
                                          <Edit3 size={12} /> {t('actions.edit')}
                                        </button>
                                        <button onClick={handleOwnerProfileDelete}
                                          className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/12 hover:bg-red-500/22 text-red-300/90 rounded-xl text-xs font-semibold border border-red-400/12 transition-all hover:border-red-400/25">
                                          <Trash2 size={12} /> {t('actions.delete')}
                                        </button>
                                      </div>
                                    </div>

                                    {/* Contact chips */}
                                    <div className="flex flex-wrap gap-2">
                                      {(selectedOwnerProfile.default_phone || selectedOwnerProfile.phone) && (
                                        <a href={`tel:${selectedOwnerProfile.default_phone || selectedOwnerProfile.phone}`}
                                          className="group/chip flex items-center gap-1.5 px-3 py-1.5 bg-white/8 hover:bg-white/14 rounded-xl text-xs text-white/75 border border-white/10 hover:border-white/20 transition-all">
                                          <Phone size={11} className="text-green-400 shrink-0" />
                                          <span>{selectedOwnerProfile.default_phone || selectedOwnerProfile.phone}</span>
                                          <span className="text-yellow-300 text-[10px] ml-0.5">★</span>
                                        </a>
                                      )}
                                      {selectedOwnerProfile.phone2 && selectedOwnerProfile.phone2 !== (selectedOwnerProfile.default_phone || selectedOwnerProfile.phone) && (
                                        <a href={`tel:${selectedOwnerProfile.phone2}`}
                                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/8 hover:bg-white/14 rounded-xl text-xs text-white/75 border border-white/10 hover:border-white/20 transition-all">
                                          <Phone size={11} className="text-green-400 shrink-0" />
                                          <span>{selectedOwnerProfile.phone2}</span>
                                        </a>
                                      )}
                                      {selectedOwnerProfile.email && (
                                        <a href={`mailto:${selectedOwnerProfile.email}`}
                                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/8 hover:bg-white/14 rounded-xl text-xs text-white/75 border border-white/10 hover:border-white/20 transition-all">
                                          <Mail size={11} className="text-blue-400 shrink-0" />
                                          <span>{selectedOwnerProfile.email}</span>
                                        </a>
                                      )}
                                      {selectedOwnerProfile.address && (
                                        <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/8 rounded-xl text-xs text-white/75 border border-white/10">
                                          <MapPin size={11} className="text-orange-400 shrink-0" />
                                          <span>{selectedOwnerProfile.address}</span>
                                        </span>
                                      )}
                                    </div>

                                    {/* Notes */}
                                    {selectedOwnerProfile.notes && (
                                      <p className="mt-3 text-white/35 text-xs leading-relaxed italic pl-1 border-l-2 border-white/10">
                                        {selectedOwnerProfile.notes}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* ── Stats / Tab switcher ── */}
                          <div className="grid grid-cols-3 divide-x divide-gray-100 border-b border-gray-100 bg-gray-50/40">
                            {statConfig.map(({ key, icon: StatIcon, label, count, iconBg, iconColor, ring, underline }) => {
                              const active = ownerProfileTab === key
                              return (
                                <button key={key} onClick={() => setOwnerProfileTab(key)}
                                  className={`relative flex flex-col items-center gap-1.5 pt-5 pb-4 px-3 transition-all ${
                                    active ? 'bg-white shadow-sm' : 'hover:bg-white/70'
                                  }`}>
                                  {/* Active underline */}
                                  {active && <div className={`absolute bottom-0 left-1/4 right-1/4 h-0.5 rounded-full ${underline}`} />}
                                  {/* Icon */}
                                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all ${iconBg} ${active ? `ring-2 ${ring}` : ''}`}>
                                    <StatIcon size={20} className={iconColor} />
                                  </div>
                                  {/* Count */}
                                  <span className={`text-2xl font-black leading-none tracking-tighter ${active ? 'text-gray-900' : 'text-gray-500'}`}>
                                    {count}
                                  </span>
                                  {/* Label */}
                                  <span className={`text-xs font-medium ${active ? iconColor : 'text-gray-400'}`}>{label}</span>
                                </button>
                              )
                            })}
                          </div>

                          {/* ── Tab content ── */}
                          <div className="px-6 py-5 bg-white">
                            {ownerProfileTab === 'listings' && (
                              <OwnerListingsPanel
                                ownerId={String(selectedOwnerProfile.id)}
                                ownerName={selectedOwnerProfile.name}
                                ownerPhone={selectedOwnerProfile.default_phone || selectedOwnerProfile.phone}
                                user={user} t={t}
                                onStatsChange={() => fetchOwnerProfileStats(selectedOwnerProfile.id)}
                                projectId={project?.id}
                              />
                            )}
                            {ownerProfileTab === 'contracts' && (
                              <OwnerContractsPanel
                                ownerId={String(selectedOwnerProfile.id)}
                                ownerName={selectedOwnerProfile.name}
                                user={user} t={t} language={language}
                                projectId={project?.id}
                              />
                            )}
                            {ownerProfileTab === 'archived' && (
                              <OwnerArchivePanel
                                ownerId={String(selectedOwnerProfile.id)}
                                ownerName={selectedOwnerProfile.name}
                                user={user} t={t}
                                projectId={project?.id}
                              />
                            )}
                          </div>

                        </div>
                      )
                    })()}
                  </div>
                </div>
              )}

              {/* Add Owner to Project Modal */}
              <OwnerSelectionModal
                open={showAddOwnerToProjectModal}
                onClose={() => setShowAddOwnerToProjectModal(false)}
                onSelect={handleAddOwnerToProject}
                t={t}
                preSelected={null}
                projectId={project?.id}
                projectName={project?.name}
              />
            </>
          )
        })()}



      </div>{/* end max-width content */}

      {/* ------ FINANCE MODAL (Step 2) ------ */}
      {financeModalContract && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl my-4 flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold text-text flex items-center gap-2">
                  <Receipt size={18} className="text-amber-600" />
                  {t('contracts.financeDetails') || 'Finance Details (Step 2)'}
                </h2>
                <p className="text-xs text-gray-500 mt-1">{financeModalContract.contractNumber || financeModalContract.contract_number}</p>
              </div>
              <div className="flex items-center gap-3">
                {can('view_language_options') && (
                  <div className="flex items-center gap-2">
                    <Globe size={14} className="text-gray-400" />
                    <select value={contractLang} onChange={e => setContractLang(e.target.value)}
                      className="text-xs px-2 py-1.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary outline-none">
                      {[
                        { code: 'badini', label: 'Badini' },
                        { code: 'en', label: 'English' },
                        { code: 'ar', label: '???????' }
                      ].filter(lang => canUseContractLanguage(lang.code)).map(lang => (
                        <option key={lang.code} value={lang.code}>{lang.label}</option>
                      ))}
                    </select>
                  </div>
                )}
                <button onClick={() => { setFinanceModalContract(null); setFinancialData({}); }}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                  <X size={20} className="text-gray-500" />
                </button>
              </div>
            </div>

            {/* Content — Form + Preview */}
            <div className="flex-1 overflow-y-auto flex flex-col lg:flex-row">
              {/* Left: Finance Form */}
              <div className="flex-1 p-5 border-b lg:border-b-0 lg:border-r border-gray-100 overflow-y-auto">
                <form className="space-y-4" onSubmit={e => { e.preventDefault(); handleFinancialSave(); }}>
                  {/* Company Section */}
                  <div className="pb-4 border-b border-gray-100">
                    <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">{t('contracts.companyInfo') || 'Company Info'}</h3>
                    <div>
                      <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.companyName') || 'Company Name'}</label>
                      <input type="text" value={financialData.companyName || ''} onChange={e => handleFinancialInput('companyName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">Phone 1</label>
                        <input type="tel" value={financialData.companyPhone1 || ''} onChange={e => handleFinancialInput('companyPhone1', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">Phone 2</label>
                        <input type="tel" value={financialData.companyPhone2 || ''} onChange={e => handleFinancialInput('companyPhone2', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" />
                      </div>
                    </div>
                    <div className="mt-3">
                      <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.address') || 'City/Address'}</label>
                      <input type="text" value={financialData.companyCity || ''} onChange={e => handleFinancialInput('companyCity', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" />
                    </div>
                  </div>

                  {/* Receipt & Party Info Section */}
                  <div className="pb-4 border-b border-gray-100">
                    <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">{t('contracts.receiptInfo') || 'Receipt Info'}</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.receiptNumber') || 'Contract #'}</label>
                        <input type="text" value={financialData.contractNumber || ''} onChange={e => handleFinancialInput('contractNumber', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" disabled />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.receiptDate') || 'Receipt Date *'}</label>
                        <input type="date" required value={financialData.receiptDate || ''} onChange={e => handleFinancialInput('receiptDate', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.seller') || 'Seller (Receiver)'}</label>
                        <input type="text" value={financialData.receiverName || ''} onChange={e => handleFinancialInput('receiverName', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.buyer') || 'Buyer (Payer) *'}</label>
                        <input type="text" required value={financialData.receivedFrom || ''} onChange={e => handleFinancialInput('receivedFrom', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" />
                      </div>
                    </div>
                  </div>

                  {/* Amount Section */}
                  <div className="pb-4 border-b border-gray-100">
                    <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">{t('contracts.amountDetails') || 'Amount Details'}</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.currency') || 'Currency'}</label>
                        <select value={getCurrencyKey(financialData.currencyType)} onChange={e => {
                          const key = e.target.value;
                          const label = key === 'dinar' ? t('currency.dinar') || 'Dinar' : t('currency.dollar') || 'Dollar';
                          handleFinancialInput('currencyType', label);
                        }}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none">
                          <option value="dinar">{t('currency.dinar') || 'Dinar'}</option>
                          <option value="dollar">{t('currency.dollar') || 'Dollar'}</option>
                        </select>
                      </div>
                      <div></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.totalAmount') || 'Total Amount *'}</label>
                        <input type="number" required value={financialData.totalAmount || ''} onChange={e => handleFinancialInput('totalAmount', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.paidAmount') || 'Paid Amount'}</label>
                        <input type="number" value={financialData.cashAmount || ''} onChange={e => handleFinancialInput('cashAmount', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" />
                      </div>
                    </div>
                    {(parseFloat(financialData.totalAmount || 0) > 0) && (
                      <div className="mt-3 p-3 bg-primary/5 border border-primary/20 rounded-lg">
                        <p className="text-xs font-semibold text-primary">
                          {t('contracts.remaining') || 'Remaining'}: <span className="text-sm font-bold">{(parseFloat(financialData.totalAmount || 0) - parseFloat(financialData.cashAmount || 0)).toLocaleString()}</span>
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Purpose & Reason Section */}
                  <div className="pb-4">
                    <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">{t('contracts.paymentDetails') || 'Payment Details'}</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.paymentPurpose') || 'Payment Purpose'}</label>
                        <input type="text" value={financialData.paymentPurpose || ''} onChange={e => handleFinancialInput('paymentPurpose', e.target.value)}
                          placeholder="e.g., Property Purchase, Rent, etc." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none" />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-gray-600 block mb-1">{t('contracts.reason') || 'Reason/Notes'}</label>
                        <textarea value={financialData.reason || ''} onChange={e => handleFinancialInput('reason', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none resize-none" rows={2} />
                      </div>
                    </div>
                  </div>
                </form>
              </div>

              {/* Right: Receipt Preview */}
              <div className="lg:w-1/3 p-5 bg-gray-50 overflow-y-auto flex flex-col items-center">
                <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3 w-full text-center">{t('contracts.preview') || 'Receipt Preview'}</h3>
                <div className="w-full flex justify-center">
                  <FinancialReceiptA5
                    contract={financeModalContract}
                    financialData={financialData}
                    language={contractLang}
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-gray-100 flex gap-3 flex-shrink-0 bg-gray-50">
              <button type="button" onClick={() => { setFinanceModalContract(null); setFinancialData({}); }}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button type="button" onClick={handleFinancialSave} disabled={isSavingFinance}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium disabled:opacity-60">
                {isSavingFinance ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {t('actions.save') || 'Save Finance Details'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-text">{t('projects.editProject') || 'Edit Project'}</h2>
                <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
              </div>
              <form onSubmit={handleEditSave} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('projects.name') || 'Project Name'} *</label>
                  <input type="text" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.city') || 'City'}</label>
                  <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    value={editForm.city} onChange={e => setEditForm({ ...editForm, city: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('map.latitude') || 'Latitude'}</label>
                    <input type="number" step="0.000001" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={editForm.lat} onChange={e => setEditForm({ ...editForm, lat: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('map.longitude') || 'Longitude'}</label>
                    <input type="number" step="0.000001" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={editForm.lng} onChange={e => setEditForm({ ...editForm, lng: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.status') || 'Status'}</label>
                  <select className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value })}>
                    <option value="active">{t('projects.active') || 'Active'}</option>
                    <option value="completed">{t('projects.completed') || 'Completed'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.description') || 'Description'}</label>
                  <textarea rows={3} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none resize-none"
                    value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                {/* Images */}
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('property.images') || 'Images'}</label>
                  <input type="file" accept="image/*" multiple className="hidden" id="edit-project-img"
                    onChange={e => {
                      Array.from(e.target.files).forEach(file => {
                        const reader = new FileReader()
                        reader.onload = ev => setEditImages(prev => [...prev, { url: ev.target.result, file }])
                        reader.readAsDataURL(file)
                      })
                    }} />
                  <label htmlFor="edit-project-img" className="flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors">
                    <Upload size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-500">{t('forms.addImages') || 'Add Images'}</span>
                  </label>
                  {editImages.length > 0 && (
                    <div className="mt-2 grid grid-cols-4 gap-2">
                      {editImages.map((img, idx) => (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 group">
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                          <button type="button" onClick={() => setEditImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowEditModal(false)}
                    className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                    {t('actions.cancel') || 'Cancel'}
                  </button>
                  <button type="submit" disabled={saving}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60">
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    {t('actions.save') || 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Listing Modal */}
      {showEditListingModal && editListingData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <h2 className="text-lg font-bold text-text">{t('actions.edit') || 'Edit'} {t('property.listing') || 'Listing'}</h2>
              <button onClick={() => { setShowEditListingModal(false); setEditListingData(null) }} className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <form id="edit-listing-form" onSubmit={handleEditListingSave} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {editListingData.type !== 'Building' && (
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.status')} *</label>
                      <select required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={editListingData.status} onChange={e => setEditListingData(prev => ({ ...prev, status: e.target.value }))}>
                        <option value="Sale">{t('property.forSale')}</option>
                        <option value="Rent">{t('property.forRent')}</option>
                      </select>
                    </div>
                  )}
                  {editListingData.type !== 'Building' && (
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.price')} *</label>
                      <input type="number" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={editListingData.price || ''} onChange={e => setEditListingData(prev => ({ ...prev, price: e.target.value }))} />
                    </div>
                  )}
                  {editListingData.type === 'Building' && (
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-text mb-1">{t('property.price') || 'Price'} *</label>
                      <input type="number" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={editListingData.price || ''} onChange={e => setEditListingData(prev => ({ ...prev, price: e.target.value }))} />
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.area') || 'Area'} (m²) *</label>
                    <input type="number" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={editListingData.area || ''} onChange={e => setEditListingData(prev => ({ ...prev, area: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.areaNumber') || 'Plot No.'}</label>
                    <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={editListingData.areaNumber || ''} onChange={e => setEditListingData(prev => ({ ...prev, areaNumber: e.target.value }))} />
                  </div>
                </div>
                {editListingData.type !== 'Building' && (
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.rooms') || 'Rooms'}</label>
                      <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={editListingData.rooms || ''} onChange={e => setEditListingData(prev => ({ ...prev, rooms: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.bedrooms') || 'Beds'}</label>
                      <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={editListingData.bedrooms || ''} onChange={e => setEditListingData(prev => ({ ...prev, bedrooms: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.bathrooms') || 'Baths'}</label>
                      <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={editListingData.bathrooms || ''} onChange={e => setEditListingData(prev => ({ ...prev, bathrooms: e.target.value }))} />
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.floors') || 'Floors'}</label>
                    <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={editListingData.floors || ''} onChange={e => setEditListingData(prev => ({ ...prev, floors: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.facing') || 'Facing'}</label>
                    <select className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={editListingData.facing || 'North'} onChange={e => setEditListingData(prev => ({ ...prev, facing: e.target.value }))}>
                      {['North', 'South', 'East', 'West', 'NE', 'NW', 'SE', 'SW'].map(dir => <option key={dir} value={dir}>{dir}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.owner') || 'Owner Profile'}</label>
                  {selectedEditListingOwner ? (
                    <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-primary/5 to-primary/10 rounded-xl border border-primary/20">
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                        <User size={18} className="text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate">{selectedEditListingOwner.name}</p>
                        <p className="text-xs text-gray-500">{selectedEditListingOwner.phone}</p>
                      </div>
                      <button type="button" onClick={() => setShowOwnerModalEditListing(true)}
                        className="px-3 py-1.5 text-xs font-semibold text-primary border border-primary/30 rounded-lg hover:bg-primary/10 transition-colors">
                        {t('actions.change') || 'Change'}
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setShowOwnerModalEditListing(true)}
                      className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-primary hover:text-primary hover:bg-primary/5 transition-colors flex items-center justify-center gap-2">
                      <User size={16} /> {t('property.chooseOwner') || 'Choose Owner Profile'}
                    </button>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('property.images') || 'Images'}</label>
                  <input type="file" accept="image/*" multiple id="edit-listing-img" className="hidden"
                    onChange={e => {
                      Array.from(e.target.files).forEach(file => {
                        const reader = new FileReader()
                        reader.onload = ev => setEditListingImages(prev => [...prev, { url: ev.target.result, file }])
                        reader.readAsDataURL(file)
                      })
                    }} />
                  <label htmlFor="edit-listing-img" className="flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors">
                    <Upload size={15} className="text-gray-400" />
                    <span className="text-sm text-gray-500">{t('forms.addImages') || 'Add Images'}</span>
                  </label>
                  {editListingImages.length > 0 && (
                    <div className="mt-2 grid grid-cols-5 gap-2">
                      {editListingImages.map((img, idx) => (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 group">
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                          <button type="button" onClick={() => setEditListingImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.description') || 'Description'}</label>
                  <textarea rows={2} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none resize-none"
                    value={editListingData.description || ''} onChange={e => setEditListingData(prev => ({ ...prev, description: e.target.value }))} />
                </div>
              </form>
            </div>
            <div className="p-5 border-t border-gray-100 flex gap-3 flex-shrink-0">
              <button type="button" onClick={() => { setShowEditListingModal(false); setEditListingData(null) }}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button type="submit" form="edit-listing-form" disabled={editListingSaving}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60">
                {editListingSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {t('actions.save') || 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Listing Confirmation */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl p-6 text-center">
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={24} className="text-red-500" />
            </div>
            <h3 className="text-lg font-bold text-text mb-2">{t('actions.delete') || 'Delete'} {t('property.listing') || 'Listing'}?</h3>
            <p className="text-gray-500 text-sm mb-6">{t('errors.confirmDelete') || 'This action cannot be undone.'}</p>
            <div className="flex gap-3">
              <button onClick={() => { setShowDeleteModal(false); setDeleteListingId(null) }}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button onClick={confirmDeleteListing} disabled={isDeleting}
                className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {isDeleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                {t('actions.delete') || 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Listing Modal */}
      {showAddListingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <h2 className="text-lg font-bold text-text">{t('projects.addListing') || 'Add Listing'}</h2>
              <button onClick={() => { setShowAddListingModal(false); setAddListingImageError('') }} className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <form id="add-listing-form" onSubmit={handleAddListingSubmit} className="space-y-4">
                {/* Owner Profile Badge */}
                {selectedListingOwner && (
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.owner') || 'Owner Profile'}</label>
                    <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-emerald-50 to-emerald-100/50 rounded-xl border border-emerald-200">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                        <User size={18} className="text-emerald-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate">{selectedListingOwner.name}</p>
                        <p className="text-xs text-gray-500">{selectedListingOwner.phone}</p>
                      </div>
                      <button type="button" onClick={() => setShowOwnerModalListing(true)}
                        className="px-3 py-1.5 text-xs font-semibold text-emerald-600 border border-emerald-300 rounded-lg hover:bg-emerald-50 transition-colors">
                        {t('actions.change') || 'Change'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Type */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.type') || 'Type'}</label>
                  <TypeSelect
                    value={addListingForm.type}
                    onChange={(name) => {
                      const clearedForm = clearIrrelevantFields(name, addListingForm)
                      setAddListingForm(clearedForm)
                    }}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none bg-white"
                    required
                    excludeSubunits={true}
                  />
                </div>

                {/* Status & Price - Conditional based on type */}
                {typeAllows(addListingForm.type, 'price') && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.status')}</label>
                      <select required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={addListingForm.status} onChange={e => setAddListingForm(prev => ({ ...prev, status: e.target.value }))}>
                        <option value="Sale">{t('property.forSale')}</option>
                        <option value="Rent">{t('property.forRent')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.price')} ($)</label>
                      <input type="number" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={addListingForm.price} onChange={e => setAddListingForm(prev => ({ ...prev, price: e.target.value }))} />
                    </div>
                  </div>
                )}

                {/* Images */}
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('property.images') || 'Images'}</label>
                  <input type="file" accept="image/*" multiple id="add-listing-img" className="hidden"
                    onChange={e => {
                      Array.from(e.target.files).forEach(file => {
                        const reader = new FileReader()
                        reader.onload = ev => setAddListingImages(prev => [...prev, { url: ev.target.result, file }])
                        reader.readAsDataURL(file)
                      })
                    }} />
                  <label htmlFor="add-listing-img" className="flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors">
                    <Upload size={16} className="text-gray-400" />
                    <span className="text-sm text-gray-500">{t('forms.addImages') || 'Add Images'}</span>
                  </label>
                  {addListingImages.length > 0 && (
                    <div className="mt-2 grid grid-cols-5 gap-2">
                      {addListingImages.map((img, idx) => (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 group">
                          <img src={img.url} alt="" className="w-full h-full object-cover" />
                          <button type="button" onClick={() => setAddListingImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Area - Always required */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.area') || 'Area'} (m²) *</label>
                    <input type="number" required className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={addListingForm.area} onChange={e => setAddListingForm(prev => ({ ...prev, area: e.target.value }))} />
                  </div>
                  {typeAllows(addListingForm.type, 'area_number') && (
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.areaNumber') || 'Plot / Area No.'}</label>
                      <input type="text" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={addListingForm.areaNumber} onChange={e => setAddListingForm(prev => ({ ...prev, areaNumber: e.target.value }))} />
                    </div>
                  )}
                </div>

                {/* Residential Fields - Beds/Baths/Rooms - Conditional */}
                {(typeAllows(addListingForm.type, 'bedrooms') || typeAllows(addListingForm.type, 'bathrooms') || typeAllows(addListingForm.type, 'rooms')) && (
                  <div className="grid grid-cols-3 gap-3">
                    {typeAllows(addListingForm.type, 'rooms') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('property.rooms') || 'Rooms'}</label>
                        <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                          value={addListingForm.rooms} onChange={e => setAddListingForm(prev => ({ ...prev, rooms: e.target.value }))} />
                      </div>
                    )}
                    {typeAllows(addListingForm.type, 'bedrooms') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('property.bedrooms') || 'Beds'}</label>
                        <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                          value={addListingForm.bedrooms} onChange={e => setAddListingForm(prev => ({ ...prev, bedrooms: e.target.value }))} />
                      </div>
                    )}
                    {typeAllows(addListingForm.type, 'bathrooms') && (
                      <div>
                        <label className="block text-sm font-medium text-text mb-1">{t('property.bathrooms') || 'Baths'}</label>
                        <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                          value={addListingForm.bathrooms} onChange={e => setAddListingForm(prev => ({ ...prev, bathrooms: e.target.value }))} />
                      </div>
                    )}
                  </div>
                )}

                {/* Floors & Facing - Conditional */}
                <div className="grid grid-cols-2 gap-3">
                  {typeAllows(addListingForm.type, 'floors') && (
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.floors') || 'Floors'}</label>
                      <input type="number" min="0" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={addListingForm.floors} onChange={e => setAddListingForm(prev => ({ ...prev, floors: e.target.value }))} />
                    </div>
                  )}
                  {typeAllows(addListingForm.type, 'facing') && (
                    <div>
                      <label className="block text-sm font-medium text-text mb-1">{t('property.facing') || 'Facing'}</label>
                      <select className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                        value={addListingForm.facing} onChange={e => setAddListingForm(prev => ({ ...prev, facing: e.target.value }))}>
                        {['North', 'South', 'East', 'West', 'NE', 'NW', 'SE', 'SW'].map(dir => (
                          <option key={dir} value={dir}>{dir}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Year Built - Conditional */}
                {typeAllows(addListingForm.type, 'year_built') && (
                  <div>
                    <label className="block text-sm font-medium text-text mb-1">{t('property.yearBuilt') || 'Year Built'}</label>
                    <input type="number" min="1900" max="2100" className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={addListingForm.yearBuilt} onChange={e => setAddListingForm(prev => ({ ...prev, yearBuilt: e.target.value }))} />
                  </div>
                )}

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-text mb-1">{t('property.description') || 'Description'}</label>
                  <textarea rows={3} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary outline-none resize-none"
                    value={addListingForm.description} onChange={e => setAddListingForm(prev => ({ ...prev, description: e.target.value }))} />
                </div>

                {addListingImageError && (
                  <p className="text-red-500 text-sm">{addListingImageError}</p>
                )}
              </form>
            </div>

            <div className="p-5 border-t border-gray-100 flex gap-3 flex-shrink-0">
              <button type="button" onClick={() => { setShowAddListingModal(false); setAddListingImageError('') }}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button type="submit" form="add-listing-form" disabled={addListingSaving}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-60">
                {addListingSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {t('actions.save') || 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -- Edit Building Modal -- */}
      {showEditBuildingModal && editBuildingData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <h2 className="text-lg font-bold text-text flex items-center gap-2">
                <Building size={18} className="text-indigo-600" />
                {t('actions.edit') || 'Edit'} {t('property.building') || 'Building'}
              </h2>
              <button onClick={() => { setShowEditBuildingModal(false); setEditBuildingData(null); setEditBuildingImages([]) }} className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <form id="edit-building-form" onSubmit={handleEditBuildingSubmit} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-gray-600">{t('property.name') || 'Building Name'}</label>
                  <input type="text" required value={editBuildingData.name || ''} onChange={e => setEditBuildingData(p => ({ ...p, name: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.city') || 'City'}</label>
                    <input type="text" value={editBuildingData.city || ''} onChange={e => setEditBuildingData(p => ({ ...p, city: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.country') || 'Country'}</label>
                    <input type="text" value={editBuildingData.country || ''} onChange={e => setEditBuildingData(p => ({ ...p, country: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.district') || 'District'}</label>
                    <input type="text" value={editBuildingData.district || ''} onChange={e => setEditBuildingData(p => ({ ...p, district: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.areaNumber') || 'Area No.'}</label>
                    <input type="text" value={editBuildingData.areaNumber || ''} onChange={e => setEditBuildingData(p => ({ ...p, areaNumber: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600">{t('property.fullAddress') || 'Full Address'}</label>
                  <input type="text" value={editBuildingData.fullAddress || ''} onChange={e => setEditBuildingData(p => ({ ...p, fullAddress: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600">{t('property.owner') || 'Owner Profile'}</label>
                  {selectedEditBuildingOwner ? (
                    <div className="flex items-center gap-3 mt-1 p-3 bg-gradient-to-r from-indigo-50 to-indigo-100/50 rounded-lg border border-indigo-200">
                      <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center">
                        <User size={16} className="text-indigo-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate">{selectedEditBuildingOwner.name}</p>
                        <p className="text-xs text-gray-500">{selectedEditBuildingOwner.phone}</p>
                      </div>
                      <button type="button" onClick={() => setShowOwnerModalEditBuilding(true)}
                        className="px-2.5 py-1 text-xs font-semibold text-indigo-600 border border-indigo-300 rounded-md hover:bg-indigo-50 transition-colors">
                        {t('actions.change') || 'Change'}
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setShowOwnerModalEditBuilding(true)}
                      className="w-full mt-1 py-2.5 border-2 border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50/50 transition-colors flex items-center justify-center gap-2">
                      <User size={14} /> {t('property.chooseOwner') || 'Choose Owner Profile'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.floors') || 'Total Floors'}</label>
                    <input type="number" min="1" value={editBuildingData.totalFloors || ''} onChange={e => setEditBuildingData(p => ({ ...p, totalFloors: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.yearBuilt') || 'Year Built'}</label>
                    <input type="number" value={editBuildingData.yearBuilt || ''} onChange={e => setEditBuildingData(p => ({ ...p, yearBuilt: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600 flex items-center gap-1"><Star size={10} className="text-amber-500" /> {t('property.priority') || 'Priority'}</label>
                    <input type="number" min="0" max="99" value={editBuildingData.priority || '0'} onChange={e => setEditBuildingData(p => ({ ...p, priority: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600">{t('property.description') || 'Description'}</label>
                  <textarea value={editBuildingData.description || ''} onChange={e => setEditBuildingData(p => ({ ...p, description: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 resize-none" rows={2} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600">{t('property.images') || 'Images'}</label>
                  <input type="file" multiple accept="image/*" id="edit-building-img" className="hidden"
                    onChange={e => Array.from(e.target.files).forEach(file => {
                      const reader = new FileReader()
                      reader.onload = ev => setEditBuildingImages(prev => [...prev, { url: ev.target.result, file }])
                      reader.readAsDataURL(file)
                    })} />
                  <label htmlFor="edit-building-img" className="mt-1 flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors">
                    <Upload size={14} className="text-gray-400" />
                    <span className="text-sm text-gray-500">{t('forms.selectImages') || 'Select Images'}</span>
                  </label>
                  {editBuildingImages.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {editBuildingImages.map((img, idx) => (
                        <div key={idx} className="relative">
                          <img src={img.url} alt="" className="w-14 h-14 rounded-lg object-cover" />
                          <button type="button" onClick={() => setEditBuildingImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px]">×</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </form>
            </div>
            <div className="p-5 border-t border-gray-100 flex gap-3 flex-shrink-0">
              <button type="button" onClick={() => { setShowEditBuildingModal(false); setEditBuildingData(null); setEditBuildingImages([]) }}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button type="submit" form="edit-building-form" disabled={editBuildingSaving}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-60">
                {editBuildingSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {t('actions.save') || 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -- Add Building Modal -- */}
      {showAddBuildingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <h2 className="text-lg font-bold text-text flex items-center gap-2">
                <Building size={18} className="text-indigo-600" />
                {t('actions.createBuilding') || 'New Building'}
              </h2>
              <button onClick={() => { setShowAddBuildingModal(false); resetBuildingForm(); setAddBuildingError('') }} className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {addBuildingError && (
                <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                  <X size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-red-700 font-medium">{addBuildingError}</p>
                </div>
              )}
              <form id="add-building-form" onSubmit={handleAddBuildingSubmit} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-gray-600">{t('property.name') || 'Building Name'}</label>
                  <input type="text" required value={buildingForm.name} onChange={e => setBuildingForm(p => ({ ...p, name: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="e.g. Sunrise Tower" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.city') || 'City'}</label>
                    <input type="text" value={buildingForm.city} onChange={e => setBuildingForm(p => ({ ...p, city: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                      placeholder={project?.city || ''} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.country') || 'Country'}</label>
                    <input type="text" value={buildingForm.country} onChange={e => setBuildingForm(p => ({ ...p, country: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.district') || 'District'}</label>
                    <input type="text" value={buildingForm.district} onChange={e => setBuildingForm(p => ({ ...p, district: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.areaNumber') || 'Area No.'}</label>
                    <input type="text" value={buildingForm.areaNumber} onChange={e => setBuildingForm(p => ({ ...p, areaNumber: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600">{t('property.fullAddress') || 'Full Address'}</label>
                  <input type="text" value={buildingForm.fullAddress} onChange={e => setBuildingForm(p => ({ ...p, fullAddress: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600">{t('property.owner') || 'Owner Profile'}</label>
                  {selectedBuildingOwner ? (
                    <div className="flex items-center gap-3 mt-1 p-3 bg-gradient-to-r from-indigo-50 to-indigo-100/50 rounded-lg border border-indigo-200">
                      <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center">
                        <User size={16} className="text-indigo-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate">{selectedBuildingOwner.name}</p>
                        <p className="text-xs text-gray-500">{selectedBuildingOwner.phone}</p>
                      </div>
                      <button type="button" onClick={() => setShowOwnerModalBuilding(true)}
                        className="px-2.5 py-1 text-xs font-semibold text-indigo-600 border border-indigo-300 rounded-md hover:bg-indigo-50 transition-colors">
                        {t('actions.change') || 'Change'}
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setShowOwnerModalBuilding(true)}
                      className="w-full mt-1 py-2.5 border-2 border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50/50 transition-colors flex items-center justify-center gap-2">
                      <User size={14} /> {t('property.chooseOwner') || 'Choose Owner Profile'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.floors') || 'Total Floors'}</label>
                    <input type="number" min="1" value={buildingForm.totalFloors} onChange={e => setBuildingForm(p => ({ ...p, totalFloors: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.yearBuilt') || 'Year Built'}</label>
                    <input type="number" value={buildingForm.yearBuilt} onChange={e => setBuildingForm(p => ({ ...p, yearBuilt: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600 flex items-center gap-1"><Star size={10} className="text-amber-500" /> {t('property.priority') || 'Priority'}</label>
                    <input type="number" min="0" max="99" value={buildingForm.priority} onChange={e => setBuildingForm(p => ({ ...p, priority: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                      placeholder="0" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600">{t('property.description') || 'Description'}</label>
                  <textarea value={buildingForm.description} onChange={e => setBuildingForm(p => ({ ...p, description: e.target.value }))}
                    className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 resize-none" rows={2} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600">{t('property.images') || 'Images'}</label>
                  <input type="file" multiple accept="image/*" id="add-building-img" className="hidden"
                    onChange={e => Array.from(e.target.files).forEach(file => {
                      const reader = new FileReader()
                      reader.onload = ev => setBuildingImages(prev => [...prev, { url: ev.target.result, file }])
                      reader.readAsDataURL(file)
                    })} />
                  <label htmlFor="add-building-img" className="mt-1 flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors">
                    <Upload size={14} className="text-gray-400" />
                    <span className="text-sm text-gray-500">{t('forms.selectImages') || 'Select Images'}</span>
                  </label>
                  {buildingImages.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {buildingImages.map((img, idx) => (
                        <div key={idx} className="relative">
                          <img src={img.url} alt="" className="w-14 h-14 rounded-lg object-cover" />
                          <button type="button" onClick={() => setBuildingImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px]">×</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </form>
            </div>
            <div className="p-5 border-t border-gray-100 flex gap-3 flex-shrink-0">
              <button type="button" onClick={() => { setShowAddBuildingModal(false); resetBuildingForm(); setAddBuildingError('') }}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                {t('actions.cancel') || 'Cancel'}
              </button>
              <button type="submit" form="add-building-form" disabled={addBuildingSaving}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-60">
                {addBuildingSaving ? <Loader2 size={16} className="animate-spin" /> : <Building size={16} />}
                {t('actions.createBuilding') || 'Create Building'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -- Building Apartments Modal -- */}
      {showApartmentsModal && selectedBuilding && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold text-text flex items-center gap-2">
                  <Building2 size={18} className="text-indigo-600" />
                  {selectedBuilding.name}
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  {selectedBuilding.totalFloors > 0 && `${selectedBuilding.totalFloors} ${t('property.floors') || 'Floors'} — `}
                  {buildingApartments.length} {t('nav.listings') || 'Units'}
                  {selectedBuilding.city && ` — ${selectedBuilding.city}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {canEdit && (
                  <button onClick={handleStartAddApartment}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-medium transition-colors">
                    <Plus size={14} /> {t('actions.addApartment') || 'Add Apartment'}
                  </button>
                )}
                <button onClick={() => { setShowApartmentsModal(false); setSelectedBuilding(null); setBuildingApartments([]); setSelectedBuildingIsListing(false) }}
                  className="p-2 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
              </div>
            </div>

            {/* Apartments Grid */}
            <div className="flex-1 overflow-y-auto p-5">
              {apartmentsLoading ? (
                <div className="flex items-center justify-center h-40">
                  <Loader2 size={28} className="animate-spin text-primary" />
                </div>
              ) : buildingApartments.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-center">
                  <Home size={36} className="text-gray-300 mb-3" />
                  <p className="text-gray-500 font-medium">{t('messages.noApartmentsAdded') || 'No apartments added yet'}</p>
                  {canEdit && (
                    <button onClick={handleStartAddApartment}
                      className="mt-3 flex items-center gap-1.5 px-4 py-2 bg-emerald-500 text-white rounded-xl text-sm font-medium">
                      <Plus size={14} /> {t('actions.addApartment') || 'Add Apartment'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {buildingApartments.map(apt => {
                    const isArchived = apt.listingStatus === 'archived' || apt.listingStatus === 'rented'
                    return (
                      <div key={apt.id} className={`bg-white border rounded-xl p-3 hover:shadow-lg transition-all duration-200 group flex flex-col h-full ${isArchived ? 'border-red-100 bg-red-50/20' : 'border-gray-100 hover:border-primary/20'}`}>
                        {/* Apartment Images */}
                        {apt.images && apt.images.length > 0 && (
                          <div className="relative mb-2.5 rounded-lg overflow-hidden bg-gray-50 aspect-[4/3]">
                            <img src={apt.images[0]} alt={apt.title}
                              className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition-transform duration-500" />
                            {apt.images.length > 1 && (
                              <div className="absolute top-1.5 right-1.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                                +{apt.images.length - 1}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Header: title + status badge(s) */}
                        <div className="flex items-start justify-between mb-2 gap-2">
                          <h3 className="text-sm font-bold text-gray-900 leading-snug break-words flex-1">{apt.title}</h3>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {user?.role !== 'super_admin' && (
                              <button onClick={() => toggleFavorite(apt.id, user?.id)}
                                className={`w-7 h-7 flex items-center justify-center rounded-full transition-all ${isFavorite(apt.id, user?.id) ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-400 hover:text-red-500 hover:bg-red-50'}`}>
                                <Heart size={13} className={isFavorite(apt.id, user?.id) ? 'fill-current' : ''} />
                              </button>
                            )}
                            <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                              apt.status === 'Sale' ? 'bg-orange-500 text-white' :
                              apt.status === 'Rent' ? 'bg-blue-600 text-white' : 'bg-emerald-500 text-white'
                            }`}>
                              {apt.status === 'Sale' ? t('property.forSale') || 'For Sale' : apt.status === 'Rent' ? t('property.forRent') || 'For Rent' : apt.status}
                            </span>
                            {isArchived && (
                              <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                apt.listingStatus === 'rented' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-red-50 border-red-200 text-red-700'
                              }`}>
                                {apt.listingStatus === 'rented' ? t('status.rented') || 'Rented' : t('status.sold') || 'Sold'}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Stats Grid Box */}
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 mb-2.5 bg-gray-50/60 p-2.5 rounded-lg border border-gray-100/50 text-xs">
                          {apt.price > 0 && (
                            <div className="col-span-2">
                              <p className="text-base font-bold text-slate-900">${apt.price.toLocaleString()}{apt.status === 'Rent' && <span className="text-xs font-normal text-gray-400">/mo</span>}</p>
                            </div>
                          )}
                          {apt.area > 0 && <p className="font-semibold text-gray-600">{apt.area}m²</p>}
                          {apt.floors > 0 && <p className="font-semibold text-gray-600">{t('property.floor') || 'Fl.'} {apt.floors}</p>}
                          {apt.unitNumber && <p className="col-span-2 font-semibold text-gray-500 text-[10px]">Unit {apt.unitNumber}</p>}
                          <div className="col-span-2 pt-1 mt-0.5 border-t border-gray-100 flex items-center gap-2.5">
                            {apt.bedrooms > 0 && (
                              <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500">
                                <Bed size={12} className="text-gray-400" /> {apt.bedrooms}
                              </span>
                            )}
                            {apt.bathrooms > 0 && (
                              <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500">
                                <Bath size={12} className="text-gray-400" /> {apt.bathrooms}
                              </span>
                            )}
                            {apt.rooms > 0 && (
                              <span className="flex items-center gap-1 text-[11px] font-semibold text-gray-500">
                                <Building size={12} className="text-gray-400" /> {apt.rooms}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-auto">
                          {/* Owner Info */}
                          {apt.ownerName && (
                            <div className="pt-2 mb-2.5 border-t border-gray-100">
                              <p className="text-xs font-bold text-gray-900 break-words leading-tight">{apt.ownerName}</p>
                              {apt.ownerPhone && (
                                <p className="text-[11px] font-medium text-primary/80 tracking-tight">{apt.ownerPhone}</p>
                              )}
                            </div>
                          )}

                          {/* Actions */}
                          {canEdit && !isArchived && (
                            <div className="space-y-1.5">
                              <div className="flex gap-1.5 items-center justify-end">
                                <button onClick={() => handleEditApartment(apt)}
                                  className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                                  title={t('actions.edit') || 'Edit'}>
                                  <Edit size={14} />
                                </button>
                                <button onClick={() => handleDeleteApartment(apt.id)}
                                  className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                  title={t('actions.delete') || 'Delete'}>
                                  <Trash2 size={14} />
                                </button>
                              </div>
                              <button onClick={() => handleContractClick(apt)}
                                className={`w-full px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                                  apt.status === 'Rent'
                                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/25'
                                    : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm shadow-emerald-500/25'
                                }`}>
                                {apt.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
                                <span>{apt.status === 'Rent' ? t('property.createRentContract') || 'Create Rent Contract' : t('property.createSaleContract') || 'Create Sale Contract'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* -- Add Apartment Modal -- */}
      {showAddApartmentModal && selectedBuilding && (() => {
        const aptType = apartmentForm.type
        const showLiving = typeAllows(aptType, 'bedrooms')
        const showStudioBath = typeAllows(aptType, 'bathrooms') && !typeAllows(aptType, 'bedrooms')
        const showFloorFacing = typeAllows(aptType, 'floors')
        const typeColors = {
          Apartment: 'emerald', Penthouse: 'violet', Studio: 'sky', Office: 'amber', Shop: 'orange'
        }
        const color = typeColors[aptType] || 'emerald'
        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[999999] p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col">
              {/* Header */}
              <div className="p-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Plus size={18} className="text-emerald-600" />
                    {t('actions.addApartment') || 'Add Unit'}
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">{selectedBuilding.name}</p>
                </div>
                <button onClick={() => { setShowAddApartmentModal(false); setAddApartmentError('') }}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"><X size={20} /></button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {addApartmentError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                    <X size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-red-700 font-medium">{addApartmentError}</p>
                  </div>
                )}

                {/* NEW: Show selected owner with option to change */}
                <div className="mb-4 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <User size={16} className="text-emerald-600" />
                      <div>
                        <p className="text-xs font-semibold text-gray-600">Owner Profile</p>
                        {selectedApartmentOwner ? (
                          <div className="flex items-center gap-2 mt-1">
                            <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-medium px-2 py-1 rounded-full">
                              ✓ {selectedApartmentOwner.name}
                            </span>
                            {selectedApartmentOwner.phone && (
                              <span className="text-xs text-emerald-700">{selectedApartmentOwner.phone}</span>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-red-600 font-semibold mt-1">⚠ No owner selected</p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddApartmentModal(false)
                        setShowOwnerModalApartment(true)
                      }}
                      className="text-xs px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded transition-colors font-medium"
                    >
                      {selectedApartmentOwner ? 'Change' : 'Select'}
                    </button>
                  </div>
                </div>

                <form id="add-apartment-form" onSubmit={handleAddApartmentSubmit} className="space-y-4">

                  {/* Step 1: Type + Status — most important, shown first */}
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5">{t('projects.unitTypeListing') || 'Unit Type & Listing'}</p>
                    {(() => {
                      const TYPE_ICONS = { Apartment:'??', Studio:'???', Penthouse:'??', Office:'??', Shop:'??', House:'??', Villa:'??', Land:'??', Building:'???', Farm:'??', Chalet:'???' }
                      // Only show sub-unit types (Apartment, Studio, Office, Shop, etc.) - not main listings
                      const items = getSubunitTypes().length > 0 ? getSubunitTypes() : [
                        { name: 'Apartment' }, { name: 'Studio' }, { name: 'Penthouse' }, { name: 'Office' }, { name: 'Shop' }
                      ]
                      const colsStyle = { display: 'grid', gridTemplateColumns: `repeat(${Math.min(items.length, 5)}, minmax(0, 1fr))`, gap: '0.5rem', marginBottom: '0.75rem' }
                      return (
                        <div style={colsStyle}>
                          {items.map((typeItem) => {
                            const v = typeItem.name
                            const icon = TYPE_ICONS[v] || '??'
                            return (
                              <button key={v} type="button"
                                onClick={() => setApartmentForm(p => ({ ...p, type: v }))}
                                className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border-2 transition-all text-center ${
                                  aptType === v
                                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                                    : 'border-gray-200 bg-white text-gray-500 hover:border-emerald-300'
                                }`}>
                                <span className="text-lg leading-none">{icon}</span>
                                <span className="text-[10px] font-bold leading-none">{v}</span>
                              </button>
                            )
                          })}
                        </div>
                      )
                    })()}
                    <div className="grid grid-cols-2 gap-2">
                      {['Sale', 'Rent'].map(s => (
                        <button key={s} type="button"
                          onClick={() => setApartmentForm(p => ({ ...p, status: s }))}
                          className={`py-2 rounded-lg text-xs font-bold transition-all border-2 ${
                            apartmentForm.status === s
                              ? s === 'Sale' ? 'bg-green-500 border-green-500 text-white' : 'bg-blue-500 border-blue-500 text-white'
                              : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                          }`}>
                          {s === 'Sale' ? (t('property.forSale') || 'For Sale') : (t('property.forRent') || 'For Rent')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Step 2: Unit ID */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.unitNumber') || 'Unit No.'} <span className="text-red-500">*</span></label>
                      <input type="text" required value={apartmentForm.unitNumber}
                        onChange={e => setApartmentForm(p => ({ ...p, unitNumber: e.target.value }))}
                        className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                        placeholder="101, A5, B2..." />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.title') || 'Custom Title'} <span className="text-gray-400 font-normal">(optional)</span></label>
                      <input type="text" value={apartmentForm.title}
                        onChange={e => setApartmentForm(p => ({ ...p, title: e.target.value }))}
                        className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                        placeholder={apartmentForm.unitNumber ? `Unit ${apartmentForm.unitNumber}` : 'Auto-generated'} />
                    </div>
                  </div>

                  {/* Step 3: Price + Area */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-gray-600">
                        {t('property.price') || 'Price'} <span className="text-red-500">*</span>
                        {apartmentForm.status === 'Rent' && <span className="ml-1 text-gray-400 font-normal">/mo</span>}
                      </label>
                      <div className="relative mt-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                        <input type="number" required min="0" value={apartmentForm.price}
                          onChange={e => setApartmentForm(p => ({ ...p, price: e.target.value }))}
                          className="w-full pl-7 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-600">{t('property.area') || 'Area'} (m²) <span className="text-red-500">*</span></label>
                      <input type="number" required min="0" value={apartmentForm.area}
                        onChange={e => setApartmentForm(p => ({ ...p, area: e.target.value }))}
                        className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
                    </div>
                  </div>

                  {/* Step 4: Living spaces — only for Apartment / Penthouse */}
                  {showLiving && (
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">{t('property.rooms') || 'Rooms & Spaces'}</p>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-gray-600">{t('property.rooms') || 'Rooms'}</label>
                          <input type="number" min="0" value={apartmentForm.rooms}
                            onChange={e => setApartmentForm(p => ({ ...p, rooms: e.target.value }))}
                            className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-600">{t('property.bedrooms') || 'Beds'}</label>
                          <input type="number" min="0" value={apartmentForm.bedrooms}
                            onChange={e => setApartmentForm(p => ({ ...p, bedrooms: e.target.value }))}
                            className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-600">{t('property.bathrooms') || 'Baths'}</label>
                          <input type="number" min="0" value={apartmentForm.bathrooms}
                            onChange={e => setApartmentForm(p => ({ ...p, bathrooms: e.target.value }))}
                            className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Bathroom only — Studio */}
                  {showStudioBath && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-gray-600">{t('property.bathrooms') || 'Bathrooms'}</label>
                        <input type="number" min="0" value={apartmentForm.bathrooms}
                          onChange={e => setApartmentForm(p => ({ ...p, bathrooms: e.target.value }))}
                          className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                      </div>
                    </div>
                  )}

                  {/* Floor + Facing — hide only for Shop */}
                  {showFloorFacing && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-gray-600">{t('property.floors') || 'Floor No.'}</label>
                        <input type="number" min="0" value={apartmentForm.floors}
                          onChange={e => setApartmentForm(p => ({ ...p, floors: e.target.value }))}
                          className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-gray-600">{t('property.facing') || 'Facing'}</label>
                        <select value={apartmentForm.facing}
                          onChange={e => setApartmentForm(p => ({ ...p, facing: e.target.value }))}
                          className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500">
                          {['North','South','East','West','NE','NW','SE','SW'].map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Owner info */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.owner') || 'Owner Profile'}</label>
                    {selectedApartmentOwner ? (
                      <div className="flex items-center gap-3 mt-1 p-3 bg-gradient-to-r from-emerald-50 to-emerald-100/50 rounded-lg border border-emerald-200">
                        <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center">
                          <User size={16} className="text-emerald-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-gray-900 truncate">{selectedApartmentOwner.name}</p>
                          <p className="text-xs text-gray-500">{selectedApartmentOwner.phone}</p>
                        </div>
                        <button type="button" onClick={() => setShowOwnerModalApartment(true)}
                          className="px-2.5 py-1 text-xs font-semibold text-emerald-600 border border-emerald-300 rounded-md hover:bg-emerald-50 transition-colors">
                          {t('actions.change') || 'Change'}
                        </button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setShowOwnerModalApartment(true)}
                        className="w-full mt-1 py-2.5 border-2 border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-emerald-400 hover:text-emerald-600 hover:bg-emerald-50/50 transition-colors flex items-center justify-center gap-2">
                        <User size={14} /> {t('property.chooseOwner') || 'Choose Owner Profile'}
                      </button>
                    )}
                  </div>

                  {/* Description */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.description') || 'Description'}</label>
                    <textarea value={apartmentForm.description}
                      onChange={e => setApartmentForm(p => ({ ...p, description: e.target.value }))}
                      className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 resize-none" rows={2} />
                  </div>

                  {/* Images */}
                  <div>
                    <label className="text-xs font-semibold text-gray-600">{t('property.images') || 'Images'}</label>
                    <input type="file" multiple accept="image/*" id="add-apt-img" className="hidden"
                      onChange={e => Array.from(e.target.files).forEach(file => {
                        const reader = new FileReader()
                        reader.onload = ev => setApartmentImages(prev => [...prev, { url: ev.target.result, file }])
                        reader.readAsDataURL(file)
                      })} />
                    <label htmlFor="add-apt-img" className="mt-1 flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/30 transition-colors">
                      <Upload size={14} className="text-gray-400" />
                      <span className="text-sm text-gray-500">{t('forms.selectImages') || 'Select Images'}</span>
                    </label>
                    {apartmentImages.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {apartmentImages.map((img, idx) => (
                          <div key={idx} className="relative">
                            <img src={img.url} alt="" className="w-14 h-14 rounded-lg object-cover" />
                            <button type="button" onClick={() => setApartmentImages(prev => prev.filter((_, i) => i !== idx))}
                              className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px]">×</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </form>
              </div>

              {/* Footer */}
              <div className="p-5 border-t border-gray-100 flex gap-3 flex-shrink-0">
                <button type="button"
                  onClick={() => { setShowAddApartmentModal(false); setAddApartmentError('') }}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium">
                  {t('actions.cancel') || 'Cancel'}
                </button>
                <button 
                  type="submit" 
                  form="add-apartment-form" 
                  disabled={addApartmentSaving || !selectedApartmentOwner}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-colors text-sm font-bold ${
                    selectedApartmentOwner && !addApartmentSaving
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                  title={!selectedApartmentOwner ? 'Please select an owner first' : ''}
                >
                  {addApartmentSaving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  {addApartmentSaving ? (t('actions.loading') || 'Saving...') : (t('actions.addApartment') || 'Add Unit')}
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Owner Selection Modals */}
      <OwnerSelectionModal
        open={showOwnerModalListing}
        onClose={() => setShowOwnerModalListing(false)}
        onSelect={(owner) => {
          setSelectedListingOwner(owner)
          setShowOwnerModalListing(false)
          if (!showAddListingModal) setShowAddListingModal(true)
        }}
        t={t}
        preSelected={selectedListingOwner}
        projectId={project?.id}
        projectName={project?.name}
      />
      <OwnerSelectionModal
        open={showOwnerModalEditListing}
        onClose={() => setShowOwnerModalEditListing(false)}
        onSelect={(owner) => {
          setSelectedEditListingOwner(owner)
          setShowOwnerModalEditListing(false)
        }}
        t={t}
        preSelected={selectedEditListingOwner}
        projectId={project?.id}
        projectName={project?.name}
      />
      <OwnerSelectionModal
        open={showOwnerModalBuilding}
        onClose={() => setShowOwnerModalBuilding(false)}
        onSelect={(owner) => {
          setSelectedBuildingOwner(owner)
          setShowOwnerModalBuilding(false)
          setShowAddBuildingModal(true)
        }}
        t={t}
        preSelected={selectedBuildingOwner}
        projectId={project?.id}
        projectName={project?.name}
      />
      <OwnerSelectionModal
        open={showOwnerModalEditBuilding}
        onClose={() => setShowOwnerModalEditBuilding(false)}
        onSelect={(owner) => {
          setSelectedEditBuildingOwner(owner)
          setShowOwnerModalEditBuilding(false)
        }}
        t={t}
        preSelected={selectedEditBuildingOwner}
        projectId={project?.id}
        projectName={project?.name}
      />
      <OwnerSelectionModal
        open={showOwnerModalApartment}
        onClose={() => setShowOwnerModalApartment(false)}
        onSelect={(owner) => {
          setSelectedApartmentOwner(owner)
          setShowOwnerModalApartment(false)
          // NEW: Auto-open apartment form after owner selected
          setShowAddApartmentModal(true)
        }}
        t={t}
        preSelected={selectedApartmentOwner}
        projectId={project?.id}
        projectName={project?.name}
      />
      <OwnerSelectionModal
        open={showContractOwnerModal}
        onClose={() => setShowContractOwnerModal(false)}
        onSelect={(owner) => {
          setSelectedContractOwner(owner)
          setShowContractOwnerModal(false)
          goToContractWithOwner(owner?.id)
        }}
        t={t}
        preSelected={selectedContractOwner}
        projectId={project?.id}
        projectName={project?.name}
      />

      {/* Archive Listing Modal */}
      {showArchiveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999] p-4">
          <div className="bg-white rounded-2xl max-w-md w-full mx-4 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-text">{t('actions.archiveProperty') || 'Archive Listing'}</h2>
                <button onClick={closeArchiveModal} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                  <X size={20} />
                </button>
              </div>

              <p className="text-gray-600 mb-4">{t('archive.archiveInstructions') || 'Enter the new owner details and final sale price to archive this listing.'}</p>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('archive.newOwnerNameLabel') || 'New Owner Name'}</label>
                  <input
                    type="text"
                    value={archiveData.ownerName}
                    onChange={(e) => setArchiveData({ ...archiveData, ownerName: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder={t('placeholders.ownerName') || 'Enter owner name'}
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('archive.newOwnerPhoneLabel') || 'New Owner Phone'}</label>
                  <input
                    type="tel"
                    value={archiveData.ownerPhone}
                    onChange={(e) => setArchiveData({ ...archiveData, ownerPhone: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder={t('placeholders.phone') || 'Enter phone number'}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-2">{t('archive.finalSoldPriceLabel') || 'Final Sale Price'}</label>
                  <input
                    type="number"
                    value={archiveData.soldPrice}
                    onChange={(e) => setArchiveData({ ...archiveData, soldPrice: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                    placeholder={t('placeholders.price') || 'Enter price'}
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <button onClick={closeArchiveModal} className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
                  {t('actions.cancel')}
                </button>
                <button
                  onClick={handleArchiveSubmit}
                  disabled={!archiveData.ownerName || !archiveData.ownerPhone || !archiveData.soldPrice}
                  className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                >
                  <Archive size={16} />
                  <span>{t('actions.archiveProperty')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Gallery Modal */}
      {showImageGallery && galleryImages.length > 0 && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[99999] p-4 animate-in fade-in" onClick={() => setShowImageGallery(false)}>
          <button
            onClick={() => setShowImageGallery(false)}
            className="absolute top-6 right-6 w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50"
          >
            <X size={24} />
          </button>

          <div className="relative w-full h-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            {galleryImages.length > 1 && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); setGalleryIndex((galleryIndex - 1 + galleryImages.length) % galleryImages.length) }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-14 h-14 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50"
                >
                  <ChevronLeft size={32} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setGalleryIndex((galleryIndex + 1) % galleryImages.length) }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-14 h-14 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors z-50"
                >
                  <ChevronRight size={32} />
                </button>
              </>
            )}

            <img
              src={galleryImages[galleryIndex]}
              alt="Gallery"
              className="max-h-[90vh] max-w-full object-contain shadow-2xl rounded-sm"
            />

            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-5 py-2.5 bg-black/60 backdrop-blur-md text-white/90 text-sm font-bold rounded-full border border-white/10">
              {galleryIndex + 1} / {galleryImages.length}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
