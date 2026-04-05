// Helper to generate user number like ژ. 2026-001
function getUserNumber(index) {
  const year = 2026;
  const num = String(index + 1).padStart(3, '0');
  return `ژ. ${year}-${num}`;
}

const ALL_LANGUAGES = [
  { code: 'badini', name: 'Badini', flag: '🇮🇶' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
]

import { useEffect, useState } from 'react'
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
import Pagination from '../components/Pagination'

export default function SuperAdminAdminsPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const { fetchAdmins, admins: storeAdmins, getAdmins, addAdmin, updateAdmin, suspendAdmin, activateAdmin, upgradeAdmin } = useAdminStore()
  const { fetchProperties, properties: storeProperties, getProperties, getArchivedProperties } = usePropertyStore()
  const [admins, setAdmins] = useState([])
  const [adminStats, setAdminStats] = useState({})
  const [loading, setLoading] = useState(true)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 9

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

    // Sort: super_admin first, then regular admins
    const sortedAdmins = allAdmins.sort((a, b) => {
      if (a.role === 'super_admin' && b.role !== 'super_admin') return -1
      if (a.role !== 'super_admin' && b.role === 'super_admin') return 1
      return 0
    })
    setAdmins(sortedAdmins)

    const globalProperties = storeProperties || []

    // Calculate stats for each admin strictly by ownership
    const stats = {}
    sortedAdmins.forEach(admin => {
      if (admin.role === 'super_admin') {
        // System-wide totals for super admin card
        const allActiveRoots = globalProperties.filter(p =>
          !p.parent_listing_id && !p.parentListing &&
          p.listingStatus !== 'archived' && p.listingStatus !== 'rented'
        )
        const allArchived = globalProperties.filter(p =>
          p.listingStatus === 'archived' || p.listingStatus === 'rented'
        )
        stats[admin.id] = {
          listingsCount: allActiveRoots.length,
          archivedCount: allArchived.length
        }
      } else {
        // Per-admin: count top-level only (consistent with listings page)
        const adminProperties = globalProperties.filter(p => String(p.addedBy) === String(admin.id))
        const activeRoots = adminProperties.filter(p =>
          !p.parent_listing_id && !p.parentListing &&
          p.listingStatus !== 'archived' && p.listingStatus !== 'rented'
        )
        const archived = adminProperties.filter(p =>
          p.listingStatus === 'archived' || p.listingStatus === 'rented'
        )
        stats[admin.id] = {
          listingsCount: activeRoots.length,
          archivedCount: archived.length
        }
      }
    })

    console.log('[SuperAdminAdminsPage] Stats calculated, setting loading false')
    setAdminStats(stats)
    setLoading(false)
  }, [user, storeAdmins, storeProperties, getAdmins, getProperties, getArchivedProperties, navigate])

  const paginatedAdmins = admins.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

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
              const userNumber = getUserNumber(idx + (currentPage - 1) * itemsPerPage);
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
                          disabled
                          className="w-full flex items-center justify-center px-6 py-4 bg-white/10 text-white/40 rounded-2xl font-black text-xs uppercase tracking-[0.2em] cursor-not-allowed border border-white/5"
                        >
                          {t('admin.systemProtected')}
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
                          <p className="font-bold text-gray-700">{admin.plan_started_at ? new Date(admin.plan_started_at).toLocaleDateString() : '—'}</p>
                        </div>
                        <div className="w-px h-8 bg-gray-200"></div>
                        <div className="text-right space-y-0.5">
                          <p className="text-[9px] text-gray-400 font-black uppercase">{t('admin.expires')}</p>
                          <p className={`font-black ${isExpired ? 'text-red-600' : isWarning ? 'text-yellow-600' : 'text-gray-900'}`}>
                            {admin.plan_expires_at ? new Date(admin.plan_expires_at).toLocaleDateString() : '—'}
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

                    {/* Language Settings — Dual */}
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
                    <div className="mt-auto">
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

          {/* Pagination */}
          <div className="sticky bottom-0 bg-white/90 backdrop-blur-sm border-t border-gray-100 mt-6 -mx-4 px-4 sm:-mx-6 sm:px-6">
            <Pagination
              currentPage={currentPage}
              totalItems={admins.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          </div>
        </>
      )}
    </div>
  )
}
