import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft, Camera, User, Mail, Info, Lock, Save, X, Edit2, Loader2, CheckCircle, AlertCircle, Calendar
} from 'lucide-react';

const Profile = () => {
    const API = import.meta.env.VITE_BACKEND_URL;
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    // --- States ---
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isEditing, setIsEditing] = useState(false);
    const [user, setUser] = useState(null);
    const [toast, setToast] = useState({ show: false, message: "", type: "" });

    // Form Data
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        bio: "",
        oldPassword: "",
        newPassword: "",
    });
    const [imagePreview, setImagePreview] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);

    // --- Helper: Show Toast ---
    const showToast = (message, type) => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: "", type: "" }), 4000);
    };

    // --- 1. Fetch User Data ---
    const fetchProfile = async () => {
        try {
            const res = await axios.get(`${API}/user/profile`, { withCredentials: true });
            setUser(res.data.user);
            setFormData({
                name: res.data.user.name,
                email: res.data.user.email,
                bio: res.data.user.bio || "",
                oldPassword: "",
                newPassword: ""
            });
        } catch (error) {
            console.error(error);
            navigate("/login");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    // --- 2. Input Handling ---
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    // --- 3. Update Function ---
    const handleUpdate = async (e) => {
        e.preventDefault();
        setUpdating(true);
        setUploadProgress(0);

        const data = new FormData();
        data.append("name", formData.name);
        data.append("email", formData.email);
        data.append("bio", formData.bio);

        if (formData.newPassword) {
            if (!formData.oldPassword) {
                showToast("Please enter old password to change it.", "error");
                setUpdating(false);
                return;
            }
            data.append("oldPassword", formData.oldPassword);
            data.append("newPassword", formData.newPassword);
        }

        if (selectedFile) {
            data.append("ProfileImage", selectedFile);
        }

        try {
            const res = await axios.put(`${API}/update`, data, {
                withCredentials: true,
                headers: { "Content-Type": "multipart/form-data" },
                onUploadProgress: (progressEvent) => {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    setUploadProgress(percentCompleted);
                }
            });

            if (res.status === 200) {
                showToast("Profile Updated Successfully!", "success");
                setUser(res.data.user);
                setIsEditing(false);
                setFormData(prev => ({ ...prev, oldPassword: "", newPassword: "" }));
            }
        } catch (error) {
            const errorMsg = error.response?.data?.message || "Something went wrong";
            showToast(errorMsg, "error");
        } finally {
            setUpdating(false);
            setUploadProgress(0);
        }
    };

    if (loading) return (
        <div className="h-screen bg-black flex items-center justify-center">
            <Loader2 className="animate-spin text-indigo-500 w-10 h-10" />
        </div>
    );

    return (
        // 👇👇 Modified Container: h-screen + overflow-y-auto + no-scrollbar 👇👇
        <div className="h-screen bg-black text-white font-sans relative overflow-y-auto no-scrollbar selection:bg-indigo-500/30">

            {/* Background Texture */}
            <div className="fixed inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

            {/* --- TOAST NOTIFICATION --- */}
            <div className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-[60] transition-all duration-500 ease-in-out ${toast.show ? 'translate-y-0 opacity-100' : '-translate-y-20 opacity-0'}`}>
                <div className={`flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl border ${toast.type === 'success' ? 'bg-zinc-900 border-green-500/50 text-green-400' : 'bg-zinc-900 border-red-500/50 text-red-400'}`}>
                    {toast.type === 'success' ? <CheckCircle size={24} /> : <AlertCircle size={24} />}
                    <span className="font-medium text-sm sm:text-base">{toast.message}</span>
                </div>
            </div>

            {/* --- HEADER --- */}
            <div className="sticky top-0 z-40 h-16 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 flex items-center px-4 sm:px-6 gap-4">
                <button
                    onClick={() => navigate("/")}
                    className="p-2 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white transition active:scale-95"
                >
                    <ArrowLeft size={24} />
                </button>
                <h2 className="text-lg sm:text-xl font-bold tracking-wide">Settings & Profile</h2>
            </div>

            {/* --- MAIN CONTENT (Grid Layout) --- */}
            <div className="max-w-6xl mx-auto p-4 sm:p-8 relative z-10 pb-20">

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10">

                    {/* ================= LEFT COLUMN: PROFILE CARD ================= */}
                    <div className="md:col-span-4 lg:col-span-4">
                        {/* Sticky logic for desktop scrolling */}
                        <div className="bg-zinc-900/40 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl backdrop-blur-sm md:sticky md:top-24 flex flex-col items-center text-center">

                            {/* Profile Image */}
                            <div className="relative group mb-6">
                                <div className={`w-32 h-32 sm:w-40 sm:h-40 rounded-full p-1.5 ${user?.isOnline ? 'bg-gradient-to-tr from-green-500 to-emerald-500' : 'bg-gradient-to-tr from-indigo-500 to-purple-500'} shadow-[0_0_30px_-5px_rgba(99,102,241,0.3)] transition-all duration-300`}>
                                    <img
                                        src={imagePreview || user?.pic || "https://cdn-icons-png.flaticon.com/512/149/149071.png"}
                                        alt="Profile"
                                        className="w-full h-full rounded-full object-cover bg-zinc-900 border-4 border-black"
                                    />
                                </div>

                                {isEditing && (
                                    <div
                                        onClick={() => fileInputRef.current.click()}
                                        className="absolute bottom-1 right-1 bg-indigo-600 p-2.5 rounded-full cursor-pointer hover:bg-indigo-500 border-4 border-black transition shadow-lg hover:scale-110 active:scale-95"
                                    >
                                        <Camera size={20} className="text-white" />
                                    </div>
                                )}
                                <input type="file" ref={fileInputRef} onChange={handleImageChange} className="hidden" accept="image/*" />
                            </div>

                            {/* Basic Info */}
                            <h2 className="text-2xl font-bold text-white mb-1">{user?.name}</h2>
                            <p className="text-zinc-400 text-sm mb-4">{user?.email}</p>

                            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${user?.isOnline ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-zinc-800 text-zinc-400 border border-zinc-700'}`}>
                                <div className={`w-2 h-2 rounded-full ${user?.isOnline ? 'bg-green-500' : 'bg-zinc-500'}`}></div>
                                {user?.isOnline ? "Active Now" : "Offline"}
                            </div>

                            <div className="mt-6 w-full border-t border-zinc-800 pt-6 flex items-center justify-center gap-2 text-zinc-500 text-xs uppercase tracking-widest">
                                <Calendar size={14} /> Joined {new Date(user?.createdAt).toLocaleDateString()}
                            </div>
                        </div>
                    </div>

                    {/* ================= RIGHT COLUMN: DETAILS FORM ================= */}
                    <div className="md:col-span-8 lg:col-span-8">
                        <form onSubmit={handleUpdate} className="bg-zinc-900/40 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-xl backdrop-blur-sm">

                            {/* Header & Edit Button */}
                            <div className="flex justify-between items-center border-b border-zinc-800 pb-6 mb-6">
                                <div>
                                    <h3 className="text-xl font-bold text-white">Profile Details</h3>
                                    <p className="text-zinc-500 text-sm mt-1">Manage your account information</p>
                                </div>
                                {!isEditing && (
                                    <button
                                        type="button"
                                        onClick={() => setIsEditing(true)}
                                        className="flex items-center gap-2 text-white bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-indigo-500/20 transition hover:scale-105 active:scale-95"
                                    >
                                        <Edit2 size={16} /> Edit
                                    </button>
                                )}
                            </div>

                            <div className="space-y-6">

                                {/* Grid for Name & Email */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs uppercase tracking-wider text-zinc-500 font-bold flex items-center gap-2 ml-1">
                                            <User size={14} /> Full Name
                                        </label>
                                        {isEditing ? (
                                            <input
                                                type="text" name="name" value={formData.name} onChange={handleChange}
                                                className="w-full bg-black/50 border border-zinc-700/70 rounded-xl px-4 py-3.5 text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
                                            />
                                        ) : (
                                            <div className="p-3.5 bg-zinc-900/30 rounded-xl border border-zinc-800/50 text-zinc-200">{user?.name}</div>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs uppercase tracking-wider text-zinc-500 font-bold flex items-center gap-2 ml-1">
                                            <Mail size={14} /> Email Address
                                        </label>
                                        {isEditing ? (
                                            <input
                                                type="email" name="email" value={formData.email} onChange={handleChange}
                                                className="w-full bg-black/50 border border-zinc-700/70 rounded-xl px-4 py-3.5 text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
                                            />
                                        ) : (
                                            <div className="p-3.5 bg-zinc-900/30 rounded-xl border border-zinc-800/50 text-zinc-200">{user?.email}</div>
                                        )}
                                    </div>
                                </div>

                                {/* Bio Field */}
                                <div className="space-y-2">
                                    <label className="text-xs uppercase tracking-wider text-zinc-500 font-bold flex items-center gap-2 ml-1">
                                        <Info size={14} /> Bio
                                    </label>
                                    {isEditing ? (
                                        <textarea
                                            name="bio" rows="4" value={formData.bio} onChange={handleChange}
                                            className="w-full bg-black/50 border border-zinc-700/70 rounded-xl px-4 py-3.5 text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition resize-none"
                                        />
                                    ) : (
                                        <div className="p-4 bg-zinc-900/30 rounded-xl border border-zinc-800/50 text-zinc-300 italic min-h-[80px]">
                                            "{user?.bio || "No bio added yet."}"
                                        </div>
                                    )}
                                </div>

                                {/* --- CHANGE PASSWORD (Edit Mode) --- */}
                                {isEditing && (
                                    <div className="pt-8 border-t border-zinc-800 animate-in slide-in-from-top-4 fade-in duration-500">
                                        <h3 className="text-base font-semibold text-white flex items-center gap-2 mb-4">
                                            <Lock size={18} className="text-indigo-500" /> Security
                                        </h3>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div>
                                                <label className="text-xs text-zinc-500 mb-1.5 block ml-1">Old Password</label>
                                                <input
                                                    type="password" name="oldPassword" placeholder="••••••••" value={formData.oldPassword} onChange={handleChange}
                                                    className="w-full bg-black/50 border border-zinc-700/70 rounded-xl px-4 py-3.5 text-white focus:border-indigo-500 focus:outline-none transition"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs text-zinc-500 mb-1.5 block ml-1">New Password</label>
                                                <input
                                                    type="password" name="newPassword" placeholder="••••••••" value={formData.newPassword} onChange={handleChange}
                                                    className="w-full bg-black/50 border border-zinc-700/70 rounded-xl px-4 py-3.5 text-white focus:border-indigo-500 focus:outline-none transition"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex justify-end mt-2">
                                            <span onClick={() => navigate("/forgot-password")} className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer hover:underline">
                                                Forgot Password?
                                            </span>
                                        </div>
                                    </div>
                                )}

                                {/* --- ACTION BUTTONS --- */}
                                {isEditing && (
                                    <div className="pt-6 space-y-4 border-t border-zinc-800 mt-6">
                                        {updating && (
                                            <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300 ease-out"
                                                    style={{ width: `${uploadProgress}%` }}
                                                ></div>
                                            </div>
                                        )}

                                        <div className="flex gap-4">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsEditing(false);
                                                    setFormData({ name: user.name, email: user.email, bio: user.bio, oldPassword: "", newPassword: "" });
                                                    setImagePreview(null);
                                                }}
                                                disabled={updating}
                                                className="flex-1 py-4 rounded-xl border border-zinc-700 text-zinc-300 hover:bg-zinc-800 font-semibold transition flex justify-center items-center gap-2 disabled:opacity-50"
                                            >
                                                <X size={18} /> Cancel
                                            </button>

                                            <button
                                                type="submit"
                                                disabled={updating}
                                                className="flex-1 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-[0_0_20px_-5px_rgba(79,70,229,0.5)] transition-all flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                            >
                                                {updating ? (
                                                    <>
                                                        <Loader2 size={20} className="animate-spin" />
                                                        {uploadProgress < 100 ? `Updating ${uploadProgress}%` : "Saving..."}
                                                    </>
                                                ) : (
                                                    <>
                                                        <Save size={20} /> Save Changes
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </form>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Profile;