import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { useAdminStore, usePropertyStore, useLanguageStore } from '../lib/data'
import { apiClient } from '../lib/api'
import DashboardView from '../components/DashboardView'
import {
  ArrowLeft,
  Edit3,
  X,
  Save,
  Mail,
  Building,
  Phone,
  User,
  MapPin,
  Globe,
  FileText,
  Calendar,
  Shield,
  Check,
  Eye,
  EyeOff,
  Key,
  Lock,
  Hash,
  Upload,
  Trash2,
  Image as ImageIcon,
  Clock,
  Activity,
  ChevronRight
} from 'lucide-react'

const ALL_LANGUAGES = [
  { code: 'badini', name: 'Badini', flag: '🇮🇶' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
]

export default function SingleAdminDashboardPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { t } = useLanguageStore()
  const params = useParams()
  const { adminId } = params
  const { getAdminById, updateAdmin, fetchAdmins } = useAdminStore()
  const { properties } = usePropertyStore()

  const [admin, setAdmin] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [tab, setTab] = useState('profile')

  // Edit form state
  const [editForm, setEditForm] = useState({})
  const [editLanguages, setEditLanguages] = useState([])
  const [editContractLanguages, setEditContractLanguages] = useState([])
  const [newPassword, setNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [logoPreview, setLogoPreview] = useState('')
  const [isUploadingLogo, setIsUploadingLogo] = useState(false)

  useEffect(() => {
    const found = getAdminById(Number(adminId))
    if (found) {
      setAdmin(found)
      initEditForm(found)
    }
  }, [adminId, getAdminById])

  const initEditForm = (adm) => {
    setEditForm({
      name: adm.name || '',
      email: adm.email || '',
      office_name: adm.office_name || '',
      phone_1: adm.phone_1 || '',
      phone_2: adm.phone_2 || '',
      manager_name: adm.manager_name || '',
      address: adm.address || '',
      default_language: adm.default_language || 'badini',
      default_contract_language: adm.default_contract_language || 'badini',
      office_logo: adm.office_logo || '',
    })
    setLogoPreview(adm.office_logo || '')
    setNewPassword('')
    setShowPassword(false)
    const allCodes = ALL_LANGUAGES.map(l => l.code)
    setEditLanguages(adm.languages && adm.languages.length > 0 ? [...adm.languages] : [...allCodes])
    const cLangs = adm.contract_languages
      ? (typeof adm.contract_languages === 'string' ? JSON.parse(adm.contract_languages) : adm.contract_languages)
      : null
    setEditContractLanguages(cLangs && cLangs.length > 0 ? [...cLangs] : [...allCodes])
  }

  const handleSave = async () => {
    setSaving(true)
    setSaveSuccess(false)
    try {
      const defaultLang = editLanguages.includes(editForm.default_language)
        ? editForm.default_language
        : editLanguages[0] || 'badini'
      const defaultContractLang = editContractLanguages.includes(editForm.default_contract_language)
        ? editForm.default_contract_language
        : editContractLanguages[0] || 'badini'

      const payload = {
        name: editForm.name,
        email: editForm.email,
        office_name: editForm.office_name,
        phone_1: editForm.phone_1,
        phone_2: editForm.phone_2,
        manager_name: editForm.manager_name,
        address: editForm.address,
        office_logo: editForm.office_logo,
        languages: editLanguages,
        contract_languages: editContractLanguages,
        default_language: defaultLang,
        default_contract_language: defaultContractLang,
      }

      if (newPassword.trim()) {
        payload.password = newPassword
      }

      await updateAdmin(Number(adminId), payload)
      await fetchAdmins()
      const updated = getAdminById(Number(adminId))
      if (updated) {
        setAdmin(updated)
        initEditForm(updated)
      }
      setIsEditing(false)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (e) {
      alert(t('errors.failedSave') + ': ' + (e.message || t('errors.unknownError')))
    } finally {
      setSaving(false)
    }
  }



  if (!admin) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50/50">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center animate-pulse">
            <User size={28} className="text-primary" />
          </div>
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary/20 border-t-primary mx-auto" />
        </div>
      </div>
    )
  }

  const adminProperties = properties.filter(p => String(p.addedBy) === String(admin.id))
  
  // Count REAL listings only: buildings excluded, apartments inside buildings included
  let activeCount = 0
  let archivedCount = 0
  let totalCount = 0

  const adminNonProject = adminProperties.filter(p => !p.project_id)
  adminNonProject.forEach(p => {
    if (p.type === 'Building') {
      // Building is a container — count its apartments, not the building itself
      const apartments = p.apartmentListings || []
      apartments.forEach(apt => {
        totalCount++
        const s = apt.listingStatus || apt.listing_status
        if (s === 'archived' || s === 'rented') {
          archivedCount++
        } else {
          activeCount++
        }
      })
    } else if (!p.parent_listing_id && !p.parentListing) {
      // Standalone listing
      totalCount++
      if (p.listingStatus === 'archived' || p.listingStatus === 'rented') {
        archivedCount++
      } else {
        activeCount++
      }
    }
    // Children with parent_listing_id are counted via building's apartmentListings
  })

  const isSuspended = !!admin.is_suspended || admin.status === 'suspended'
  const isExpired = !!admin.is_expired
  const isActive = admin.status === 'active' && !isSuspended && !isExpired
  const daysLeft = admin.days_remaining != null ? Number(admin.days_remaining) : null

  // Input class helper
  const inputCls = 'w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-800 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all placeholder:text-gray-400'
  const readCls = 'w-full px-4 py-3 bg-gray-50/80 rounded-xl text-sm font-medium text-gray-700 border border-transparent'
  const labelCls = 'text-[11px] font-black text-gray-400 uppercase tracking-widest block mb-1.5'

  return (
    <div className="min-h-screen bg-gray-50/50 overflow-y-auto px-4 sm:px-6 py-6 pb-20 space-y-5">

      {/* ===== HEADER ===== */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-6 py-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/super-admin/admins')}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition-colors backdrop-blur-sm"
              >
                <ArrowLeft size={18} className="text-white" />
              </button>
              <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-white/20 bg-white flex items-center justify-center flex-shrink-0">
                {admin.office_logo ? (
                  <img src={admin.office_logo} alt="Logo" className="w-full h-full object-contain p-0.5" />
                ) : (
                  <Building size={20} className="text-gray-300" />
                )}
              </div>
              <div>
                <h1 className="text-xl font-black text-white tracking-tight">{admin.name}</h1>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-xs text-gray-400 font-medium">{admin.email}</span>
                  <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest ${
                    isActive ? 'bg-emerald-500/20 text-emerald-400' :
                    isSuspended ? 'bg-orange-500/20 text-orange-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {isSuspended ? t('admin.suspended') : isExpired ? t('admin.expired') : admin.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              {/* Edit / Save / Cancel — only on profile tab */}
              {tab === 'profile' && (
                <div className="flex items-center gap-2">
                  {isEditing ? (
                    <>
                      <button
                        onClick={() => { setIsEditing(false); initEditForm(admin) }}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 text-[11px] font-black uppercase tracking-wider transition-all backdrop-blur-sm border border-white/10"
                      >
                        <X size={15} />
                        {t('actions.cancel')}
                      </button>
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-[11px] font-black uppercase tracking-wider transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-50"
                      >
                        {saving ? (
                          <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <Save size={15} />
                        )}
                        {t('actions.save')}
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-black uppercase tracking-wider transition-all backdrop-blur-sm border border-white/10"
                    >
                      <Edit3 size={15} />
                      {t('actions.edit')}
                    </button>
                  )}
                </div>
              )}

              {/* Tab Switcher */}
              <div className="flex items-center gap-1 bg-white/10 rounded-xl p-1 backdrop-blur-sm">
                <button
                  onClick={() => setTab('profile')}
                  className={`px-5 py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all ${
                    tab === 'profile' ? 'bg-white text-gray-900 shadow-lg' : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {t('admin.profileSettings')}
                </button>
                <button
                  onClick={() => setTab('dashboard')}
                  className={`px-5 py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all ${
                    tab === 'dashboard' ? 'bg-white text-gray-900 shadow-lg' : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {t('navigation.dashboard')}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats Bar */}
        {tab === 'profile' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-gray-100">
            <div className="px-6 py-4 text-center">
              <p className="text-2xl font-black text-gray-900">{activeCount}</p>
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">{t('admin.activeListings')}</p>
            </div>
            <div className="px-6 py-4 text-center">
              <p className="text-2xl font-black text-gray-900">{archivedCount}</p>
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">{t('admin.archived')}</p>
            </div>
            <div className="px-6 py-4 text-center">
              <p className="text-2xl font-black text-gray-900">{totalCount}</p>
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">{t('admin.total')}</p>
            </div>
            <div className="px-6 py-4 text-center">
              <p className={`text-2xl font-black ${daysLeft !== null && daysLeft <= 30 ? 'text-orange-500' : 'text-gray-900'}`}>
                {daysLeft != null ? daysLeft : '—'}
              </p>
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">{t('admin.daysLeft')}</p>
            </div>
          </div>
        )}
      </div>

      {/* Save Success Toast */}
      {saveSuccess && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 bg-emerald-500 text-white rounded-xl shadow-2xl shadow-emerald-500/30 animate-in slide-in-from-top-4 fade-in duration-300">
          <Check size={18} />
          <span className="text-sm font-bold">{t('success.changesSaved')}</span>
        </div>
      )}

      {/* ===== TAB CONTENT ===== */}
      {tab === 'dashboard' ? (
        <DashboardView user={user} targetAdminId={adminId} isMonitoring={true} />
      ) : (
        <div className="space-y-5">

          {/* Admin Profile Header */}
          <div className="flex items-center gap-3 bg-white rounded-2xl shadow-sm border border-gray-100 px-6 py-4">
            <div className="w-2 h-2 rounded-full bg-gray-300" />
            <h2 className="text-sm font-black text-gray-900 uppercase tracking-wider">
              {t('admin.adminProfile')}
            </h2>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">

            {/* ===== LEFT: IDENTITY & CREDENTIALS ===== */}
            <div className="xl:col-span-5 space-y-5">

              {/* Office Logo & Identity Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                  <Building size={16} className="text-primary" />
                  <h3 className="text-xs font-black text-gray-900 uppercase tracking-widest">{t('settings.officeIdentity')}</h3>
                </div>
                <div className="p-6">
                  {/* Logo */}
                  <div className="flex items-center gap-5 mb-6">
                    <div className="relative group">
                      <div className="w-20 h-20 rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {(isEditing ? logoPreview : admin.office_logo) ? (
                          <img src={isEditing ? logoPreview : admin.office_logo} alt="Logo" className="w-full h-full object-contain p-1" />
                        ) : (
                          <ImageIcon size={28} className="text-gray-300" />
                        )}
                      </div>
                      {isEditing && logoPreview && (
                        <button
                          type="button"
                          onClick={() => { setLogoPreview(''); setEditForm({ ...editForm, office_logo: '' }) }}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-gray-900">{admin.office_name || t('admin.noOfficeName')}</p>
                      <p className="text-xs text-gray-400 font-medium mt-0.5">
                        {admin.account_plan === 'trial' ? t('admin.trialAccount') : t('admin.yearlyPlan')}
                      </p>
                      {isEditing && (
                        <label className="inline-flex items-center gap-2 mt-3 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors">
                          <Upload size={13} />
                          {isUploadingLogo ? t('admin.uploading') : t('admin.changeLogo')}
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
                                setEditForm(prev => ({ ...prev, office_logo: url }))
                              } catch (err) {
                                alert(t('errors.uploadFailed') + ': ' + err.message)
                              } finally {
                                setIsUploadingLogo(false)
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className={labelCls}>{t('admin.officeName')}</label>
                      {isEditing ? (
                        <input type="text" value={editForm.office_name} onChange={(e) => setEditForm({ ...editForm, office_name: e.target.value })} className={inputCls} placeholder={t('placeholders.officeName')} />
                      ) : (
                        <p className={readCls}>{admin.office_name || '—'}</p>
                      )}
                    </div>
                    <div>
                      <label className={labelCls}>{t('admin.managerRepresentative')}</label>
                      {isEditing ? (
                        <input type="text" value={editForm.manager_name} onChange={(e) => setEditForm({ ...editForm, manager_name: e.target.value })} className={inputCls} placeholder={t('placeholders.managerName')} />
                      ) : (
                        <p className={readCls}>{admin.manager_name || '—'}</p>
                      )}
                    </div>
                    <div>
                      <label className={labelCls}>{t('admin.address')}</label>
                      {isEditing ? (
                        <input type="text" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} className={inputCls} placeholder={t('placeholders.address')} />
                      ) : (
                        <p className={readCls}>{admin.address || '—'}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Credentials Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                  <Lock size={16} className="text-red-500" />
                  <h3 className="text-xs font-black text-gray-900 uppercase tracking-widest">{t('admin.loginCredentials')}</h3>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className={labelCls}>{t('admin.emailAddress')}</label>
                    {isEditing ? (
                      <div className="relative">
                        <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className={`${inputCls} pl-10`} />
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <Mail size={15} className="text-gray-400 flex-shrink-0" />
                        <p className="text-sm font-medium text-gray-700">{admin.email}</p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className={labelCls}>
                      {isEditing ? t('admin.newPasswordLabel') : t('admin.password')}
                    </label>
                    {isEditing ? (
                      <div className="relative">
                        <Key size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className={`${inputCls} pl-10 pr-12`}
                          placeholder={t('placeholders.newPassword')}
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <Lock size={15} className="text-gray-400 flex-shrink-0" />
                        <p className="text-sm font-medium text-gray-400 tracking-widest">••••••••</p>
                      </div>
                    )}
                  </div>

                  {isEditing && newPassword && newPassword.length < 8 && (
                    <p className="text-xs text-red-500 font-medium">{t('errors.passwordMinLength')}</p>
                  )}
                </div>
              </div>

              {/* Account Info (read-only) */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                  <Activity size={16} className="text-blue-500" />
                  <h3 className="text-xs font-black text-gray-900 uppercase tracking-widest">{t('admin.accountInfo')}</h3>
                </div>
                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between py-2">
                    <span className="text-xs font-bold text-gray-400 uppercase">{t('admin.adminId')}</span>
                    <span className="text-sm font-black text-gray-900 bg-gray-50 px-3 py-1 rounded-lg">#{admin.id}</span>
                  </div>
                  <div className="border-t border-gray-50" />
                  <div className="flex items-center justify-between py-2">
                    <span className="text-xs font-bold text-gray-400 uppercase">{t('admin.role')}</span>
                    <span className={`text-xs font-black uppercase px-3 py-1 rounded-lg ${
                      admin.role === 'super_admin' ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-700'
                    }`}>{admin.role}</span>
                  </div>
                  <div className="border-t border-gray-50" />
                  <div className="flex items-center justify-between py-2">
                    <span className="text-xs font-bold text-gray-400 uppercase">{t('admin.plan')}</span>
                    <span className={`text-xs font-black uppercase px-3 py-1 rounded-lg ${
                      admin.account_plan === 'trial' ? 'bg-purple-50 text-purple-600' : 'bg-teal-50 text-teal-600'
                    }`}>{admin.account_plan === 'trial' ? t('admin.tenDayTrial') : t('admin.yearly')}</span>
                  </div>
                  <div className="border-t border-gray-50" />
                  <div className="flex items-center justify-between py-2">
                    <span className="text-xs font-bold text-gray-400 uppercase">{t('admin.started')}</span>
                    <span className="text-sm font-medium text-gray-700">{admin.plan_started_at ? new Date(admin.plan_started_at).toLocaleDateString() : '—'}</span>
                  </div>
                  <div className="border-t border-gray-50" />
                  <div className="flex items-center justify-between py-2">
                    <span className="text-xs font-bold text-gray-400 uppercase">{t('admin.expires')}</span>
                    <span className={`text-sm font-bold ${isExpired ? 'text-red-600' : daysLeft && daysLeft <= 30 ? 'text-orange-600' : 'text-gray-700'}`}>
                      {admin.plan_expires_at ? new Date(admin.plan_expires_at).toLocaleDateString() : '—'}
                    </span>
                  </div>
                  {daysLeft !== null && !isExpired && (
                    <>
                      <div className="border-t border-gray-50" />
                      <div className="pt-2">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold text-gray-400 uppercase">{t('admin.timeRemaining')}</span>
                          <span className={`text-xs font-black ${daysLeft <= 7 ? 'text-red-600' : daysLeft <= 30 ? 'text-orange-600' : 'text-primary'}`}>
                            {daysLeft} {t('admin.days')}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-1000 ${daysLeft <= 7 ? 'bg-red-500' : daysLeft <= 30 ? 'bg-orange-400' : 'bg-primary'}`}
                            style={{ width: `${Math.min(100, (daysLeft / 365) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* ===== RIGHT: PERSONAL INFO & LANGUAGES ===== */}
            <div className="xl:col-span-7 space-y-5">

              {/* Personal Information */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                  <User size={16} className="text-indigo-500" />
                  <h3 className="text-xs font-black text-gray-900 uppercase tracking-widest">{t('admin.personalInformation')}</h3>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className={labelCls}>{t('admin.fullName')}</label>
                      {isEditing ? (
                        <input type="text" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className={inputCls} placeholder={t('placeholders.adminFullName')} />
                      ) : (
                        <p className={readCls}>{admin.name || '—'}</p>
                      )}
                    </div>
                    <div>
                      <label className={labelCls}>{t('admin.phone1')}</label>
                      {isEditing ? (
                        <div className="relative">
                          <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input type="text" value={editForm.phone_1} onChange={(e) => setEditForm({ ...editForm, phone_1: e.target.value })} className={`${inputCls} pl-10`} placeholder="0750 000 0000" />
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <Phone size={15} className="text-gray-400 flex-shrink-0" />
                          <p className="text-sm font-medium text-gray-700">{admin.phone_1 || '—'}</p>
                        </div>
                      )}
                    </div>
                    <div>
                      <label className={labelCls}>{t('admin.phone2')}</label>
                      {isEditing ? (
                        <div className="relative">
                          <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input type="text" value={editForm.phone_2} onChange={(e) => setEditForm({ ...editForm, phone_2: e.target.value })} className={`${inputCls} pl-10`} placeholder="0751 000 0000" />
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <Phone size={15} className="text-gray-400 flex-shrink-0" />
                          <p className="text-sm font-medium text-gray-700">{admin.phone_2 || '—'}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* ===== LANGUAGE SETTINGS ===== */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                  <Globe size={16} className="text-violet-500" />
                  <h3 className="text-xs font-black text-gray-900 uppercase tracking-widest">{t('admin.languageSettings')}</h3>
                </div>

                <div className="p-6 space-y-6">
                  {/* ---- System Languages Panel ---- */}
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
                        <span className="text-[10px] font-bold text-purple-400 uppercase">
                          {(isEditing ? editLanguages : (admin.languages || [])).length} {t('status.active').toLowerCase()}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-1.5">
                      {ALL_LANGUAGES.map(lang => {
                        const enabled = isEditing ? editLanguages.includes(lang.code) : (admin.languages || []).includes(lang.code)
                        const isDefault = (isEditing ? editForm.default_language : admin.default_language) === lang.code
                        return (
                          <div
                            key={lang.code}
                            className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 ${
                              isEditing ? 'cursor-pointer' : ''
                            } ${enabled
                              ? isDefault
                                ? 'bg-purple-50 border-2 border-purple-200 shadow-sm'
                                : 'bg-white border-2 border-gray-100 hover:border-purple-100'
                              : 'bg-gray-50/40 border-2 border-transparent'
                            }`}
                            onClick={isEditing ? () => {
                              setEditLanguages(prev => {
                                if (prev.includes(lang.code)) {
                                  if (prev.length <= 1) return prev
                                  const next = prev.filter(c => c !== lang.code)
                                  if (editForm.default_language === lang.code) {
                                    setEditForm(f => ({ ...f, default_language: next[0] }))
                                  }
                                  return next
                                }
                                return [...prev, lang.code]
                              })
                            } : undefined}
                          >
                            <div className="flex items-center gap-3">
                              {isEditing && (
                                <div className={`w-[18px] h-[18px] rounded flex items-center justify-center transition-all ${
                                  enabled ? 'bg-purple-500 border-purple-500' : 'border-2 border-gray-300 bg-white'
                                }`}>
                                  {enabled && (
                                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                  )}
                                </div>
                              )}
                              <span className="text-base">{lang.flag}</span>
                              <span className={`text-sm font-bold ${enabled ? 'text-gray-800' : 'text-gray-400'}`}>{lang.name}</span>
                              {enabled && isDefault && (
                                <span className="text-[8px] font-black text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded uppercase tracking-wider">{t('admin.default')}</span>
                              )}
                            </div>
                            {isEditing ? (
                              <div className="relative flex-shrink-0 w-10 h-[22px]">
                                <div className={`w-10 h-[22px] rounded-full transition-colors ${enabled ? 'bg-purple-500' : 'bg-gray-300'}`} />
                                <div className={`absolute top-[3px] w-4 h-4 bg-white rounded-full shadow transition-all ${enabled ? 'left-[21px]' : 'left-[3px]'}`} />
                              </div>
                            ) : (
                              enabled ? <Check size={15} className="text-purple-500" /> : <span className="text-[10px] text-gray-300">{t('admin.off')}</span>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {/* Default System Language */}
                    <div className="px-4 pb-4">
                      <div className="bg-purple-50/60 rounded-xl p-4 border border-purple-100/50">
                        <label className="text-[10px] font-black text-purple-600 uppercase tracking-widest block mb-2.5">
                          {t('admin.defaultSystemLanguage')}
                        </label>
                        {isEditing ? (
                          <div className="flex flex-wrap gap-2">
                            {ALL_LANGUAGES.filter(l => editLanguages.includes(l.code)).map(lang => {
                              const isSelected = editForm.default_language === lang.code
                              return (
                                <button
                                  key={lang.code}
                                  type="button"
                                  onClick={() => setEditForm(f => ({ ...f, default_language: lang.code }))}
                                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border-2 transition-all duration-150 ${
                                    isSelected
                                      ? 'border-purple-400 bg-white shadow-md shadow-purple-100/50 scale-[1.03]'
                                      : 'border-gray-200 bg-white hover:border-purple-200 hover:shadow-sm'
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
                        ) : (
                          <div className="inline-flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-purple-100">
                            <span className="text-base">{ALL_LANGUAGES.find(l => l.code === (admin.default_language || 'badini'))?.flag}</span>
                            <span className="text-sm font-bold text-purple-700">{ALL_LANGUAGES.find(l => l.code === (admin.default_language || 'badini'))?.name}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ---- Contract Languages Panel ---- */}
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
                        <span className="text-[10px] font-bold text-emerald-400 uppercase">
                          {(isEditing ? editContractLanguages : (() => { try { const c = admin.contract_languages; return (typeof c === 'string' ? JSON.parse(c) : c) || [] } catch { return [] } })()).length} {t('status.active').toLowerCase()}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-1.5">
                      {ALL_LANGUAGES.map(lang => {
                        const contractLangsArr = isEditing
                          ? editContractLanguages
                          : (() => { try { const c = admin.contract_languages; return (typeof c === 'string' ? JSON.parse(c) : c) || [] } catch { return [] } })()
                        const enabled = contractLangsArr.includes(lang.code)
                        const isDefault = (isEditing ? editForm.default_contract_language : admin.default_contract_language) === lang.code
                        return (
                          <div
                            key={lang.code}
                            className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 ${
                              isEditing ? 'cursor-pointer' : ''
                            } ${enabled
                              ? isDefault
                                ? 'bg-emerald-50 border-2 border-emerald-200 shadow-sm'
                                : 'bg-white border-2 border-gray-100 hover:border-emerald-100'
                              : 'bg-gray-50/40 border-2 border-transparent'
                            }`}
                            onClick={isEditing ? () => {
                              setEditContractLanguages(prev => {
                                if (prev.includes(lang.code)) {
                                  if (prev.length <= 1) return prev
                                  const next = prev.filter(c => c !== lang.code)
                                  if (editForm.default_contract_language === lang.code) {
                                    setEditForm(f => ({ ...f, default_contract_language: next[0] }))
                                  }
                                  return next
                                }
                                return [...prev, lang.code]
                              })
                            } : undefined}
                          >
                            <div className="flex items-center gap-3">
                              {isEditing && (
                                <div className={`w-[18px] h-[18px] rounded flex items-center justify-center transition-all ${
                                  enabled ? 'bg-emerald-500 border-emerald-500' : 'border-2 border-gray-300 bg-white'
                                }`}>
                                  {enabled && (
                                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                  )}
                                </div>
                              )}
                              <span className="text-base">{lang.flag}</span>
                              <span className={`text-sm font-bold ${enabled ? 'text-gray-800' : 'text-gray-400'}`}>{lang.name}</span>
                              {enabled && isDefault && (
                                <span className="text-[8px] font-black text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded uppercase tracking-wider">{t('admin.default')}</span>
                              )}
                            </div>
                            {isEditing ? (
                              <div className="relative flex-shrink-0 w-10 h-[22px]">
                                <div className={`w-10 h-[22px] rounded-full transition-colors ${enabled ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                                <div className={`absolute top-[3px] w-4 h-4 bg-white rounded-full shadow transition-all ${enabled ? 'left-[21px]' : 'left-[3px]'}`} />
                              </div>
                            ) : (
                              enabled ? <Check size={15} className="text-emerald-500" /> : <span className="text-[10px] text-gray-300">{t('admin.off')}</span>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {/* Default Contract Language */}
                    <div className="px-4 pb-4">
                      <div className="bg-emerald-50/60 rounded-xl p-4 border border-emerald-100/50">
                        <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block mb-2.5">
                          {t('admin.defaultContractLanguage')}
                        </label>
                        {isEditing ? (
                          <div className="flex flex-wrap gap-2">
                            {ALL_LANGUAGES.filter(l => editContractLanguages.includes(l.code)).map(lang => {
                              const isSelected = editForm.default_contract_language === lang.code
                              return (
                                <button
                                  key={lang.code}
                                  type="button"
                                  onClick={() => setEditForm(f => ({ ...f, default_contract_language: lang.code }))}
                                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border-2 transition-all duration-150 ${
                                    isSelected
                                      ? 'border-emerald-400 bg-white shadow-md shadow-emerald-100/50 scale-[1.03]'
                                      : 'border-gray-200 bg-white hover:border-emerald-200 hover:shadow-sm'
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
                        ) : (
                          <div className="inline-flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-emerald-100">
                            <span className="text-base">{ALL_LANGUAGES.find(l => l.code === (admin.default_contract_language || 'badini'))?.flag}</span>
                            <span className="text-sm font-bold text-emerald-700">{ALL_LANGUAGES.find(l => l.code === (admin.default_contract_language || 'badini'))?.name}</span>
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
      )}
    </div>
  )
}
