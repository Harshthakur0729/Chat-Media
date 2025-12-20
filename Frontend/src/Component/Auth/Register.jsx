import React, { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight, Loader2, Eye, EyeOff, Sparkles, CheckCircle, AlertCircle } from 'lucide-react';

const Register = () => {
    const API = import.meta.env.VITE_BACKEND_URL;
    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    // Toast State
    const [toast, setToast] = useState({ show: false, message: "", type: "" }); // type: 'success' or 'error'

    const [userDetails, setUserDetails] = useState({
        name: "",
        email: "",
        password: ""
    });

    //  Helper
    const showToast = (message, type) => {
        setToast({ show: true, message, type });
        setTimeout(() => {
            setToast({ show: false, message: "", type: "" });
        }, 4000);
    };

    const handleInput = (e) => {
        const { name, value } = e.target;
        setUserDetails(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!userDetails.name || !userDetails.email || !userDetails.password) {
            showToast("All fields are required.", "error");
            return;
        }

        setLoading(true);

        try {
            const res = await axios.post(`${API}/register`, userDetails);

            if (res.status === 201 || res.status === 200) {
                showToast("Registration Successful! Redirecting...", "success");

                setTimeout(() => {
                    navigate("/login");
                }, 2000);
            }
        } catch (error) {
            console.error("Registration Error:", error);

            if (error.response) {
                const backendMsg = error.response.data.message;
                if (error.response.status === 409 || (backendMsg && backendMsg.toLowerCase().includes("exist"))) {
                    showToast("User already exists. Please login.", "error");
                } else {
                    showToast(backendMsg || "Registration failed.", "error");
                }
            } else if (error.request) {
                showToast("Network error. Check connection.", "error");
            } else {
                showToast("An unexpected error occurred.", "error");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center relative overflow-hidden font-sans selection:bg-indigo-500 selection:text-white px-4 py-10 sm:px-6 lg:px-8">

            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
            <div className="absolute top-[-10%] left-[-10%] w-64 h-64 sm:w-96 sm:h-96 bg-indigo-600/30 rounded-full blur-[80px] sm:blur-[128px] pointer-events-none animate-pulse"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-64 h-64 sm:w-96 sm:h-96 bg-purple-600/30 rounded-full blur-[80px] sm:blur-[128px] pointer-events-none animate-pulse"></div>

            <div className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-xs sm:max-w-sm transition-all duration-500 ease-in-out ${toast.show ? 'translate-y-0 opacity-100' : '-translate-y-20 opacity-0 pointer-events-none'}`}>
                <div className={`flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border backdrop-blur-md ${toast.type === 'success'
                    ? 'bg-zinc-900/90 border-green-500/50 text-green-400 shadow-green-500/10'
                    : 'bg-zinc-900/90 border-red-500/50 text-red-400 shadow-red-500/10'
                    }`}>
                    {toast.type === 'success' ? (
                        <CheckCircle className="w-6 h-6 flex-shrink-0" />
                    ) : (
                        <AlertCircle className="w-6 h-6 flex-shrink-0" />
                    )}
                    <p className="text-sm font-medium leading-tight">
                        {toast.message}
                    </p>
                </div>
            </div>

            <div className="w-full max-w-md relative z-10">
                <div className="bg-zinc-900/60 backdrop-blur-2xl border border-white/10 rounded-2xl sm:rounded-3xl shadow-[0_0_40px_-10px_rgba(79,70,229,0.3)] p-6 sm:p-8 transform transition-all hover:scale-[1.01] duration-500">

                    {/* Header */}
                    <div className="text-center mb-6 sm:mb-8 space-y-2">
                        <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 mb-2 shadow-lg shadow-indigo-500/30">
                            <Sparkles className="text-white w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                            Create Account
                        </h2>
                        <p className="text-zinc-400 text-xs sm:text-sm">
                            Join our community and start chatting today!
                        </p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                        <div className="space-y-1.5">
                            <label className="text-[10px] sm:text-xs font-semibold text-zinc-400 uppercase tracking-wider ml-1">Full Name</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                                    <User className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors duration-300" />
                                </div>
                                <input
                                    type="text"
                                    name="name"
                                    placeholder="Enter your name"
                                    value={userDetails.name}
                                    onChange={handleInput}
                                    className="w-full bg-black/40 text-white text-sm sm:text-base border border-zinc-700/50 rounded-xl py-3 pl-10 pr-4 sm:py-3.5 sm:pl-11 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-300 placeholder-zinc-600"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] sm:text-xs font-semibold text-zinc-400 uppercase tracking-wider ml-1">Email</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                                    <Mail className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors duration-300" />
                                </div>
                                <input
                                    type="email"
                                    name="email"
                                    placeholder="mail@example.com"
                                    value={userDetails.email}
                                    onChange={handleInput}
                                    className="w-full bg-black/40 text-white text-sm sm:text-base border border-zinc-700/50 rounded-xl py-3 pl-10 pr-4 sm:py-3.5 sm:pl-11 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-300 placeholder-zinc-600"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[10px] sm:text-xs font-semibold text-zinc-400 uppercase tracking-wider ml-1">Password</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                                    <Lock className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors duration-300" />
                                </div>
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="••••••••"
                                    value={userDetails.password}
                                    onChange={handleInput}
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
                            className="w-full group bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold py-3 sm:py-4 rounded-xl shadow-[0_0_20px_-5px_rgba(79,70,229,0.5)] transition-all duration-300 transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2 sm:mt-4 text-sm sm:text-base"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="animate-spin w-4 h-4 sm:w-5 sm:h-5" />
                                    <span>Processing...</span>
                                </>
                            ) : (
                                <>
                                    <span>Get Started</span>
                                    <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Footer */}
                    <div className="mt-6 sm:mt-8 pt-6 border-t border-white/5 text-center">
                        <p className="text-zinc-400 text-xs sm:text-sm">
                            Already have an account?{' '}
                            <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors hover:underline">
                                Login
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;