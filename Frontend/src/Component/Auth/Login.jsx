import React, { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Loader2, Eye, EyeOff, LogIn } from 'lucide-react';

const Login = () => {
    const API = import.meta.env.VITE_BACKEND_URL;
    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [credentials, setCredentials] = useState({
        identifier: "",
        password: ""
    });

    const handleInput = (e) => {
        const { name, value } = e.target;
        setCredentials(prev => ({ ...prev, [name]: value }));
        if (error) setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!credentials.identifier || !credentials.password) {
            setError("Please fill in all fields.");
            return;
        }
        setLoading(true);
        setError("");

        try {
            const res = await axios.post(`${API}/login`, credentials, {
                headers: { "Content-Type": "application/json" },
                withCredentials: true
            });
            if (res.data.token) {
                localStorage.setItem("Token", res.data.token);
            }
            if (res.status === 200) {
                navigate("/");
            }
        } catch (error) {
            console.error("Login Error:", error);
            const errorMessage = error.response?.data?.message || "Login failed. Check your credentials.";
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center relative overflow-hidden font-sans selection:bg-indigo-500 selection:text-white px-4 py-10 sm:px-6 lg:px-8">

            {/* --- Background Effects --- */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
            <div className="absolute top-[-10%] right-[-10%] w-64 h-64 sm:w-96 sm:h-96 bg-indigo-600/30 rounded-full blur-[80px] sm:blur-[128px] pointer-events-none animate-pulse"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-64 h-64 sm:w-96 sm:h-96 bg-purple-600/30 rounded-full blur-[80px] sm:blur-[128px] pointer-events-none animate-pulse"></div>

            {/* --- Main Card --- */}
            <div className="w-full max-w-md relative z-10">

                <div className="bg-zinc-900/60 backdrop-blur-2xl border border-white/10 rounded-2xl sm:rounded-3xl shadow-[0_0_40px_-10px_rgba(79,70,229,0.3)] p-6 sm:p-8 transform transition-all hover:scale-[1.01] duration-500">

                    {/* Header */}
                    <div className="text-center mb-6 sm:mb-8 space-y-2">
                        <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 mb-2 shadow-lg shadow-indigo-500/30">
                            <LogIn className="text-white w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                            Welcome Back
                        </h2>
                        <p className="text-zinc-400 text-xs sm:text-sm">
                            Enter your credentials to access your account.
                        </p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">

                        {/* Identifier Field (Email/Username) */}
                        <div className="space-y-1.5">
                            <label className="text-[10px] sm:text-xs font-semibold text-zinc-400 uppercase tracking-wider ml-1">Email or Username</label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                                    <Mail className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors duration-300" />
                                </div>
                                <input
                                    type="text"
                                    name="identifier"
                                    placeholder="alex@example.com or alexdev"
                                    value={credentials.identifier}
                                    onChange={handleInput}
                                    className="w-full bg-black/40 text-white text-sm sm:text-base border border-zinc-700/50 rounded-xl py-3 pl-10 pr-4 sm:py-3.5 sm:pl-11 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all duration-300 placeholder-zinc-600"
                                />
                            </div>
                        </div>

                        {/* Password Field */}
                        <div className="space-y-1.5">
                            <div className="flex justify-between items-center ml-1">
                                <label className="text-[10px] sm:text-xs font-semibold text-zinc-400 uppercase tracking-wider">Password</label>
                            </div>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                                    <Lock className="h-4 w-4 sm:h-5 sm:w-5 text-zinc-500 group-focus-within:text-indigo-400 transition-colors duration-300" />
                                </div>
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="••••••••"
                                    value={credentials.password}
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

                            {/* Forgot Password Link */}
                            <div className="text-right mt-1">
                                <Link to="/forgot-password" class="text-xs sm:text-sm text-indigo-400 hover:text-indigo-300 transition-colors hover:underline">
                                    Forgot Password?
                                </Link>
                            </div>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs sm:text-sm rounded-lg p-3 text-center animate-in fade-in slide-in-from-top-1 duration-300">
                                {error}
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full group bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold py-3 sm:py-4 rounded-xl shadow-[0_0_20px_-5px_rgba(79,70,229,0.5)] transition-all duration-300 transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2 sm:mt-4 text-sm sm:text-base"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="animate-spin w-4 h-4 sm:w-5 sm:h-5" />
                                    <span>Signing In...</span>
                                </>
                            ) : (
                                <>
                                    <span>Sign In</span>
                                    <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Footer */}
                    <div className="mt-6 sm:mt-8 pt-6 border-t border-white/5 text-center">
                        <p className="text-zinc-400 text-xs sm:text-sm">
                            Don't have an account?{' '}
                            <Link to="/register" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors hover:underline">
                                Create Account
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;