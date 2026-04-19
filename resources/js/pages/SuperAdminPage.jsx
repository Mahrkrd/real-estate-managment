// Helper to generate user number like ┌. 2026-001
function getUserNumber(index) {
  const year = 2026;
  const num = String(index + 1).padStart(3, '0');
  return `${year}-${num}`;
}

const ALL_LANGUAGES = [
  { code: 'badini', name: 'Badini' },
  { code: 'en', name: 'English' },
  { code: 'ar', name: 'Arabic' },
]

import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { useAdminStore, usePropertyStore, useLanguageStore } from '../lib/data'
import { apiClient } from '../lib/api'
import {
  Users,
  AlertTriangle,
  AlertCircle,
  PauseCircle,
  Mail,
  Clock,
  Timer,
  PlayCircle,
  ArrowUpCircle,
  ArrowRight,
  Shield,
  Globe,
  Building,
  MapPin,
  Phone,
  User,
  Image as ImageIcon,
  Trash2,
  Upload,
  Plus,
  Calendar,
  FileText,
} from 'lucide-react'
import InfiniteScrollSentinel from '../components/InfiniteScrollSentinel'
import useInfiniteScroll from '../hooks/useInfiniteScroll'

export default function SuperAdminAdminsPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const { fetchAdmins, admins: storeAdmins, getAdmins, addAdmin, updateAdmin, suspendAdmin, activateAdmin, upgradeAdmin } = useAdminStore()
  const { fetchProperties, properties: storeProperties, getProperties, getArchivedProperties } = usePropertyStore()
  const [admins, setAdmins] = useState([])
  const [adminStats, setAdminStats] = useState({})
  const [loading, setLoading] = useState(true)

  // Infinite scroll state
  const [visibleCount, setVisibleCount] = useState(12)
  const itemsPerPage = 12

  // Form state for creating admin
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    defaultLanguage: 'badini',
    defaultContractLanguage: 'badini',
    accountPlan: 'yearly',
    office_name: '',
    phone_1: '',
    phone_2: '',
    manager_name: '',
    address: '',
    office_logo: ''
  })
  const [newLanguages, setNewLanguages] = useState(['badini'])
  const [newContractLanguages, setNewContractLanguages] = useState(['badini', 'ar'])
  const [logoPreview, setLogoPreview] = useState('')
  const [isUploadingLogo, setIsUploadingLogo] = useState(false)
  const [formError, setFormError] = useState(null)
  const [formLoading, setFormLoading] = useState(false)

  useEffect(() => {
    if (user && user.role === 'super_admin') {
      fetchAdmins()
      usePropertyStore.getState().fetchAllProperties()
    }
  }, [user, fetchAdmins])

  useEffect(() => {
    // Check if super admin
    if (!user) {
      navigate('/login')
      return
    }

    if (user.role !== 'super_admin') {
      navigate('/dashboard')
      return
    }
    // Process data when store changes
    console.log('[SuperAdminAdminsPage] StoreAdmins change:', storeAdmins.length)
    console.log('[SuperAdminAdminsPage] StoreProperties change:', storeProperties.length)

    const allAdmins = getAdmins()
    console.log('[SuperAdminAdminsPage] Processed allAdmins:', allAdmins.length)

    // Sort: super_admin first, then regular admins, newest first within each role
    const sortedAdmins = allAdmins.sort((a, b) => {
      if (a.role === 'super_admin' && b.role !== 'super_admin') return -1
      if (a.role !== 'super_admin' && b.role === 'super_admin') return 1
      return (b.id || 0) - (a.id || 0)
    })
    setAdmins(sortedAdmins)

    const globalProperties = storeProperties || []

    // Calculate stats for each admin — buildings are NOT listings, only real listings count
    const stats = {}
    const countRealListings = (props) => {
      let active = 0, archived = 0;
      // Exclude project listings
      const filtered = props.filter(p => !p.project_id);
      filtered.forEach(p => {
        if (p.type === 'Building') {
          // Building is a container, not a listing. Count its apartments instead.
          const apartments = p.apartmentListings || [];
          apartments.forEach(apt => {
            const s = apt.listingStatus || apt.listing_status;
            if (s === 'archived' || s === 'rented') {
              archived++;
            } else {
              active++;
            }
          });
        } else if (!p.parent_listing_id && !p.parentListing) {
          // Standalone listing
          if (p.listingStatus === 'archived' || p.listingStatus === 'rented') {
            archived++;
          } else {
            active++;
          }
        }
        // Children (parent_listing_id set) are counted via building's apartmentListings
      });
      return { active, archived };
    };

    sortedAdmins.forEach(admin => {
      if (admin.role === 'super_admin') {
        // System-wide totals
        const counts = countRealListings(globalProperties);
        stats[admin.id] = {
          listingsCount: counts.active,
          archivedCount: counts.archived
        }
      } else {
        // Per-admin
        const adminProperties = globalProperties.filter(p => String(p.addedBy) === String(admin.id))
        const counts = countRealListings(adminProperties);
        stats[admin.id] = {
          listingsCount: counts.active,
          archivedCount: counts.archived
        }
      }
    })

    console.log('[SuperAdminAdminsPage] Stats calculated, setting loading false')
    setAdminStats(stats)
    setLoading(false)
  }, [user, storeAdmins, storeProperties, getAdmins, getProperties, getArchivedProperties, navigate])

  const paginatedAdmins = admins.slice(0, visibleCount)

  const hasMoreAdmins = visibleCount < admins.length
  const fetchMoreAdmins = useCallback(() => {
    setVisibleCount(prev => Math.min(prev + itemsPerPage, admins.length))
  }, [admins.length, itemsPerPage])
  const { sentinelRef: adminSentinelRef } = useInfiniteScroll({ fetchMore: fetchMoreAdmins, hasMore: hasMoreAdmins, isLoading: false })

  const handleCreateAdmin = async (e) => {
    e.preventDefault()
    setFormError(null)

    if (!form.email || !form.password || !form.confirm) {
      setFormError(t('errors.emailPasswordRequired'))
      return
    }
    if (form.password !== form.confirm) {
      setFormError(t('errors.passwordsDoNotMatch'))
      return
    }
    if (newLanguages.length === 0) {
      setFormError(t('errors.selectSystemLanguage'))
      return
    }
    if (newContractLanguages.length === 0) {
      setFormError(t('errors.selectContractLanguage'))
      return
    }

    // Check uniqueness in frontend store
    const existing = getAdmins().find(a => a.email === form.email)
    if (existing) {
      setFormError(t('errors.emailAlreadyExists'))
      return
    }

    setFormLoading(true)
    try {
      // Ensure default language is among selected languages
      let defaultLang = form.defaultLanguage
      if (!newLanguages.includes(defaultLang)) {
        defaultLang = newLanguages[0]
      }
      let defaultContractLang = form.defaultContractLanguage
      if (!newContractLanguages.includes(defaultContractLang)) {
        defaultContractLang = newContractLanguages[0]
      }

      await addAdmin({
        name: form.name,
        email: form.email,
        password: form.password,
        languages: newLanguages,
        contract_languages: newContractLanguages,
        default_language: defaultLang,
        default_contract_language: defaultContractLang,
        account_plan: form.accountPlan,
        office_name: form.office_name,
        phone_1: form.phone_1,
        phone_2: form.phone_2,
        manager_name: form.manager_name,
        address: form.address,
        office_logo: form.office_logo,
      })

      setForm({
        name: '',
        email: '',
        password: '',
        confirm: '',
        defaultLanguage: 'badini',
        defaultContractLanguage: 'badini',
        accountPlan: 'yearly',
        office_name: '',
        phone_1: '',
        phone_2: '',
        manager_name: '',
        address: '',
        office_logo: ''
      })
      setNewLanguages(['badini'])
      setNewContractLanguages(['badini', 'ar'])
      setLogoPreview('')
      setFormLoading(false)
    } catch (e) {
      setFormError(e.message || t('errors.failedCreateAdmin'))
      setFormLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="h-full bg-gray-50/50 flex flex-col space-y-6">
      {/* Premium Header */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32 transition-transform group-hover:scale-110"></div>
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
              <Users size={32} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">
                {t('admins.title')}
              </h1>
              <p className="text-sm font-bold text-gray-500 uppercase tracking-widest mt-1">
                {t('dashboard.manageAdminsDesc')}
              </p>
            </div>
          </div>
            <button
              onClick={() => document.getElementById('create-form').scrollIntoView({ behavior: 'smooth' })}
              className="flex items-center justify-center gap-3 px-8 py-4 bg-primary text-white rounded-2xl font-black text-sm uppercase tracking-wider hover:bg-primary-600 transition-all shadow-xl shadow-primary/20 active:scale-95 border border-primary-600 self-start"
            >
              <Plus size={20} />
              <span>{t('admins.addAdmin')}</span>
            </button>
        </div>
      </div>

      {/* Admins Grid */}
      {admins.length === 0 ? (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-20 text-center">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle size={40} className="text-gray-300" />
          </div>
          <h3 className="text-2xl font-black text-gray-900 mb-2">{t('admins.noAdmins')}</h3>
          <p className="text-gray-500 font-medium">{t('admin.createFirstAdmin')}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {paginatedAdmins.map((admin, idx) => {
              const stats = adminStats[admin.id] || { listingsCount: 0, archivedCount: 0 }
              const userNumber = getUserNumber(idx);
              const daysLeft = admin.days_remaining != null ? Number(admin.days_remaining) : null
              const isExpired = !!admin.is_expired
              const isSuspended = !!admin.is_suspended || admin.status === 'suspended'
              const isWarning = daysLeft !== null && daysLeft <= 30 && daysLeft > 0
              const adminLangs = admin.languages || []
              const adminDefaultLang = admin.default_language || 'badini'

              if (admin.role === 'super_admin') {
                return (
                  <div key={admin.id} className="bg-slate-900 rounded-[2.5rem] shadow-2xl border border-white/10 overflow-hidden group flex flex-col h-full relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -mr-16 -mt-16 group-hover:bg-blue-500/20 transition-all duration-700"></div>
                    
                    <div className="p-8 flex-1 flex flex-col relative z-10">
                      <div className="flex items-start justify-between mb-8">
                        <div className="flex gap-5">
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20 ring-4 ring-white/5">
                            <Shield size={32} className="text-white" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-xl font-black text-white tracking-tight">{admin.name}</h3>
                            <p className="text-xs font-bold text-blue-400 uppercase tracking-[0.2em] mt-1">{t('admin.systemMaster')}</p>
                          </div>
                        </div>
                        <div className="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-blue-500 text-white shadow-lg shadow-blue-500/30">
                          {t('admin.rootAlpha')}
                        </div>
                      </div>

                      <div className="bg-white/5 rounded-2xl p-6 border border-white/10 mb-8 backdrop-blur-sm">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] mb-4">{t('admin.totalSystemAssets')}</p>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-2xl font-black text-white">{stats.listingsCount}</p>
                            <p className="text-[9px] text-gray-500 font-bold uppercase">{t('admin.allProperties')}</p>
                          </div>
                          <div>
                            <p className="text-2xl font-black text-white">{stats.archivedCount}</p>
                            <p className="text-[9px] text-gray-500 font-bold uppercase">{t('admin.archiveVault')}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 mb-8">
                        <div className="flex items-center gap-3 text-gray-400">
                          <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                            <Mail size={14} />
                          </div>
                          <span className="text-[11px] font-bold">{admin.email}</span>
                        </div>
                        <div className="flex items-center gap-3 text-gray-400">
                          <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                            <Globe size={14} />
                          </div>
                          <span className="text-[11px] font-bold">{t('admin.globalSystemAccess')}</span>
                        </div>
                      </div>

                      <div className="mt-auto">
                        <button
                          onClick={() => navigate(`/super-admin/admins/${admin.id}`)}
                          className="w-full flex items-center justify-between px-6 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-xs uppercase tracking-[0.1em] transition-all shadow-xl shadow-blue-500/20 group-hover:translate-y-[-2px]"
                        >
                          <span>{t('admin.editProfile')}</span>
                          <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              }

              return (
                <div key={admin.id} className={`bg-white rounded-[2.5rem] shadow-sm hover:shadow-2xl transition-all duration-500 border border-gray-100 overflow-hidden group flex flex-col h-full relative ${isExpired ? 'ring-2 ring-red-500/20' : isSuspended ? 'ring-2 ring-orange-500/20' : ''}`}>

                  {/* Status Banner */}
                  {(isExpired || isSuspended || isWarning) && (
                    <div className={`px-6 py-2 content-center text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${isExpired ? 'bg-red-500 text-white' :
                      isSuspended ? 'bg-orange-500 text-white' :
                        'bg-yellow-400 text-yellow-900'
                      }`}>
                      {isExpired ? <AlertCircle size={14} /> : isSuspended ? <PauseCircle size={14} /> : <AlertTriangle size={14} />}
                      <span>
                        {isExpired ? t('admin.accountExpired') : isSuspended ? t('admin.suspended') : `${daysLeft} ${t('admin.daysRemaining')}`}
                      </span>
                    </div>
                  )}

                  <div className="p-8 flex-1 flex flex-col">
                    {/* Header: Office & Admin */}
                    <div className="flex items-start justify-between mb-8">
                      <div className="flex gap-5">
                        <div className="relative">
                          <div className={`w-16 h-16 rounded-2xl overflow-hidden border-2 p-1 bg-white shadow-sm flex items-center justify-center transition-transform group-hover:scale-110 duration-500 ${isExpired ? 'border-red-100' : 'border-gray-50'}`}>
                            {admin.office_logo ? (
                              <img src={admin.office_logo} alt="Office Logo" className="w-full h-full object-contain rounded-xl" />
                            ) : (
                              <Building size={28} className="text-gray-300" />
                            )}
                          </div>
                          <div className="absolute -bottom-2 -right-2 bg-primary text-white text-[9px] font-black px-2 py-1 rounded-lg border-2 border-white shadow-lg">
                            {userNumber}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xl font-black text-gray-900 truncate tracking-tight">{admin.name}</h3>
                          <p className="text-xs font-bold text-primary uppercase tracking-wider mt-1 truncate max-w-[150px]">
                            {admin.office_name || t('admin.individualAdmin')}
                          </p>
                          <div className="flex items-center gap-2 mt-2 text-gray-400">
                            <Mail size={12} />
                            <span className="text-[11px] font-medium truncate max-w-[150px]">{admin.email}</span>
                          </div>
                        </div>
                      </div>

                      <div className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-colors ${isSuspended ? 'bg-orange-50 text-orange-600 border-orange-100' :
                        isExpired ? 'bg-red-50 text-red-600 border-red-100' :
                          admin.status === 'active' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                            'bg-gray-50 text-gray-500 border-gray-100'
                        }`}>
                        {isSuspended ? t('admin.suspended') : isExpired ? t('admin.expired') : admin.status === 'active' ? t('status.active') : t('admin.offline')}
                      </div>
                    </div>

                    {/* Dashboard Metrics */}
                    <div className="grid grid-cols-2 gap-4 mb-8">
                      <div className="bg-gray-50 rounded-2xl p-4 transition-colors group-hover:bg-primary/5">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('status.active')}</p>
                        <div className="flex items-end gap-1">
                          <span className="text-2xl font-black text-gray-900 leading-none">{stats.listingsCount}</span>
                          <span className="text-[10px] font-bold text-gray-500 pb-0.5 tracking-tight">{t('admin.listings')}</span>
                        </div>
                      </div>
                      <div className="bg-gray-50 rounded-2xl p-4 transition-colors group-hover:bg-purple-50">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">{t('admin.archive')}</p>
                        <div className="flex items-end gap-1">
                          <span className="text-2xl font-black text-gray-900 leading-none">{stats.archivedCount}</span>
                          <span className="text-[10px] font-bold text-gray-500 pb-0.5 tracking-tight">{t('admin.items')}</span>
                        </div>
                      </div>
                    </div>

                    {/* Plan & Subscription Wrapper */}
                    <div className="bg-gray-50/50 rounded-2xl p-5 mb-8 border border-gray-100 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-gray-500">
                          <Calendar size={14} />
                          <span className="text-[10px] font-bold uppercase">{t('admin.planPeriod')}</span>
                        </div>
                        <span className="text-[10px] font-black text-gray-900 bg-white px-2 py-0.5 rounded-md shadow-sm border border-gray-100">
                          {admin.account_plan === 'trial' ? t('admin.freeTrial') : t('admin.annualPlan')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <div className="space-y-0.5">
                          <p className="text-[9px] text-gray-400 font-black uppercase">{t('admin.started')}</p>
                          <p className="font-bold text-gray-700">{admin.plan_started_at ? new Date(admin.plan_started_at).toLocaleDateString() : 'ΓÇö'}</p>
                        </div>
                        <div className="w-px h-8 bg-gray-200"></div>
                        <div className="text-right space-y-0.5">
                          <p className="text-[9px] text-gray-400 font-black uppercase">{t('admin.expires')}</p>
                          <p className={`font-black ${isExpired ? 'text-red-600' : isWarning ? 'text-yellow-600' : 'text-gray-900'}`}>
                            {admin.plan_expires_at ? new Date(admin.plan_expires_at).toLocaleDateString() : 'ΓÇö'}
                          </p>
                        </div>
                      </div>

                      {daysLeft !== null && !isExpired && (
                        <div className="pt-2">
                          <div className="flex justify-between items-center mb-1.5">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('admin.usageLimit')}</span>
                            <span className="text-[10px] font-black text-primary">{daysLeft} {t('admin.daysLeft')}</span>
                          </div>
                          <div className="w-full h-1.5 bg-white rounded-full overflow-hidden border border-gray-100">
                            <div
                              className={`h-full transition-all duration-1000 ${daysLeft <= 7 ? 'bg-red-500' : daysLeft <= 30 ? 'bg-yellow-400' : 'bg-primary'}`}
                              style={{ width: `${Math.min(100, (daysLeft / 365) * 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Language Settings ΓÇö Dual */}
                    <div className="bg-gray-50/50 rounded-2xl p-5 mb-8 border border-gray-100 space-y-4">
                      <div className="flex items-center gap-2 mb-1">
                        <Globe size={14} className="text-violet-600" />
                        <span className="text-[10px] font-black uppercase tracking-wider text-gray-600">{t('admin.languages')}</span>
                      </div>
                      {/* System Languages */}
                      <div>
                        <p className="text-[9px] font-black text-purple-500 uppercase tracking-widest mb-1.5">{t('admin.system')}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_LANGUAGES.filter(l => adminLangs.includes(l.code)).map(lang => (
                            <span key={lang.code} className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold border ${
                              adminDefaultLang === lang.code
                                ? 'bg-purple-100 text-purple-700 border-purple-200'
                                : 'bg-white text-gray-600 border-gray-100'
                            }`}>
                              <span>{lang.flag}</span>
                              <span>{lang.name}</span>
                              {adminDefaultLang === lang.code && (
                                <span className="text-[7px] font-black text-purple-500 bg-purple-200/60 px-1 py-px rounded">{t('admin.def')}</span>
                              )}
                            </span>
                          ))}
                          {adminLangs.length === 0 && <span className="text-[10px] text-gray-400 italic">{t('admin.all')}</span>}
                        </div>
                      </div>
                      {/* Contract Languages */}
                      <div>
                        <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mb-1.5">{t('admin.contract')}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(() => {
                            const cLangs = (() => { try { const c = admin.contract_languages; return (typeof c === 'string' ? JSON.parse(c) : c) || [] } catch { return [] } })()
                            const cDefault = admin.default_contract_language || 'badini'
                            return cLangs.length > 0 ? ALL_LANGUAGES.filter(l => cLangs.includes(l.code)).map(lang => (
                              <span key={lang.code} className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold border ${
                                cDefault === lang.code
                                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                  : 'bg-white text-gray-600 border-gray-100'
                              }`}>
                                <span>{lang.flag}</span>
                                <span>{lang.name}</span>
                                {cDefault === lang.code && (
                                  <span className="text-[7px] font-black text-emerald-500 bg-emerald-200/60 px-1 py-px rounded">{t('admin.def')}</span>
                                )}
                              </span>
                            )) : <span className="text-[10px] text-gray-400 italic">{t('admin.all')}</span>
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Actions Grid */}
                    <div className="mt-auto space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        {!isSuspended && !isExpired ? (
                          <button
                            onClick={async () => {
                              if (confirm(t('dialogs.confirmSuspend', { name: admin.name }))) {
                                await suspendAdmin(admin.id)
                                fetchAdmins()
                              }
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-3 bg-orange-50 text-orange-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-orange-600 hover:text-white transition-all border border-orange-100"
                          >
                            <PauseCircle size={14} />
                            {t('admin.suspend')}
                          </button>
                        ) : (
                          <button
                            onClick={async () => {
                              await activateAdmin(admin.id)
                              fetchAdmins()
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-3 bg-emerald-50 text-emerald-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all border border-emerald-100"
                          >
                            <PlayCircle size={14} />
                            {t('admin.activate')}
                          </button>
                        )}

                        {(admin.account_plan === 'trial' || isExpired || daysLeft !== null && daysLeft <= 30) && (
                          <button
                            onClick={async () => {
                              const label = admin.account_plan === 'trial' ? t('admin.upgradePlan') : t('admin.renewPlan')
                              if (confirm(`${label} - ${admin.name}?`)) {
                                await upgradeAdmin(admin.id)
                                fetchAdmins()
                              }
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-50 text-blue-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all border border-blue-100 shadow-sm"
                          >
                            <ArrowUpCircle size={14} />
                            {admin.account_plan === 'trial' ? t('admin.upgrade') : t('admin.renew')}
                          </button>
                        )}
                      </div>

                      <button
                        onClick={() => navigate(`/super-admin/admins/${admin.id}`)}
                        className="w-full flex items-center justify-between px-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-[0.1em] hover:bg-primary transition-all shadow-xl shadow-slate-900/10 group-hover:translate-y-[-2px]"
                      >
                        <span>{t('admin.inspectDashboard')}</span>
                        <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Infinite Scroll Sentinel */}
          <InfiniteScrollSentinel
            sentinelRef={adminSentinelRef}
            isLoading={false}
            hasMore={hasMoreAdmins}
            total={admins.length}
            loadedCount={Math.min(visibleCount, admins.length)}
          />
        </>
      )}

      {/* Create Admin Form (Super Admin Only) */}
      <div id="create-form" className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-primary to-blue-700 p-6 text-white">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Users size={24} />
            {t('admin.createNewAccount')}
          </h2>
          <p className="text-blue-100 text-sm mt-1 opacity-90">{t('admin.createFormSubtitle')}</p>
        </div>

        <div className="p-8">
          {formError && (
            <div className="bg-red-50 border-s-4 border-red-500 p-4 mb-6 rounded-r-lg flex items-center gap-3">
              <AlertCircle className="text-red-500" size={20} />
              <div className="text-sm text-red-700 font-medium">{formError}</div>
            </div>
          )}

          <form onSubmit={handleCreateAdmin} className="space-y-8">
            {/* Identity Section */}
            <div>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">{t('admin.identityCredentials')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1">{t('admin.fullName')}</label>
                  <input
                    type="text"
                    placeholder={t('placeholders.fullName')}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1">{t('admin.emailAddress')}</label>
                  <input
                    type="email"
                    placeholder={t('placeholders.email')}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1">{t('admin.systemPassword')}</label>
                  <input
                    type="password"
                    placeholder={t('placeholders.enterPassword')}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1">{t('admin.confirmPassword')}</label>
                  <input
                    type="password"
                    placeholder={t('placeholders.enterPassword')}
                    value={form.confirm}
                    onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                    required
                  />
                </div>

                {/* Account Plan Selector */}
                <div className="sm:col-span-2 space-y-2">
                  <label className="text-sm font-semibold text-gray-700 ms-1">{t('admin.accountPlan')}</label>
                  <div className="grid grid-cols-2 gap-4">
                    <div
                      onClick={() => setForm(f => ({ ...f, accountPlan: 'trial' }))}
                      className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 cursor-pointer transition-colors ${form.accountPlan === 'trial'
                        ? 'border-purple-500 bg-purple-50 shadow-md'
                        : 'border-gray-200 bg-gray-50 hover:border-purple-300'
                        }`}
                    >
                      <Timer size={28} className={form.accountPlan === 'trial' ? 'text-purple-600' : 'text-gray-400'} />
                      <span className={`text-sm font-bold ${form.accountPlan === 'trial' ? 'text-purple-700' : 'text-gray-600'}`}>{t('admin.tenDayTrial')}</span>
                      <span className="text-[10px] text-gray-500 text-center">{t('admin.trialDescription')}</span>
                    </div>
                    <div
                      onClick={() => setForm(f => ({ ...f, accountPlan: 'yearly' }))}
                      className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 cursor-pointer transition-colors ${form.accountPlan === 'yearly'
                        ? 'border-teal-500 bg-teal-50 shadow-md'
                        : 'border-gray-200 bg-gray-50 hover:border-teal-300'
                        }`}
                    >
                      <Clock size={28} className={form.accountPlan === 'yearly' ? 'text-teal-600' : 'text-gray-400'} />
                      <span className={`text-sm font-bold ${form.accountPlan === 'yearly' ? 'text-teal-700' : 'text-gray-600'}`}>{t('admin.oneYearPlan')}</span>
                      <span className="text-[10px] text-gray-500 text-center">{t('admin.yearlyDescription')}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <hr className="border-gray-100" />

            {/* Office Details Section */}
            <div>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">{t('admin.officeInformation')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-sm font-semibold text-gray-700 ms-1 flex items-center gap-1">
                    <Building size={14} className="text-gray-400" /> {t('admin.officeName')}
                  </label>
                  <input
                    type="text"
                    placeholder={t('placeholders.officeName')}
                    value={form.office_name}
                    onChange={(e) => setForm({ ...form, office_name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1 flex items-center gap-1">
                    <Phone size={14} className="text-gray-400" /> {t('admin.phone1')}
                  </label>
                  <input
                    type="text"
                    placeholder="0751 744 7374"
                    value={form.phone_1}
                    onChange={(e) => setForm({ ...form, phone_1: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1 flex items-center gap-1">
                    <Phone size={14} className="text-gray-400" /> {t('admin.phone2')}
                  </label>
                  <input
                    type="text"
                    placeholder="0750 429 5601"
                    value={form.phone_2}
                    onChange={(e) => setForm({ ...form, phone_2: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1 flex items-center gap-1">
                    <User size={14} className="text-gray-400" /> {t('admin.managerName')}
                  </label>
                  <input
                    type="text"
                    placeholder={t('placeholders.managerName')}
                    value={form.manager_name}
                    onChange={(e) => setForm({ ...form, manager_name: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-gray-700 ms-1 flex items-center gap-1">
                    <MapPin size={14} className="text-gray-400" /> {t('admin.address')}
                  </label>
                  <input
                    type="text"
                    placeholder={t('placeholders.address')}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  />
                </div>

                {/* Logo Upload handling for New Admin */}
                <div className="sm:col-span-2 space-y-2 mt-2">
                  <label className="text-sm font-semibold text-gray-700 ms-1">{t('admin.officeLogo')}</label>
                  <div className="flex items-center gap-4 p-4 bg-gray-50 border border-dashed border-gray-300 rounded-2xl">
                    <div className="w-16 h-16 bg-white border border-gray-100 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0 relative group">
                      {logoPreview ? (
                        <img src={logoPreview} alt="Logo Preview" className="w-full h-full object-contain p-1" />
                      ) : (
                        <ImageIcon size={24} className="text-gray-300" />
                      )}
                      {logoPreview && (
                        <button
                          type="button"
                          onClick={() => { setLogoPreview(''); setForm({ ...form, office_logo: '' }) }}
                          className="absolute inset-0 bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-2">{t('admin.uploadLogoDescription')}</p>
                      <label className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors">
                        <Upload size={14} />
                        {isUploadingLogo ? t('admin.uploading') : t('admin.selectLogo')}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files[0]
                            if (!file) return
                            setIsUploadingLogo(true)
                            try {
                              const url = await apiClient.uploadImage(file)
                              setLogoPreview(url)
                              setForm({ ...form, office_logo: url })
                            } catch (err) {
                              alert(t('errors.uploadFailed') + ': ' + err.message)
                            } finally {
                              setIsUploadingLogo(false)
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <hr className="border-gray-100" />

            {/* Language Settings Section ΓÇö Dual System + Contract */}
            <div>
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6">{t('admin.languageSettings')}</h3>

              <div className="space-y-6">
                {/* ---- System Languages ---- */}
                <div className="rounded-2xl border border-purple-100 overflow-hidden">
                  <div className="bg-gradient-to-r from-purple-50 to-purple-50/30 px-5 py-3.5 border-b border-purple-100/60">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                          <Globe size={16} className="text-purple-600" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-purple-800 uppercase tracking-wider">{t('admin.systemLanguages')}</h4>
                          <p className="text-[10px] text-gray-500 font-medium mt-0.5">{t('admin.dashboardInterfaceLangs')}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-purple-400 uppercase">{newLanguages.length} {t('status.active').toLowerCase()}</span>
                    </div>
                  </div>

                  <div className="p-4 space-y-1.5">
                    {ALL_LANGUAGES.map(lang => {
                      const enabled = newLanguages.includes(lang.code)
                      const isDefault = form.defaultLanguage === lang.code
                      return (
                        <div
                          key={lang.code}
                          className={`flex items-center justify-between px-4 py-3 rounded-xl cursor-pointer transition-all ${
                            enabled
                              ? isDefault
                                ? 'bg-purple-50 border-2 border-purple-200 shadow-sm'
                                : 'bg-white border-2 border-gray-100 hover:border-purple-100'
                              : 'bg-gray-50/40 border-2 border-transparent hover:border-gray-200'
                          }`}
                          onClick={() => {
                            setNewLanguages(prev => {
                              if (prev.includes(lang.code)) {
                                const next = prev.filter(c => c !== lang.code)
                                if (form.defaultLanguage === lang.code && next.length > 0) {
                                  setForm(f => ({ ...f, defaultLanguage: next[0] }))
                                }
                                return next
                              }
                              return [...prev, lang.code]
                            })
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-[18px] h-[18px] rounded flex items-center justify-center transition-all ${
                              enabled ? 'bg-purple-500' : 'border-2 border-gray-300 bg-white'
                            }`}>
                              {enabled && (
                                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                            <span className="text-base">{lang.flag}</span>
                            <span className={`text-sm font-bold ${enabled ? 'text-gray-800' : 'text-gray-400'}`}>{lang.name}</span>
                            {enabled && isDefault && (
                              <span className="text-[8px] font-black text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded uppercase tracking-wider">{t('admin.default')}</span>
                            )}
                          </div>
                          <div className="relative flex-shrink-0 w-10 h-[22px]">
                            <div className={`w-10 h-[22px] rounded-full transition-colors ${enabled ? 'bg-purple-500' : 'bg-gray-300'}`} />
                            <div className={`absolute top-[3px] w-4 h-4 bg-white rounded-full shadow transition-all ${enabled ? 'left-[21px]' : 'left-[3px]'}`} />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {newLanguages.length > 0 && (
                    <div className="px-4 pb-4">
                      <div className="bg-purple-50/60 rounded-xl p-4 border border-purple-100/50">
                        <label className="text-[10px] font-black text-purple-600 uppercase tracking-widest block mb-2.5">{t('admin.defaultSystemLanguage')}</label>
                        <div className="flex flex-wrap gap-2">
                          {ALL_LANGUAGES.filter(l => newLanguages.includes(l.code)).map(lang => {
                            const isSelected = form.defaultLanguage === lang.code
                            return (
                              <button
                                key={lang.code}
                                type="button"
                                onClick={() => setForm(f => ({ ...f, defaultLanguage: lang.code }))}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border-2 transition-all duration-150 ${
                                  isSelected
                                    ? 'border-purple-400 bg-white shadow-md shadow-purple-100/50 scale-[1.03]'
                                    : 'border-gray-200 bg-white hover:border-purple-200'
                                }`}
                              >
                                <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                                  isSelected ? 'border-purple-500' : 'border-gray-300'
                                }`}>
                                  {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-purple-500" />}
                                </div>
                                <span className="text-sm">{lang.flag}</span>
                                <span className={`text-xs font-bold ${isSelected ? 'text-purple-700' : 'text-gray-500'}`}>{lang.name}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* ---- Contract Languages ---- */}
                <div className="rounded-2xl border border-emerald-100 overflow-hidden">
                  <div className="bg-gradient-to-r from-emerald-50 to-emerald-50/30 px-5 py-3.5 border-b border-emerald-100/60">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                          <FileText size={16} className="text-emerald-600" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-emerald-800 uppercase tracking-wider">{t('admin.contractLanguages')}</h4>
                          <p className="text-[10px] text-gray-500 font-medium mt-0.5">{t('admin.contractLangsDescription')}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-400 uppercase">{newContractLanguages.length} {t('status.active').toLowerCase()}</span>
                    </div>
                  </div>

                  <div className="p-4 space-y-1.5">
                    {ALL_LANGUAGES.map(lang => {
                      const enabled = newContractLanguages.includes(lang.code)
                      const isDefault = form.defaultContractLanguage === lang.code
                      return (
                        <div
                          key={lang.code}
                          className={`flex items-center justify-between px-4 py-3 rounded-xl cursor-pointer transition-all ${
                            enabled
                              ? isDefault
                                ? 'bg-emerald-50 border-2 border-emerald-200 shadow-sm'
                                : 'bg-white border-2 border-gray-100 hover:border-emerald-100'
                              : 'bg-gray-50/40 border-2 border-transparent hover:border-gray-200'
                          }`}
                          onClick={() => {
                            setNewContractLanguages(prev => {
                              if (prev.includes(lang.code)) {
                                const next = prev.filter(c => c !== lang.code)
                                if (form.defaultContractLanguage === lang.code && next.length > 0) {
                                  setForm(f => ({ ...f, defaultContractLanguage: next[0] }))
                                }
                                return next
                              }
                              return [...prev, lang.code]
                            })
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-[18px] h-[18px] rounded flex items-center justify-center transition-all ${
                              enabled ? 'bg-emerald-500' : 'border-2 border-gray-300 bg-white'
                            }`}>
                              {enabled && (
                                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                            <span className="text-base">{lang.flag}</span>
                            <span className={`text-sm font-bold ${enabled ? 'text-gray-800' : 'text-gray-400'}`}>{lang.name}</span>
                            {enabled && isDefault && (
                              <span className="text-[8px] font-black text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded uppercase tracking-wider">{t('admin.default')}</span>
                            )}
                          </div>
                          <div className="relative flex-shrink-0 w-10 h-[22px]">
                            <div className={`w-10 h-[22px] rounded-full transition-colors ${enabled ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                            <div className={`absolute top-[3px] w-4 h-4 bg-white rounded-full shadow transition-all ${enabled ? 'left-[21px]' : 'left-[3px]'}`} />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {newContractLanguages.length > 0 && (
                    <div className="px-4 pb-4">
                      <div className="bg-emerald-50/60 rounded-xl p-4 border border-emerald-100/50">
                        <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block mb-2.5">{t('admin.defaultContractLanguage')}</label>
                        <div className="flex flex-wrap gap-2">
                          {ALL_LANGUAGES.filter(l => newContractLanguages.includes(l.code)).map(lang => {
                            const isSelected = form.defaultContractLanguage === lang.code
                            return (
                              <button
                                key={lang.code}
                                type="button"
                                onClick={() => setForm(f => ({ ...f, defaultContractLanguage: lang.code }))}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border-2 transition-all duration-150 ${
                                  isSelected
                                    ? 'border-emerald-400 bg-white shadow-md shadow-emerald-100/50 scale-[1.03]'
                                    : 'border-gray-200 bg-white hover:border-emerald-200'
                                }`}
                              >
                                <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                                  isSelected ? 'border-emerald-500' : 'border-gray-300'
                                }`}>
                                  {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                                </div>
                                <span className="text-sm">{lang.flag}</span>
                                <span className={`text-xs font-bold ${isSelected ? 'text-emerald-700' : 'text-gray-500'}`}>{lang.name}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={formLoading}
                className="px-8 py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/30 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:translate-y-0"
              >
                {formLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {t('admin.deployingAdmin')}
                  </div>
                ) : t('admin.createAuthorize')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
