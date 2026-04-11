import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../lib/auth'
import { apiClient } from '../lib/api'
import { useLanguageStore } from '../lib/data'
import {
    Save,
    Upload,
    X,
    Building,
    Phone,
    User,
    MapPin,
    Image as ImageIcon,
    Edit2,
    CheckCircle2,
    Shield,
    Camera,
    Mail,
    ArrowLeft,
    LogOut,
    Clock,
    Tag,
} from 'lucide-react'

export default function SettingsPage() {
    const navigate = useNavigate()
    const { user, updateSettings, logout } = useAuthStore()
    const { t } = useLanguageStore()

    const [isEditing, setIsEditing] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        office_name: '',
        phone_1: '',
        phone_2: '',
        manager_name: '',
        address: ''
    })
    const [logoFile, setLogoFile] = useState(null)
    const [logoPreview, setLogoPreview] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [message, setMessage] = useState({ type: '', text: '' })

    useEffect(() => {
        // Super admins are also welcome to manage their office identity

        if (user) {
            setFormData({
                name: user.name || '',
                office_name: user.office_name || '',
                phone_1: user.phone_1 || '',
                phone_2: user.phone_2 || '',
                manager_name: user.manager_name || '',
                address: user.address || ''
            })
            setLogoPreview(user.office_logo || '')
        }
    }, [user, navigate])

    const handleInputChange = (e) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    const handleLogoChange = (e) => {
        const file = e.target.files[0]
        if (file) {
            setLogoFile(file)
            const reader = new FileReader()
            reader.onloadend = () => setLogoPreview(reader.result)
            reader.readAsDataURL(file)
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setIsLoading(true)
        setMessage({ type: '', text: '' })

        try {
            let office_logo = user.office_logo

            if (logoFile) {
                office_logo = await apiClient.uploadImage(logoFile)
            }

            const result = await updateSettings({
                ...formData,
                office_logo
            })

            if (result.success) {
                setMessage({ type: 'success', text: t('settings.updateSuccess') })
                setIsEditing(false)
            } else {
                setMessage({ type: 'error', text: result.error || t('settings.updateFailed') })
            }
        } catch (error) {
            setMessage({ type: 'error', text: t('errors.unexpected') })
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 animate-in fade-in duration-1000">
            {/* Premium Header Card */}
            <div className="relative mb-6 rounded-2xl overflow-hidden bg-primary-900 shadow-xl border border-white/10">
                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-[100px] -mr-32 -mt-32"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary-400/10 rounded-full blur-[80px] -ml-20 -mb-20"></div>
                <div className="absolute inset-0 bg-gradient-to-br from-primary-900 via-primary-800 to-black opacity-95"></div>
                
                <div className="relative z-10 px-6 py-6 flex flex-col items-center md:flex-row gap-6">
                    {/* Logo Section */}
                    <div className="relative group">
                        <div className="w-24 h-24 rounded-2xl bg-white p-1 shadow-xl overflow-hidden flex items-center justify-center transform group-hover:scale-105 transition-all duration-500 ring-4 ring-white/10">
                            {logoPreview ? (
                                <img src={logoPreview} alt="Logo" className="w-full h-full object-cover rounded-xl" />
                            ) : (
                                <Building size={36} className="text-primary-800" />
                            )}
                        </div>
                        {isEditing && (
                            <label className="absolute -bottom-3 -right-3 w-10 h-10 bg-accent hover:bg-yellow-500 text-primary-900 rounded-xl flex items-center justify-center cursor-pointer shadow-xl border-2 border-white transition-all active:scale-90">
                                <Camera size={18} />
                                <input type="file" className="hidden" onChange={handleLogoChange} accept="image/*" />
                            </label>
                        )}
                    </div>

                    <div className="text-center md:text-left flex-1 space-y-3">
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full border border-white/20">
                            <Shield size={12} className="text-accent" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-accent">{t('settings.authorizedManagement')}</span>
                        </div>
                        <h1 className="text-4xl font-black text-white tracking-tight">
                            {formData.office_name || t('settings.officeIdentity')}
                        </h1>
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-primary-200/80">
                            <span className="text-sm font-bold flex items-center gap-1.5 bg-white/5 px-3 py-1 rounded-lg">
                                <User size={14} className="text-accent/60" />
                                {formData.manager_name || t('settings.noManager')}
                            </span>
                            <span className="text-sm font-bold flex items-center gap-1.5 bg-white/5 px-3 py-1 rounded-lg">
                                <MapPin size={14} className="text-accent/60" />
                                {formData.address || t('settings.locationPending')}
                            </span>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        {!isEditing ? (
                            <button
                                onClick={() => setIsEditing(true)}
                                className="flex items-center gap-2.5 px-6 py-3.5 bg-accent text-primary-900 rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-yellow-500 transition-all shadow-xl shadow-accent/20 active:scale-95"
                            >
                                <Edit2 size={16} />
                                {t('settings.updateProfile')}
                            </button>
                        ) : (
                            <>
                                <button
                                    onClick={() => setIsEditing(false)}
                                    className="px-6 py-3.5 bg-white/5 text-white/70 rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-white/10 hover:text-white transition-all border border-white/10"
                                >
                                    {t('actions.cancel')}
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={isLoading}
                                    className="flex items-center gap-2.5 px-6 py-3.5 bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-emerald-600 transition-all shadow-xl shadow-emerald-500/20 disabled:opacity-50 active:scale-95"
                                >
                                    {isLoading ? <Clock className="animate-spin" size={16} /> : <Save size={16} />}
                                    {isLoading ? t('status.processing') : t('settings.commitChanges')}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {message.text && (
                <div className={`mb-8 p-5 rounded-[1.5rem] flex items-center justify-between gap-4 animate-in slide-in-from-top-2 border ${
                    message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'
                }`}>
                    <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${message.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'} text-white shadow-lg`}>
                            {message.type === 'success' ? <CheckCircle2 size={18} /> : <X size={18} />}
                        </div>
                        <span className="font-bold text-sm tracking-tight">{message.text}</span>
                    </div>
                    <button onClick={() => setMessage({type:'', text:''})} className="hover:opacity-50 transition-opacity">
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Main Identity Form */}
                <div className="lg:col-span-8 space-y-6">
                    <div className="bg-white rounded-[2rem] p-8 shadow-xl shadow-black/5 border border-gray-100 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary-50 rounded-full blur-3xl -mr-16 -mt-16 opacity-50"></div>
                        
                        <div className="relative flex items-center gap-4 mb-8">
                            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center text-primary-600">
                                <Building size={20} />
                            </div>
                            <h2 className="text-xl font-black text-gray-900 tracking-tight">{t('settings.generalInfo')}</h2>
                        </div>

                        {isEditing ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FormInput label={t('settings.fullName') || t('placeholders.fullName') || 'Full Name'} name="name" value={formData.name} onChange={handleInputChange} icon={<User size={18} />} />
                                <FormInput label={t('settings.officeName')} name="office_name" value={formData.office_name} onChange={handleInputChange} icon={<Building size={18} />} />
                                <FormInput label={t('settings.managerName')} name="manager_name" value={formData.manager_name} onChange={handleInputChange} icon={<User size={18} />} />
                                <FormInput label={t('settings.primaryPhone')} name="phone_1" value={formData.phone_1} onChange={handleInputChange} icon={<Phone size={18} />} />
                                <FormInput label={t('settings.secondaryPhone')} name="phone_2" value={formData.phone_2} onChange={handleInputChange} icon={<Phone size={18} />} />
                                <div className="md:col-span-2">
                                    <FormInput label={t('settings.locationAddress')} name="address" value={formData.address} onChange={handleInputChange} icon={<MapPin size={18} />} />
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <InfoCard label={t('settings.fullName') || 'Full Name'} value={formData.name} icon={<User size={18} />} t={t} />
                                <InfoCard label={t('settings.generalManager')} value={formData.manager_name} icon={<User size={18} />} t={t} />
                                <InfoCard label={t('settings.phone1')} value={formData.phone_1} icon={<Phone size={18} />} t={t} />
                                <InfoCard label={t('settings.phone2')} value={formData.phone_2} icon={<Phone size={18} />} t={t} />
                                <InfoCard label={t('settings.officeAddress')} value={formData.address} icon={<MapPin size={18} />} t={t} />
                            </div>
                        )}
                    </div>
                </div>

                {/* Sidebar Cards */}
                <div className="lg:col-span-4 space-y-6">
                    {/* Role & Permissions Card */}
                    <div className="bg-gradient-to-br from-primary-800 to-primary-900 rounded-[2rem] p-6 text-white shadow-xl">
                        <h3 className="text-sm font-black uppercase tracking-[0.2em] text-accent/80 mb-6 flex items-center justify-between">
                            {t('settings.accountStatus')}
                            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                        </h3>
                        
                        <div className="space-y-4">
                            <StatusRow icon={<Mail size={16} />} label={t('settings.systemEmail')} value={user?.email || 'N/A'} />
                            <StatusRow icon={<Shield size={16} />} label={t('settings.accessRole')} value={user?.role === 'super_admin' ? t('settings.superAdmin') : t('settings.officeAdmin')} />
                            {user?.admin_number && (
                                <StatusRow icon={<Tag size={16} />} label={t('admin.adminId') || 'Admin ID'} value={user.admin_number} />
                            )}
                            <StatusRow icon={<CheckCircle2 size={16} />} label={t('settings.verification')} value={t('settings.verifiedProvider')} />
                        </div>

                        <div className="mt-8 pt-6 border-t border-white/10 space-y-3">
                            <p className="text-[10px] text-primary-200/50 uppercase tracking-widest font-black">{t('settings.securityDetails')}</p>
                            <p className="text-xs text-primary-100/70 font-medium italic">{t('settings.brandingNote')}</p>
                        </div>
                    </div>

                    {/* Listing Types — super_admin only */}
                    {user?.role === 'super_admin' && (
                        <button
                            onClick={() => navigate('/settings/listing-types')}
                            className="w-full p-4 bg-emerald-50 hover:bg-emerald-100 rounded-2xl flex items-center justify-between group transition-all"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:-rotate-6 transition-all">
                                    <Tag size={20} />
                                </div>
                                <div className="text-left">
                                    <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest leading-none">{t('user.admin')}</p>
                                    <p className="text-sm font-black text-emerald-700 tracking-tight">{t('settings.listingTypes')}</p>
                                </div>
                            </div>
                            <div className="p-2 border border-emerald-200 rounded-xl text-emerald-400 group-hover:translate-x-1 transition-all">
                                <ArrowLeft size={16} className="rotate-180" />
                            </div>
                        </button>
                    )}

                    {/* Quick Logout */}
                    <button
                        onClick={logout}
                        className="w-full p-4 bg-red-50 hover:bg-red-100 rounded-2xl flex items-center justify-between group transition-all"
                    >
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:-rotate-6 transition-all">
                                <LogOut size={20} />
                            </div>
                            <div className="text-left">
                                <p className="text-[10px] font-black text-red-400 uppercase tracking-widest leading-none">{t('settings.safeExit')}</p>
                                <p className="text-sm font-black text-red-600 tracking-tight">{t('auth.signOut')}</p>
                            </div>
                        </div>
                        <div className="p-2 border border-red-200 rounded-xl text-red-400 group-hover:translate-x-1 transition-all">
                            <ArrowLeft size={16} className="rotate-180" />
                        </div>
                    </button>
                </div>
            </div>
        </div>
    )
}

/* Helper Components for consistent styling */
function FormInput({ label, name, value, onChange, icon, placeholder }) {
    return (
        <div className="space-y-1.5">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.1em] ml-1">{label}</label>
            <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors">
                    {icon}
                </div>
                <input
                    name={name}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    className="w-full pl-11 pr-5 py-3.5 bg-gray-50 border border-transparent focus:border-primary-500 focus:bg-white rounded-xl outline-none transition-all font-bold text-gray-700 text-sm shadow-sm"
                />
            </div>
        </div>
    )
}

function InfoCard({ label, value, icon, t }) {
    return (
        <div className="p-4 bg-gray-50 rounded-[1.25rem] border border-gray-100/50 hover:bg-white hover:shadow-lg hover:shadow-black/5 transition-all group">
            <div className="flex items-center gap-3 mb-2 text-primary-500/50">
                {icon}
                <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">{label}</span>
            </div>
            <p className="text-base font-black text-gray-900 truncate tracking-tight">{value || t('settings.notSet')}</p>
        </div>
    )
}

function StatusRow({ icon, label, value }) {
    return (
        <div className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-accent/60 group-hover:bg-white/10 group-hover:text-accent transition-all">
                {icon}
            </div>
            <div>
                <p className="text-[9px] text-primary-300/50 uppercase tracking-widest font-black leading-none">{label}</p>
                <p className="text-sm font-bold text-primary-50 leading-tight mt-0.5">{value}</p>
            </div>
        </div>
    )
}
