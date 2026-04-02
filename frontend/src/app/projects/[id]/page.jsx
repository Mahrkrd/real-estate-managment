'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuthStore } from '../../../lib/auth'
import { useProjectStore, usePropertyStore, useLanguageStore, useBuildingStore, useListingTypeStore, useContractStore } from '../../../lib/data'
import { apiClient } from '../../../lib/api'
import OwnerSelectionModal from '../../../components/OwnerSelectionModal'
import OwnerListingsPanel from '../../../components/OwnerListingsPanel'
import OwnerContractsPanel from '../../../components/OwnerContractsPanel'
import OwnerArchivePanel from '../../../components/OwnerArchivePanel'
import FinancialReceiptA5 from '../../../components/FinancialReceiptA5'
import TypeSelect from '../../../components/TypeSelect'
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
  Receipt,
  Globe,
  Mail,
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
  const router = useRouter()
  const params = useParams()
  const projectId = params.id
  const { user } = useAuthStore()
  const { can, canUseContractLanguage } = useAuthStore()
  const { t, language, tForLang } = useLanguageStore()
  const { updateContract } = useContractStore()
  const { fetchProject, updateProject, removeListing, addProjectBuilding } = useProjectStore()
  const { addProperty, addApartment, updateProperty, deleteProperty, fetchApartmentsPaginated, toggleFavorite, isFavorite, archiveProperty } = usePropertyStore()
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

  // ── Inline Owner Profile handlers ──────────────────────────────────────
  const loadOwnerProfile = async (ownerId) => {
    setOwnerProfileLoading(true)
    setOwnerProfileEditing(false)
    try {
      const res = await apiClient.get(`/owners/${ownerId}`)
      const data = res?.data || res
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
      setOwnerProfileTab('listings')
      fetchOwnerProfileStats(ownerId)
    } catch {
      setSelectedOwnerProfile(null)
    } finally {
      setOwnerProfileLoading(false)
    }
  }

  const fetchOwnerProfileStats = async (ownerId) => {
    try {
      const [l, c, a] = await Promise.all([
        apiClient.get('/listings', { params: { owner_id: ownerId, listing_status: 'available', per_page: 1 } }),
        apiClient.get('/contracts', { params: { owner_id: ownerId, per_page: 1 } }),
        apiClient.get('/listings', { params: { owner_id: ownerId, listing_status: 'archived,rented', per_page: 1 } }),
      ])
      setOwnerProfileStats({ listings: l?.total || 0, contracts: c?.total || 0, archived: a?.total || 0 })
    } catch { /* silent */ }
  }

  const handleOwnerProfileSave = async (e) => {
    e.preventDefault()
    if (!selectedOwnerProfile) return
    setOwnerProfileSaving(true)
    try {
      const res = await apiClient.put(`/owners/${selectedOwnerProfile.id}`, ownerProfileForm)
      setSelectedOwnerProfile(prev => ({ ...prev, ...(res?.data || res) }))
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

  const loadContracts = async () => {
    setContractsLoading(true)
    try {
      const response = await apiClient.get('/contracts', { params: { project_id: projectId, per_page: 500 } })
      const items = Array.isArray(response) ? response : (response.data || [])
      // Normalize snake_case to camelCase so financeContract is always available
      const normalized = items.map(c => ({
        ...c,
        financeContract: c.finance_contract || c.financeContract || null,
        landContract: c.land_contract || c.landContract || null,
        contractNumber: c.contract_number || c.contractNumber,
        sellerName: c.seller_name || c.sellerName || '',
        buyerName: c.buyer_name || c.buyerName || '',
        salePrice: c.sale_price || c.salePrice || 0,
        contractDate: c.contract_date || c.contractDate,
      }))
      setContracts(normalized)
    } catch (err) {
      console.error('Failed to load contracts', err)
    } finally {
      setContractsLoading(false)
    }
  }

  // ── Finance (Step 2) helpers ─────────────────────────────────
  const getCurrencyKey = (currency) => {
    if (!currency) return 'dollar'
    const n = String(currency).toLowerCase()
    if (n.includes('دینار') || n.includes('dinar') || n === 'دینار') return 'dinar'
    if (n.includes('دولار') || n.includes('dollar') || n === 'دولار' || n === 'دۆلار') return 'dollar'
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



  const handleRestoreListing = async (listing) => {
    if (!confirm(t('listings.confirmRestore') || 'Restore this listing to active?')) return
    try {
      await updateProperty(listing.id, {
        listingStatus: 'available',
        listing_status: 'available',
      })
      await loadProject()
    } catch (err) {
      alert(err.message)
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
    if (activeTab === 'all') return all
    return all.filter(l => l.type?.toLowerCase() === activeTab)
  }

  // Favorites = active listings that are favorited
  const favoriteListings = () => {
    if (!project?.listings) return []
    return project.listings.filter(l => isFavorite(l.id, user?.id))
  }

  // Archived / rented listings
  const archivedListings = () => {
    if (!project?.listings) return []
    return project.listings.filter(l => {
      const ls = l.listingStatus || l.listing_status
      return ls === 'archived' || ls === 'rented'
    })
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
    router.push(`${pendingContractUrl}${separator}owner_id=${ownerId}`)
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

  // ── Building handlers ──────────────────────────────────────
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

  const handleAddApartmentSubmit = async (e) => {
    e.preventDefault()
    if (!selectedBuilding) return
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
        <button onClick={() => router.push('/projects')} className="px-4 py-2 bg-primary text-white rounded-xl text-sm">
          {t('projects.backToProjects') || '← Back to Projects'}
        </button>
      </div>
    )
  }

  const displayedListings = listingsByTab()

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ══ HERO BANNER ══ */}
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
        <button onClick={() => router.push('/projects')}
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

      {/* ══ STATS BAR ══ */}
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

      {/* ══ STICKY PAGE TABS ══ */}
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

      {/* ══ MAIN CONTENT ══ */}
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-5">

        {/* ── LISTINGS TAB ── */}
        {pageTab === 'listings' && (
          <>
            {/* Search + Add buttons row */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1 group">
                <Search size={17} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" />
                <input type="text" value={listingSearch} onChange={e => setListingSearch(e.target.value)}
                  placeholder={t('listings.searchPlaceholder') || 'Search listings…'}
                  className="w-full ps-10 pe-4 py-2.5 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-primary/5 focus:border-primary outline-none text-sm font-medium placeholder:text-gray-400 shadow-sm" />
                {listingSearch && (
                  <button onClick={() => setListingSearch('')}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <X size={15} />
                  </button>
                )}
              </div>
              {canEdit && (
                <button onClick={() => setShowOwnerModalListing(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-blue-700 text-white rounded-2xl text-sm font-bold transition-all shadow-sm shadow-primary/20 whitespace-nowrap">
                  <Plus size={15} /> {t('property.addListing') || 'Add Listing'}
                </button>
              )}
            </div>

            {/* Sub-type filter chips */}
            {(tabCounts.villa > 0 || tabCounts.buildings > 0) && (
              <div className="flex items-center gap-2 mb-5 pb-4 border-b border-gray-100 overflow-x-auto">
                {tabs.filter(tab => tab.id === 'all' || tabCounts[tab.id] > 0).map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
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

            {/* Buildings grid */}
            {/* Unified cards grid — buildings + villas in the same grid */}
            {(((activeTab === 'all' || activeTab === 'buildings') && (project?.buildings || []).length > 0) ||
              (activeTab !== 'buildings' && displayedListings.length > 0)) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6 sm:gap-8">
                {/* Building cards */}
                {(activeTab === 'all' || activeTab === 'buildings') && (project?.buildings || []).sort((a, b) => a.priority - b.priority).map(building => {
                      const bImgs = building.images && building.images.length > 0 ? building.images : []
                      const bIdx = buildingCardImageIndices[building.id] || 0
                      const favorited = isFavorite(building.id, user?.id)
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
                              <button onClick={() => toggleFavorite(building.id, user?.id)}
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
                {/* Villa / listing cards */}
                {activeTab !== 'buildings' && displayedListings.map(listing => {
                  const images = listing.images || [listing.image]
                  const currentImageIndex = cardImageIndices[listing.id] || 0
                  const currentImage = images[currentImageIndex]
                  const favorited = isFavorite(listing.id, user?.id)

                  const setCurrentImageIndex = (index) => {
                    setCardImageIndices(prev => ({ ...prev, [listing.id]: index }))
                  }

                  return (
                    <div key={listing.id} className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group flex flex-col h-full animate-in fade-in slide-in-from-bottom-3 duration-500">
                      {/* Image Section */}
                      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                        {images && images.length > 0 ? (
                          <img src={currentImage} alt={listing.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-100">
                            <Home size={32} className="text-gray-300" />
                          </div>
                        )}
                        {images.length > 1 && (
                          <>
                            <button onClick={() => setCurrentImageIndex(currentImageIndex === 0 ? images.length - 1 : currentImageIndex - 1)}
                              className="absolute start-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                              <ChevronLeft size={18} className="text-gray-700" />
                            </button>
                            <button onClick={() => setCurrentImageIndex(currentImageIndex === images.length - 1 ? 0 : currentImageIndex + 1)}
                              className="absolute end-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                              <ChevronRight size={18} className="text-gray-700" />
                            </button>
                            <div className="absolute bottom-3 start-1/2 -translate-x-1/2 flex gap-1">
                              {images.slice(0, 5).map((_, idx) => (
                                <span key={idx} className={`w-1.5 h-1.5 rounded-full transition-colors ${idx === currentImageIndex ? 'bg-white' : 'bg-white/50'}`} />
                              ))}
                              {images.length > 5 && <span className="text-white text-xs ms-1">+{images.length - 5}</span>}
                            </div>
                          </>
                        )}
                        <div className="absolute top-3 start-3 end-3 flex justify-between items-start">
                          <div className="flex flex-col gap-1">
                            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${listing.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                              {listing.status === 'Sale' ? t('property.forSale') || 'For Sale' : t('property.forRent') || 'For Rent'}
                            </span>
                            {(listing.listingStatus === 'available' || !listing.listingStatus) && (
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-900/70 backdrop-blur-sm text-white flex items-center gap-1">
                                <CheckCircle size={10} /> {t('status.active') || 'Active'}
                              </span>
                            )}
                            {listing.listingStatus === 'rented' && (
                              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-700 text-white flex items-center gap-1 shadow">🏠 {t('status.rented') || 'Rented'}</span>
                            )}
                            {listing.listingStatus === 'archived' && (
                              <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-red-600 text-white flex items-center gap-1 shadow">🏷️ {t('status.sold') || 'Sold'}</span>
                            )}
                          </div>
                          <button onClick={() => toggleFavorite(listing.id, user?.id)}
                            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${favorited ? 'bg-red-500 text-white' : 'bg-white/90 text-gray-600 hover:bg-white hover:text-red-500'}`}>
                            <Heart size={16} className={favorited ? 'fill-current' : ''} />
                          </button>
                        </div>
                        <button onClick={() => {}}
                          className="absolute bottom-3 end-3 w-8 h-8 flex items-center justify-center bg-white/90 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                          <Maximize2 size={14} className="text-gray-700" />
                        </button>
                      </div>
                      {/* Content */}
                      <div className="p-2 sm:p-3 flex flex-col flex-1 bg-white">
                        <div className="flex items-baseline justify-between mb-1.5 flex-wrap gap-1">
                          <div className="flex items-baseline gap-1">
                            <span className="text-base sm:text-[17px] 2xl:text-xl font-bold text-gray-900 leading-tight">${listing.price?.toLocaleString()}</span>
                            {listing.status === 'Rent' && <span className="text-[10px] 2xl:text-xs text-gray-500">/{t('listings.monthAbbr') || 'mo'}</span>}
                          </div>
                          <span className="text-[9px] 2xl:text-[11px] font-semibold text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 uppercase tracking-tight">
                            {t(`property.${listing.type?.toLowerCase()}`) || listing.type}
                          </span>
                        </div>
                        <h3 className="text-[13px] 2xl:text-base font-bold text-gray-900 mb-1 line-clamp-1 leading-tight">{listing.title}</h3>
                        <div className="flex items-center text-[11px] 2xl:text-[13px] text-gray-500 mb-2 truncate">
                          <MapPin className="me-1 flex-shrink-0 text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                          <span className="truncate">{listing.city || project.city || `${project.lat?.toFixed(2)}, ${project.lng?.toFixed(2)}`}</span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] 2xl:text-[13px] text-gray-600 mb-1.5">
                          {listing.bedrooms > 0 && (
                            <div className="flex items-center gap-1"><Bed className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" /><span>{listing.bedrooms}</span></div>
                          )}
                          {listing.bathrooms > 0 && (
                            <div className="flex items-center gap-1"><Bath className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" /><span>{listing.bathrooms}</span></div>
                          )}
                        </div>
                        {listing.area > 0 && (
                          <div className="flex items-center gap-1 text-[11px] 2xl:text-[13px] text-gray-600 mb-2.5 pb-2 border-b border-gray-50">
                            <Square className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                            <span className="font-medium">{listing.area}m²</span>
                          </div>
                        )}
                        <div className="mb-3 bg-gray-50/50 p-1.5 rounded-lg border border-gray-100/50">
                          <div className="flex items-start gap-1.5 mb-0.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary/40 mt-1 flex-shrink-0"></div>
                            <p className="text-[11px] font-bold text-gray-900 leading-tight break-words">{listing.ownerName}</p>
                          </div>
                          {listing.ownerPhone && <p className="text-[10px] text-primary font-medium ps-3">{listing.ownerPhone}</p>}
                        </div>
                        <div className="mt-auto space-y-1.5">
                          {canEdit && (
                            <div className="flex gap-1.5 items-center justify-end">
                              <button onClick={() => handleEditListing(listing)}
                                className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                                title={t('actions.edit') || 'Edit'}><Edit size={14} /></button>
                              <button onClick={() => handleArchiveListing(listing)}
                                className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-all"
                                title={t('actions.archive') || 'Archive'}><Archive size={14} /></button>
                              <button onClick={() => handleDeleteListing(listing.id)}
                                className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                title={t('actions.delete') || 'Delete'}><Trash2 size={14} /></button>
                            </div>
                          )}
                          {/* Building-type listing: show View Apartments button */}
                          {listing.type === 'Building' && canEdit && (
                            <button onClick={() => openListingBuildingApartments(listing)}
                              className="w-full px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200">
                              <Building size={14} /> {t('property.viewApartments') || 'View Apartments'}
                            </button>
                          )}
                          {canEdit && listing.type !== 'Building' && (
                            <button onClick={() => handleContractClick(listing)}
                              className={`w-full px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                                listing.status === 'Rent'
                                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/25'
                                  : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm shadow-emerald-500/25'
                              }`}>
                              {listing.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
                              <span>{listing.status === 'Rent' ? t('property.rentContract') || 'Rent Contract' : t('property.saleContract') || 'Sale Contract'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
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
            {listingSearch && displayedListings.length === 0 && (
              <div className="bg-white rounded-2xl p-10 text-center border border-gray-100 shadow-sm">
                <Search size={28} className="text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">{t('pagination.noResults') || 'No results for'} &ldquo;{listingSearch}&rdquo;</p>
                <button onClick={() => setListingSearch('')} className="mt-3 text-primary text-sm hover:underline">{t('actions.clear') || 'Clear search'}</button>
              </div>
            )}


          </>
        )}

        {/* ── FAVORITES TAB ── */}
        {pageTab === 'favorites' && (
          <>
            {favoriteListings().length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
                <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-red-50 rounded-2xl">
                  <Heart size={28} className="text-red-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{t('favorites.noFavorites') || 'No Favorites Yet'}</h3>
                <p className="text-sm text-gray-500">{t('favorites.hint') || 'Tap the heart icon on a listing to save it here.'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6 sm:gap-8">
                {favoriteListings().map(listing => {
                  const images = listing.images || [listing.image]
                  const favorited = true
                  return (
                    <div key={listing.id} className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 group flex flex-col h-full">
                      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                        {images && images.length > 0 ? (
                          <img src={images[0]} alt={listing.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-100"><Home size={32} className="text-gray-300" /></div>
                        )}
                        <div className="absolute top-3 start-3 end-3 flex justify-between items-start">
                          <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${listing.status === 'Sale' ? 'bg-emerald-500 text-white' : 'bg-blue-500 text-white'}`}>
                            {listing.status === 'Sale' ? t('property.forSale') || 'For Sale' : t('property.forRent') || 'For Rent'}
                          </span>
                          <button onClick={() => toggleFavorite(listing.id, user?.id)}
                            className="w-8 h-8 flex items-center justify-center rounded-full bg-red-500 text-white">
                            <Heart size={16} className="fill-current" />
                          </button>
                        </div>
                      </div>
                      <div className="p-2 sm:p-3 flex flex-col flex-1 bg-white">
                        <div className="flex items-baseline justify-between mb-1.5 flex-wrap gap-1">
                          <div className="flex items-baseline gap-1">
                            <span className="text-base sm:text-[17px] 2xl:text-xl font-bold text-gray-900 leading-tight">${listing.price?.toLocaleString()}</span>
                            {listing.status === 'Rent' && <span className="text-[10px] 2xl:text-xs text-gray-500">/{t('listings.monthAbbr') || 'mo'}</span>}
                          </div>
                          <span className="text-[9px] 2xl:text-[11px] font-semibold text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 uppercase tracking-tight">
                            {t(`property.${listing.type?.toLowerCase()}`) || listing.type}
                          </span>
                        </div>
                        <h3 className="text-[13px] 2xl:text-base font-bold text-gray-900 mb-1 line-clamp-1 leading-tight">{listing.title}</h3>
                        {/* Quick Stats — row 1: beds + baths */}
                        <div className="flex items-center gap-3 text-[11px] 2xl:text-[13px] text-gray-600 mb-1.5">
                          {listing.bedrooms > 0 && <span className="flex items-center gap-1"><Bed className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />{listing.bedrooms}</span>}
                          {listing.bathrooms > 0 && <span className="flex items-center gap-1"><Bath className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />{listing.bathrooms}</span>}
                        </div>
                        {/* Area Row — dedicated, with separator */}
                        {listing.area > 0 && (
                          <div className="flex items-center gap-1 text-[11px] 2xl:text-[13px] text-gray-600 mb-2.5 pb-2 border-b border-gray-50">
                            <Square className="text-gray-400 w-3 h-3 2xl:w-4 2xl:h-4" />
                            <span className="font-medium">{listing.area}m²</span>
                          </div>
                        )}
                        <div className="mb-3 bg-gray-50/50 p-1.5 rounded-lg border border-gray-100/50">
                          <div className="flex items-start gap-1.5 mb-0.5">
                            <div className="w-1.5 h-1.5 2xl:w-2 2xl:h-2 rounded-full bg-primary/40 mt-1 flex-shrink-0"></div>
                            <p className="text-[11px] 2xl:text-[13px] font-bold text-gray-900 leading-tight break-words">{listing.ownerName}</p>
                          </div>
                          {listing.ownerPhone && <p className="text-[10px] 2xl:text-xs text-primary font-medium ps-3">{listing.ownerPhone}</p>}
                        </div>
                        {canEdit && (
                          <div className="mt-auto space-y-1.5">
                            <div className="flex gap-1.5 items-center justify-end">
                              <button onClick={() => handleEditListing(listing)}
                                className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                                title={t('actions.edit') || 'Edit'}><Edit size={14} /></button>
                              <button onClick={() => handleDeleteListing(listing.id)}
                                className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                title={t('actions.delete') || 'Delete'}><Trash2 size={14} /></button>
                            </div>
                            <button onClick={() => handleContractClick(listing)}
                              className={`w-full px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                                listing.status === 'Rent'
                                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/25'
                                  : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm shadow-emerald-500/25'
                              }`}>
                              {listing.status === 'Rent' ? <Home size={15} /> : <ShoppingBag size={15} />}
                              <span>{listing.status === 'Rent' ? t('property.rentContract') || 'Rent Contract' : t('property.saleContract') || 'Sale Contract'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}

        {/* ── ARCHIVE TAB ── */}
        {pageTab === 'archive' && (
          <>
            {archivedListings().length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
                <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
                  <Archive size={28} className="text-gray-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{t('archive.noArchived') || 'Nothing Archived'}</h3>
                <p className="text-sm text-gray-500">{t('archive.hint') || 'Listings appear here after a sale or rent contract is completed.'}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6 sm:gap-8">
                {archivedListings().map(listing => {
                  const ls = listing.listingStatus || listing.listing_status || 'archived'
                  const history = listing.salesHistory || listing.sales_history || []
                  const lastSale = history[0]
                  const images = listing.images || [listing.image]
                  return (
                    <div key={listing.id} className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 group flex flex-col h-full opacity-90 hover:opacity-100">
                      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                        {images && images.length > 0 ? (
                          <img src={images[0]} alt={listing.title}
                            className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-100"><Home size={32} className="text-gray-300" /></div>
                        )}
                        <div className="absolute top-3 start-3 end-3 flex justify-between items-start">
                          <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${ls === 'rented' ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-white'}`}>
                            {ls === 'rented' ? `🏠 ${t('status.rented') || 'Rented'}` : `🏷️ ${t('status.sold') || 'Sold'}`}
                          </span>
                          <span className="text-[9px] font-semibold text-gray-400 bg-white px-1.5 py-0.5 rounded border border-gray-100 uppercase">{listing.type}</span>
                        </div>
                      </div>
                      <div className="p-2 sm:p-3 flex flex-col flex-1">
                        <div className="flex items-baseline justify-between mb-1.5">
                          <span className="text-base font-bold text-gray-700">
                            ${(lastSale ? Number(lastSale.sold_price || lastSale.soldPrice || 0) : listing.price || 0).toLocaleString()}
                          </span>
                          {listing.area > 0 && <span className="text-[11px] text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded">{listing.area}m²</span>}
                        </div>
                        <h3 className="text-[13px] font-bold text-gray-800 mb-2 line-clamp-1">{listing.title}</h3>
                        {lastSale && (
                          <div className="text-[11px] text-gray-400 mb-2 bg-gray-50 p-1.5 rounded-lg">
                            <p>{t('archive.soldOn') || 'Sold'}: <span className="font-semibold text-gray-600">{new Date(lastSale.sold_date || lastSale.soldDate).toLocaleDateString()}</span></p>
                            {(lastSale.buyer_name || lastSale.buyerName) && <p className="truncate">{lastSale.buyer_name || lastSale.buyerName}</p>}
                          </div>
                        )}
                        <div className="mb-3 bg-gray-50/50 p-1.5 rounded-lg border border-gray-100/50">
                          <p className="text-[11px] font-bold text-gray-800">{listing.ownerName}</p>
                          {listing.ownerPhone && <p className="text-[10px] text-primary font-medium">{listing.ownerPhone}</p>}
                        </div>
                        {canEdit && (
                          <div className="mt-auto flex gap-1.5">
                            <button onClick={() => handleRestoreListing(listing)}
                              className="flex-1 flex items-center justify-center gap-1 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold transition-colors">
                              <RotateCcw size={12} /> {t('actions.restore') || 'Restore'}
                            </button>
                            <button onClick={() => handleDeleteListing(listing.id)}
                              className="w-9 flex items-center justify-center py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs transition-colors">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}

        {/* ── CONTRACTS TAB ── */}
        {pageTab === 'contracts' && (
          <>
            {contractsLoading ? (
              <div className="flex items-center justify-center py-20"><Loader2 size={28} className="animate-spin text-primary" /></div>
            ) : contracts.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
                <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
                  <ScrollText size={28} className="text-gray-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{t('contracts.noContracts') || 'No Contracts Yet'}</h3>
                <p className="text-sm text-gray-500">{t('projects.contractsHint') || 'Contracts appear here after creating them from a listing.'}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {contracts.map(contract => {
                  const buyerName = contract.buyerName || contract.buyer_name || ''
                  const sellerName = contract.sellerName || contract.seller_name || ''
                  const price = contract.salePrice || contract.sale_price || 0
                  const contractTypeLabel = contract.contract_type === 'standard' ? 'land' : (contract.contract_type || 'standard')
                  const isRent = contract.contract_type === 'rent'
                  const hasFinance = !!(contract.financeContract || contract.finance_contract)
                  const isCompleted = hasFinance || contract.status === 'finished'
                  return (
                    <div key={contract.id} className="bg-white p-4 rounded-xl border border-gray-200 hover:shadow-sm transition-all hover:border-gray-300">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className="font-black text-sm text-gray-900">{contract.contractNumber || contract.contract_number}</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${CONTRACT_TYPE_COLOR[contractTypeLabel] || 'bg-gray-100 text-gray-600'}`}>
                              {contractTypeLabel}
                            </span>
                            {/* Finance status badge */}
                            {!isRent && (
                              isCompleted ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold border border-emerald-200">
                                  ✅ {t('contracts.completed') || 'Completed'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full text-xs font-bold border border-amber-200">
                                  ⚠️ {t('contracts.step2Pending') || 'Step 2 Pending'}
                                </span>
                              )
                            )}
                          </div>
                          <div className="text-xs text-gray-500 space-y-0.5">
                            {buyerName && <p>{t('contracts.buyer') || 'Buyer'}: <span className="font-semibold text-gray-800">{buyerName}</span></p>}
                            {sellerName && <p>{t('contracts.seller') || 'Seller'}: <span className="font-semibold text-gray-800">{sellerName}</span></p>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            {price > 0 && <p className="font-black text-primary text-sm">${Number(price).toLocaleString()}</p>}
                            <p className="text-xs text-gray-400 mt-0.5">{contract.contractDate || contract.contract_date ? new Date(contract.contractDate || contract.contract_date).toLocaleDateString() : ''}</p>
                          </div>
                          {/* + button to create finance contract */}
                          {!isRent && !isCompleted && !!user && (
                            <button
                              onClick={() => openFinanceModal(contract)}
                              className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                              title={t('contracts.step2') || 'Add Finance Contract (Step 2)'}
                            >
                              <Plus size={13} /> {t('contracts.step2')?.split(':')[0] || 'Step 2'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
        {/* ── OWNERS TAB ── */}
        {pageTab === 'owners' && (
          <>
            {(project?.owners || []).length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg shadow-gray-200/50 p-12 text-center border border-gray-100">
                <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
                  <Users size={28} className="text-gray-300" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{t('owners.noOwners') || 'No Owners Yet'}</h3>
                <p className="text-sm text-gray-500">{t('projects.ownersHint') || 'Owners will appear here once listings or contracts are linked to this project.'}</p>
              </div>
            ) : (
              <div className="flex gap-4 items-start">
                {/* ── Left: Owner list ── */}
                <div className="w-72 shrink-0 flex flex-col gap-2">
                  {(project.owners).map(owner => (
                    <button
                      key={owner.id}
                      onClick={() => loadOwnerProfile(owner.id)}
                      className={`w-full text-left rounded-2xl border transition-all p-4 flex items-center gap-3 group ${
                        selectedOwnerProfile?.id === owner.id
                          ? 'bg-primary text-white border-primary shadow-md shadow-primary/20'
                          : 'bg-white border-gray-100 shadow-sm hover:shadow-md hover:border-primary/30'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-base font-bold transition-colors ${
                        selectedOwnerProfile?.id === owner.id ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary group-hover:bg-primary/20'
                      }`}>
                        {owner.name?.charAt(0)?.toUpperCase() || <User size={18} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-bold text-sm truncate ${selectedOwnerProfile?.id === owner.id ? 'text-white' : 'text-gray-900'}`}>{owner.name}</p>
                        {(owner.default_phone || owner.phone) && (
                          <p className={`text-xs flex items-center gap-1 mt-0.5 truncate ${selectedOwnerProfile?.id === owner.id ? 'text-white/70' : 'text-gray-500'}`}>
                            <Phone size={10} /> {owner.default_phone || owner.phone}
                          </p>
                        )}
                      </div>
                      <ChevronRight size={14} className={selectedOwnerProfile?.id === owner.id ? 'text-white/60' : 'text-gray-300 group-hover:text-primary/50'} />
                    </button>
                  ))}
                </div>

                {/* ── Right: Inline owner profile ── */}
                <div className="flex-1 min-w-0">
                  {ownerProfileLoading && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 flex items-center justify-center">
                      <Loader2 size={32} className="animate-spin text-primary" />
                    </div>
                  )}
                  {!ownerProfileLoading && !selectedOwnerProfile && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
                      <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-gray-50 rounded-2xl">
                        <User size={28} className="text-gray-300" />
                      </div>
                      <p className="text-sm text-gray-400">{t('owners.selectOwner') || 'Select an owner to view their profile'}</p>
                    </div>
                  )}
                  {!ownerProfileLoading && selectedOwnerProfile && (() => {
                    const ownerTabConfig = [
                      { key: 'listings', label: t('owners.activeListings'), count: ownerProfileStats.listings, icon: Home, activeIconColor: 'text-primary', activeBg: 'bg-primary/10' },
                      { key: 'contracts', label: t('navigation.contracts') || t('contracts.title'), count: ownerProfileStats.contracts, icon: FileText, activeIconColor: 'text-blue-600', activeBg: 'bg-blue-50' },
                      { key: 'archived', label: t('admin.archived'), count: ownerProfileStats.archived, icon: Archive, activeIconColor: 'text-orange-600', activeBg: 'bg-orange-50' },
                    ]
                    return (
                      <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-100">
                        {/* Header */}
                        <div className="bg-gradient-to-br from-primary via-primary to-primary-700 px-6 pt-6 pb-0">
                          <div className="flex items-start gap-5 mb-6">
                            {/* Avatar */}
                            <div className="w-18 h-18 w-[72px] h-[72px] rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 text-2xl font-bold text-white shadow-lg">
                              {selectedOwnerProfile.name?.charAt(0)?.toUpperCase() || <User size={28} />}
                            </div>
                            {/* Info or Edit form */}
                            <div className="flex-1 min-w-0">
                              {ownerProfileEditing ? (
                                <form onSubmit={handleOwnerProfileSave} className="space-y-3 max-w-xl">
                                  <input
                                    required
                                    value={ownerProfileForm.name}
                                    onChange={e => setOwnerProfileForm(p => ({ ...p, name: e.target.value }))}
                                    placeholder={t('placeholders.fullName') || 'Full Name'}
                                    className="w-full px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 font-bold text-lg outline-none focus:bg-white/25"
                                  />
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="text-white/60 text-xs">{t('placeholders.phone1') || 'Phone 1'}</span>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input type="radio" name="ownerDp"
                                            checked={ownerProfileForm.default_phone === ownerProfileForm.phone || !ownerProfileForm.default_phone}
                                            onChange={() => setOwnerProfileForm(p => ({ ...p, default_phone: p.phone }))}
                                            className="accent-yellow-400"
                                          />
                                          <span className="text-yellow-300 text-xs">★ default</span>
                                        </label>
                                      </div>
                                      <input
                                        value={ownerProfileForm.phone}
                                        onChange={e => setOwnerProfileForm(p => ({ ...p, phone: e.target.value }))}
                                        placeholder={t('placeholders.phone1') || 'Phone 1'}
                                        className="w-full px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 text-sm outline-none"
                                      />
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="text-white/60 text-xs">{t('placeholders.phone2') || 'Phone 2'}</span>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input type="radio" name="ownerDp"
                                            checked={ownerProfileForm.default_phone === ownerProfileForm.phone2 && !!ownerProfileForm.phone2}
                                            onChange={() => setOwnerProfileForm(p => ({ ...p, default_phone: p.phone2 }))}
                                            className="accent-yellow-400"
                                          />
                                          <span className="text-yellow-300 text-xs">★ default</span>
                                        </label>
                                      </div>
                                      <input
                                        value={ownerProfileForm.phone2}
                                        onChange={e => setOwnerProfileForm(p => ({ ...p, phone2: e.target.value }))}
                                        placeholder={t('placeholders.phone2') || 'Phone 2'}
                                        className="w-full px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 text-sm outline-none"
                                      />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <input
                                      value={ownerProfileForm.email}
                                      onChange={e => setOwnerProfileForm(p => ({ ...p, email: e.target.value }))}
                                      placeholder={t('user.email') || 'Email'}
                                      className="px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 text-sm outline-none"
                                    />
                                    <input
                                      value={ownerProfileForm.address}
                                      onChange={e => setOwnerProfileForm(p => ({ ...p, address: e.target.value }))}
                                      placeholder={t('property.address') || 'Address'}
                                      className="px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 text-sm outline-none"
                                    />
                                  </div>
                                  <textarea
                                    rows={2}
                                    value={ownerProfileForm.notes}
                                    onChange={e => setOwnerProfileForm(p => ({ ...p, notes: e.target.value }))}
                                    placeholder={t('property.notes') || 'Notes...'}
                                    className="w-full px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white placeholder-white/40 text-sm outline-none resize-none"
                                  />
                                  <div className="flex gap-2">
                                    <button type="submit" disabled={ownerProfileSaving}
                                      className="flex items-center gap-1.5 px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg text-sm font-semibold disabled:opacity-60">
                                      {ownerProfileSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} {t('actions.save')}
                                    </button>
                                    <button type="button" onClick={() => setOwnerProfileEditing(false)}
                                      className="flex items-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/20 text-white/70 rounded-lg text-sm">
                                      <X size={13} /> {t('actions.cancel')}
                                    </button>
                                  </div>
                                </form>
                              ) : (
                                <>
                                  <h2 className="text-xl font-bold text-white mb-2">{selectedOwnerProfile.name}</h2>
                                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-white/70 text-sm">
                                    {(selectedOwnerProfile.default_phone || selectedOwnerProfile.phone) && (
                                      <span className="flex items-center gap-1.5">
                                        <Phone size={13} /> {selectedOwnerProfile.default_phone || selectedOwnerProfile.phone}
                                        <span className="text-yellow-300 text-xs">★</span>
                                      </span>
                                    )}
                                    {selectedOwnerProfile.phone2 && selectedOwnerProfile.phone2 !== (selectedOwnerProfile.default_phone || selectedOwnerProfile.phone) && (
                                      <span className="flex items-center gap-1.5"><Phone size={13} /> {selectedOwnerProfile.phone2}</span>
                                    )}
                                    {selectedOwnerProfile.email && <span className="flex items-center gap-1.5"><Mail size={13} /> {selectedOwnerProfile.email}</span>}
                                    {selectedOwnerProfile.address && <span className="flex items-center gap-1.5"><MapPin size={13} /> {selectedOwnerProfile.address}</span>}
                                  </div>
                                  {selectedOwnerProfile.notes && <p className="mt-2 text-white/40 text-xs italic">{selectedOwnerProfile.notes}</p>}
                                  <div className="flex items-center gap-2 mt-3">
                                    <button onClick={() => setOwnerProfileEditing(true)}
                                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-semibold border border-white/20 transition-colors">
                                      <Edit3 size={11} /> {t('actions.edit')}
                                    </button>
                                    <button onClick={handleOwnerProfileDelete}
                                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg text-xs font-semibold border border-red-400/20 transition-colors">
                                      <Trash2 size={11} /> {t('actions.delete')}
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>
                          {/* Stats / Tab navigation */}
                          <div className="grid grid-cols-3 gap-3 mb-0">
                            {ownerTabConfig.map(({ key, label, count, icon: Icon, activeIconColor, activeBg }) => (
                              <button key={key} onClick={() => setOwnerProfileTab(key)}
                                className={`flex items-center gap-3 p-3 rounded-t-xl transition-all ${
                                  ownerProfileTab === key ? 'bg-white shadow-lg' : 'bg-white/10 hover:bg-white/20'
                                }`}>
                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                  ownerProfileTab === key ? activeBg : 'bg-white/15'
                                }`}>
                                  <Icon size={16} className={ownerProfileTab === key ? activeIconColor : 'text-white'} />
                                </div>
                                <div className="text-left">
                                  <div className={`text-lg font-bold ${ownerProfileTab === key ? 'text-gray-900' : 'text-white'}`}>{count}</div>
                                  <div className={`text-xs ${ownerProfileTab === key ? 'text-gray-500' : 'text-white/60'}`}>{label}</div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                        {/* Tab content */}
                        <div className="bg-white px-6 py-6">
                          {ownerProfileTab === 'listings' && (
                            <OwnerListingsPanel
                              ownerId={String(selectedOwnerProfile.id)}
                              ownerName={selectedOwnerProfile.name}
                              ownerPhone={selectedOwnerProfile.default_phone || selectedOwnerProfile.phone}
                              user={user}
                              t={t}
                              onStatsChange={() => fetchOwnerProfileStats(selectedOwnerProfile.id)}
                            />
                          )}
                          {ownerProfileTab === 'contracts' && (
                            <OwnerContractsPanel
                              ownerId={String(selectedOwnerProfile.id)}
                              ownerName={selectedOwnerProfile.name}
                              user={user}
                              t={t}
                              language={language}
                            />
                          )}
                          {ownerProfileTab === 'archived' && (
                            <OwnerArchivePanel
                              ownerId={String(selectedOwnerProfile.id)}
                              ownerName={selectedOwnerProfile.name}
                              user={user}
                              t={t}
                            />
                          )}
                        </div>
                      </div>
                    )
                  })()}
                </div>
              </div>
            )}
          </>
        )}



      </div>{/* end max-width content */}

      {/* ══════ FINANCE MODAL (Step 2) ══════ */}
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
                        { code: 'ar', label: 'العربية' }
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
                      <button type="button" onClick={() => { setShowAddListingModal(false); setShowOwnerModalListing(true) }}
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

      {/* ── Edit Building Modal ── */}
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

      {/* ── Add Building Modal ── */}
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

      {/* ── Building Apartments Modal ── */}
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
                  {selectedBuilding.totalFloors > 0 && `${selectedBuilding.totalFloors} ${t('property.floors') || 'Floors'} · `}
                  {buildingApartments.length} {t('nav.listings') || 'Units'}
                  {selectedBuilding.city && ` · ${selectedBuilding.city}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {canEdit && (
                  <button onClick={() => setShowAddApartmentModal(true)}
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
                    <button onClick={() => setShowAddApartmentModal(true)}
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

      {/* ── Add Apartment Modal ── */}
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
                <form id="add-apartment-form" onSubmit={handleAddApartmentSubmit} className="space-y-4">

                  {/* Step 1: Type + Status — most important, shown first */}
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5">{t('projects.unitTypeListing') || 'Unit Type & Listing'}</p>
                    {(() => {
                      const TYPE_ICONS = { Apartment:'🏢', Studio:'🛋️', Penthouse:'🌆', Office:'💼', Shop:'🏪', House:'🏠', Villa:'🏡', Land:'🌍', Building:'🏗️', Farm:'🌾', Chalet:'🏕️' }
                      // Only show sub-unit types (Apartment, Studio, Office, Shop, etc.) - not main listings
                      const items = getSubunitTypes().length > 0 ? getSubunitTypes() : [
                        { name: 'Apartment' }, { name: 'Studio' }, { name: 'Penthouse' }, { name: 'Office' }, { name: 'Shop' }
                      ]
                      const colsStyle = { display: 'grid', gridTemplateColumns: `repeat(${Math.min(items.length, 5)}, minmax(0, 1fr))`, gap: '0.5rem', marginBottom: '0.75rem' }
                      return (
                        <div style={colsStyle}>
                          {items.map((typeItem) => {
                            const v = typeItem.name
                            const icon = TYPE_ICONS[v] || '🏠'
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
                <button type="submit" form="add-apartment-form" disabled={addApartmentSaving}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-60 text-sm font-bold">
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
          setShowAddListingModal(true)
        }}
        t={t}
        preSelected={selectedListingOwner}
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
      />
      <OwnerSelectionModal
        open={showOwnerModalApartment}
        onClose={() => setShowOwnerModalApartment(false)}
        onSelect={(owner) => {
          setSelectedApartmentOwner(owner)
          setShowOwnerModalApartment(false)
        }}
        t={t}
        preSelected={selectedApartmentOwner}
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
    </div>
  )
}
