import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import {
    Lock, KeyRound, Mail, ArrowRight, Loader2, Eye, EyeOff, CheckCircle, AlertCircle, ShieldCheck, ArrowLeft
} from 'lucide-react';

const ResetPassword = () => {
    const API = import.meta.env.VITE_BACKEND_URL;
    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({
        identifier: "",
        otp: "",
        newPassword: ""
    });

    const [toast, setToast] = useState({ show: false, message: "", type: "" });
    useEffect(() => {
        const token = localStorage.getItem("Token") || document.cookie.includes("User_Token");

        if (token) {
            navigate("/");
        }
    }, [navigate]);

    const showToast = (message, type) => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: "", type: "" }), 4000);
    };

    //  Handle Input Change 
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    //  Handle Submit 
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.identifier || !formData.otp || !formData.newPassword) {
            showToast("All fields are required.", "error");
            return;
        }

        setLoading(true);

        try {
            const res = await axios.post(`${API}/reset-password`, formData);

            if (res.status === 200) {
                showToast("Password reset successfully! Redirecting to Login...", "success");
                setTimeout(() => navigate("/login"), 1000);
            }
        } catch (error) {
            const errorMsg = error.response?.data?.message || "Reset failed. Check OTP or try again.";
            showToast(errorMsg, "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center relative overflow-hidden font-sans selection:bg-indigo-500 selection:text-white px-4 py-10 sm:px-6 lg:px-8">

            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-64 h-64 sm:w-96 sm:h-96 bg-purple-600/20 rounded-full blur-[80px] sm:blur-[128px] pointer-events-none animate-pulse"></div>
            <div className="absolute top-[-10%] left-[-10%] w-64 h-64 sm:w-96 sm:h-96 bg-indigo-600/20 rounded-full blur-[80px] sm:blur-[128px] pointer-events-none animate-pulse"></div>

            <div className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-[60] w-full max-w-sm px-4 transition-all duration-500 ease-in-out ${toast.show ? 'translate-y-0 opacity-100' : '-translate-y-20 opacity-0'}`}>
                <div className={`flex items-center gap-3 px-4 py-3 sm:px-6 sm:py-4 rounded-xl shadow-2xl border ${toast.type === 'success' ? 'bg-zinc-900 border-green-500/50 text-green-400' : 'bg-zinc-900 border-red-500/50 text-red-400'}`}>
                    {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
                    <span className="font-medium text-xs sm:text-sm">{toast.message}</span>
                </div>
            </div>

            <div className="w-full max-w-md relative z-10">
                <div className="bg-zinc-900/60 backdrop-blur-2xl border border-white/10 rounded-2xl sm:rounded-3xl shadow-[0_0_40px_-10px_rgba(79,70,229,0.3)] p-6 sm:p-8 transform transition-all hover:scale-[1.01] duration-500">

                    {/* Header */}
                    <div className="text-center mb-6 sm:mb-8">
                        <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 mb-4 shadow-lg shadow-indigo-500/30">
                            <ShieldCheck className="text-white w-6 h-6 sm:w-7 sm:h-7" />
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
                            Reset Password
                        </h2>
                        <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed max-w-xs mx-auto">
                            Enter your email, the OTP sent to you, and your new secure password.
                        </p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">

                        <div className="space-y-1.5">
                            <label className="text-[10px] sm:text-xs font-semibold text-zinc-400 uppercase tracking-wider ml-1">Email or Username</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                                    <Mail className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors duration-300" />
                                </div>
                                <input
                                    type="text"
                                    name="identifier"
                                    placeholder="Enter your email"
                                    value={formData.identifier}
                                    onChange={handleChange}
                                    className="w-full bg-black/40 text-white text-sm sm:text-base border border-zinc-700/50 rounded-xl py-3 pl-10 pr-4 sm:py-3.5 sm:pl-11 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-300 placeholder-zinc-600"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] sm:text-xs font-semibold text-zinc-400 uppercase tracking-wider ml-1">OTP Code</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                                    <KeyRound className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors duration-300" />
                                </div>
                                <input
                                    type="text"
                                    name="otp"
                                    placeholder="Enter 6-digit OTP"
                                    maxLength={6}
                                    value={formData.otp}
                                    onChange={handleChange}
                                    className="w-full bg-black/40 text-white text-sm sm:text-base border border-zinc-700/50 rounded-xl py-3 pl-10 pr-4 sm:py-3.5 sm:pl-11 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-300 placeholder-zinc-600 tracking-widest"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] sm:text-xs font-semibold text-zinc-400 uppercase tracking-wider ml-1">New Password</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                                    <Lock className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors duration-300" />
                                </div>
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="newPassword"
                                    placeholder="••••••••"
                                    value={formData.newPassword}
                                    onChange={handleChange}
                                    className="w-full bg-black/40 text-white text-sm sm:text-base border border-zinc-700/50 rounded-xl py-3 pl-10 pr-10 sm:py-3.5 sm:pl-11 sm:pr-12 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-300 placeholder-zinc-600"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 right-0 pr-3 sm:pr-4 flex items-center text-zinc-500 hover:text-white transition-colors cursor-pointer"
                                >
                                    {showPassword ? <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" /> : <Eye className="h-4 w-4 sm:h-5 sm:w-5" />}
                                </button>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full group bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold py-3 sm:py-3.5 rounded-xl shadow-[0_0_20px_-5px_rgba(79,70,229,0.5)] transition-all duration-300 transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-4 text-sm sm:text-base"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="animate-spin w-4 h-4 sm:w-5 sm:h-5" />
                                    <span>Resetting...</span>
                                </>
                            ) : (
                                <>
                                    <span>Set New Password</span>
                                    <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Footer */}
                    <div className="mt-6 sm:mt-8 pt-6 border-t border-white/5 text-center">
                        <Link to="/login" className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-xs sm:text-sm font-medium group hover:underline">
                            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                            Back to Login
                        </Link>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default ResetPassword;