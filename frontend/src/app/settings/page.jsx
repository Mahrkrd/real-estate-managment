'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '../../lib/auth'
import { apiClient } from '../../lib/api'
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
    LogOut
} from 'lucide-react'

export default function SettingsPage() {
    const router = useRouter()
    const { user, updateSettings, logout } = useAuthStore()

    const [isEditing, setIsEditing] = useState(false)
    const [formData, setFormData] = useState({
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
        if (user) {
            setFormData({
                office_name: user.office_name || '',
                phone_1: user.phone_1 || '',
                phone_2: user.phone_2 || '',
                manager_name: user.manager_name || '',
                address: user.address || ''
            })
            setLogoPreview(user.office_logo || '')
        }
    }, [user])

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
                const logoFormData = new FormData()
                logoFormData.append('image', logoFile)
                const uploadResponse = await apiClient.post('/upload-listing-image', logoFormData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
                office_logo = uploadResponse.url
            }

            const result = await updateSettings({
                ...formData,
                office_logo
            })

            if (result.success) {
                setMessage({ type: 'success', text: 'Office information updated successfully!' })
                setIsEditing(false)
            } else {
                setMessage({ type: 'error', text: result.error || 'Failed to update settings' })
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'An unexpected error occurred' })
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-10 animate-in fade-in duration-700">
            {/* Header Section */}
            <div className="relative mb-12 rounded-[2.5rem] overflow-hidden bg-primary-900 shadow-2xl shadow-primary-900/20">
                <div className="absolute inset-0 bg-gradient-to-br from-primary-800 via-primary-900 to-black opacity-90"></div>
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                
                <div className="relative z-10 px-10 py-16 flex flex-col md:flex-row items-center gap-10">
                    {/* Logo Section */}
                    <div className="relative group">
                        <div className="w-40 h-40 rounded-3xl bg-white p-2 shadow-2xl shadow-black/50 overflow-hidden flex items-center justify-center transform group-hover:scale-105 transition-transform duration-500 border-4 border-white/10">
                            {logoPreview ? (
                                <img src={logoPreview} alt="Logo" className="w-full h-full object-contain" />
                            ) : (
                                <Building size={64} className="text-primary-100" />
                            )}
                        </div>
                        {isEditing && (
                            <label className="absolute -bottom-4 -right-4 w-12 h-12 bg-accent hover:bg-accent-600 text-white rounded-2xl flex items-center justify-center cursor-pointer shadow-xl border-4 border-white transition-all hover:rotate-12">
                                <Camera size={20} />
                                <input type="file" className="hidden" onChange={handleLogoChange} accept="image/*" />
                            </label>
                        )}
                    </div>

                    <div className="text-center md:text-left flex-1">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-accent/20 backdrop-blur-md rounded-full border border-accent/30 mb-4">
                            <Shield size={14} className="text-accent" />
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">Official Profile</span>
                        </div>
                        <h1 className="text-5xl font-black text-white mb-2 tracking-tight">
                            {formData.office_name || 'Your Office Name'}
                        </h1>
                        <p className="text-primary-200 text-lg font-medium opacity-80 flex items-center justify-center md:justify-start gap-2">
                            <MapPin size={18} />
                            {formData.address || 'Address not set'}
                        </p>
                    </div>

                    <div className="flex gap-4">
                        {!isEditing ? (
                            <button 
                                onClick={() => setIsEditing(true)}
                                className="flex items-center gap-3 px-8 py-4 bg-white/10 hover:bg-white text-white hover:text-primary-900 backdrop-blur-md rounded-[1.25rem] font-bold transition-all border border-white/20 hover:border-white shadow-xl"
                            >
                                <Edit2 size={20} />
                                Edit Identity
                            </button>
                        ) : (
                            <div className="flex gap-3">
                                <button 
                                    onClick={() => setIsEditing(false)}
                                    className="px-6 py-4 bg-white/10 text-white rounded-[1.25rem] font-bold hover:bg-white/20 transition-all border border-white/10"
                                >
                                    Cancel
                                </button>
                                <button 
                                    onClick={handleSubmit}
                                    disabled={isLoading}
                                    className="flex items-center gap-3 px-8 py-4 bg-accent text-white rounded-[1.25rem] font-bold hover:bg-accent-600 transition-all shadow-xl disabled:opacity-50"
                                >
                                    <Save size={20} />
                                    {isLoading ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {message.text && (
                <div className={`mb-8 p-6 rounded-3xl flex items-center gap-4 animate-in slide-in-from-top-4 ${
                    message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'
                }`}>
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${message.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'} text-white shadow-lg`}>
                        {message.type === 'success' ? <CheckCircle2 size={24} /> : <X size={24} />}
                    </div>
                    <span className="font-bold text-lg">{message.text}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Information Grid */}
                <div className="lg:col-span-2 space-y-10">
                    <div className="bg-white rounded-[2.5rem] p-10 shadow-xl shadow-gray-200/50 border border-gray-100">
                        <div className="flex items-center gap-3 mb-10 pb-6 border-b border-gray-50">
                            <div className="w-1.5 h-8 bg-primary-500 rounded-full"></div>
                            <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">پێزانینێن نڤیسینگەهێ</h2>
                        </div>

                        {isEditing ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-4">Office Name</label>
                                    <div className="relative group">
                                        <Building className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors" size={20} />
                                        <input
                                            name="office_name"
                                            value={formData.office_name}
                                            onChange={handleInputChange}
                                            className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent focus:border-primary-500 focus:bg-white rounded-[1.5rem] outline-none transition-all font-bold text-gray-700 shadow-sm"
                                            placeholder="Enter office name"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-4">Manager Name</label>
                                    <div className="relative group">
                                        <User className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors" size={20} />
                                        <input
                                            name="manager_name"
                                            value={formData.manager_name}
                                            onChange={handleInputChange}
                                            className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent focus:border-primary-500 focus:bg-white rounded-[1.5rem] outline-none transition-all font-bold text-gray-700 shadow-sm"
                                            placeholder="Enter manager name"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-4">Primary Phone</label>
                                    <div className="relative group">
                                        <Phone className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors" size={20} />
                                        <input
                                            name="phone_1"
                                            value={formData.phone_1}
                                            onChange={handleInputChange}
                                            className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent focus:border-primary-500 focus:bg-white rounded-[1.5rem] outline-none transition-all font-bold text-gray-700 shadow-sm"
                                            placeholder="07XX XXX XXXX"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-4">Secondary Phone</label>
                                    <div className="relative group">
                                        <Phone className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors" size={20} />
                                        <input
                                            name="phone_2"
                                            value={formData.phone_2}
                                            onChange={handleInputChange}
                                            className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent focus:border-primary-500 focus:bg-white rounded-[1.5rem] outline-none transition-all font-bold text-gray-700 shadow-sm"
                                            placeholder="07XX XXX XXXX"
                                        />
                                    </div>
                                </div>
                                <div className="md:col-span-2 space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-4">Detailed Address</label>
                                    <div className="relative group">
                                        <MapPin className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary-500 transition-colors" size={20} />
                                        <input
                                            name="address"
                                            value={formData.address}
                                            onChange={handleInputChange}
                                            className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent focus:border-primary-500 focus:bg-white rounded-[1.5rem] outline-none transition-all font-bold text-gray-700 shadow-sm"
                                            placeholder="City - District - Street"
                                        />
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100/50 hover:bg-white hover:shadow-xl hover:shadow-gray-200/50 transition-all duration-300">
                                    <div className="flex items-center gap-4 mb-3 text-primary-500">
                                        <User size={24} />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">General Manager</span>
                                    </div>
                                    <p className="text-2xl font-black text-gray-800 tracking-tight">{formData.manager_name || 'Not Set'}</p>
                                </div>
                                <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100/50 hover:bg-white hover:shadow-xl hover:shadow-gray-200/50 transition-all duration-300">
                                    <div className="flex items-center gap-4 mb-3 text-primary-500">
                                        <Building size={24} />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Office Name</span>
                                    </div>
                                    <p className="text-2xl font-black text-gray-800 tracking-tight">{formData.office_name || 'Not Set'}</p>
                                </div>
                                <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100/50 hover:bg-white hover:shadow-xl hover:shadow-gray-200/50 transition-all duration-300">
                                    <div className="flex items-center gap-4 mb-3 text-primary-500">
                                        <Phone size={24} />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Primary Contact</span>
                                    </div>
                                    <p className="text-2xl font-black text-gray-800 tracking-tight">{formData.phone_1 || 'Not Set'}</p>
                                </div>
                                <div className="p-6 bg-gray-50 rounded-3xl border border-gray-100/50 hover:bg-white hover:shadow-xl hover:shadow-gray-200/50 transition-all duration-300">
                                    <div className="flex items-center gap-4 mb-3 text-primary-500">
                                        <Phone size={24} />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Secondary Contact</span>
                                    </div>
                                    <p className="text-2xl font-black text-gray-800 tracking-tight">{formData.phone_2 || 'Not Set'}</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Account & Profile Cards */}
                <div className="space-y-6">
                    <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-xl shadow-gray-100/50">
                        <h3 className="text-xl font-extrabold text-gray-900 mb-6">Contract Branding</h3>
                        <div className="space-y-4">
                            <div className="p-4 bg-gray-50 rounded-2xl flex items-center gap-4 group hover:bg-white hover:shadow-md transition-all">
                                <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-primary-500 group-hover:scale-110 transition-transform">
                                    <ImageIcon size={20} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Logo Display</p>
                                    <p className="text-sm font-bold text-gray-700">Active on all types</p>
                                </div>
                            </div>
                            <div className="p-4 bg-gray-50 rounded-2xl flex items-center gap-4 group hover:bg-white hover:shadow-md transition-all">
                                <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-primary-500 group-hover:scale-110 transition-transform">
                                    <Shield size={20} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Ownership</p>
                                    <p className="text-sm font-bold text-gray-700">Authorized Admin</p>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>


            {/* Logout Section - Premium UI at the bottom */}
            <div className="mt-12 p-8 bg-white rounded-[2.5rem] border-2 border-red-50 shadow-2xl shadow-red-100/20 flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative">
                <div className="absolute top-0 right-0 w-64 h-64 bg-red-50 rounded-full blur-3xl -mr-20 -mt-20 opacity-40"></div>
                <div className="relative z-10">
                    <h3 className="text-2xl font-black text-gray-900 mb-1">System Access</h3>
                    <p className="text-gray-500 font-bold text-lg">Safe sign out from your office account</p>
                </div>
                <button 
                    onClick={() => logout()}
                    className="relative z-10 flex items-center gap-4 px-12 py-5 bg-red-500 text-white font-black rounded-3xl hover:bg-red-600 hover:shadow-2xl hover:shadow-red-500/40 hover:-translate-y-1 transition-all group"
                >
                    <LogOut size={24} className="group-hover:-translate-x-1 transition-transform" />
                    <span className="text-lg uppercase tracking-widest font-black">دەرکەفتن</span>
                </button>
            </div>
        </div>
    )
}
