import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Zap, ShieldCheck, Mail, Lock, Building } from 'lucide-react';
import { toast } from 'react-hot-toast';
import http from "../api/http";
import { useAuth } from "../context/AuthContext";

function Login() {
  const nav = useNavigate();
  const loc = useLocation() as any;
  const { login } = useAuth();
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("secret123");
  const [tenant, setTenant] = useState("Wiztric Technologies");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const from = loc.state?.from?.pathname || "/dashboard";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      if (mode === "register") {
        await http.post("/auth/register", { email, password, tenant_name: tenant, role: "admin" });
        toast.success('Account created successfully!');
      }
      const { data } = await http.post("/auth/login", { email, password });
      login(data.access_token);
      toast.success('Successfully logged in!');
      nav(from, { replace: true });
    } catch (err: any) {
      const errMsg = err?.response?.data?.detail || "Invalid credentials";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Brand */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4 shadow-lg shadow-blue-200">
            <Zap className="text-white w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Wiztric Technologies</h1>
          <p className="text-slate-500 mt-2 font-medium">Solar PV Analytics Platform</p>
        </div>

        {/* Card */}
        <div className="bg-white p-8 rounded-3xl shadow-xl shadow-slate-200 border border-slate-100">
          <div className="mb-8">
            <h2 className="text-xl font-bold text-slate-800">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              {mode === "login" ? "Enter your credentials to access your dashboard" : "Join our multi-tenant SaaS platform today"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === "register" && (
              <div className="relative">
                <Building className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
                  value={tenant} 
                  onChange={(e) => setTenant(e.target.value)} 
                  placeholder="Company Name" 
                />
              </div>
            )}

            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="Email Address" 
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-10 pr-4 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="Password" 
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-3 rounded-xl border border-red-100">
                <ShieldCheck size={16} />
                <span>{error}</span>
              </div>
            )}

            <button 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-200 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed" 
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? "Processing..." : (mode === "login" ? "Sign In" : "Register Now")}
            </button>

            <div className="text-center mt-6">
              <button 
                type="button" 
                className="text-slate-500 text-sm font-semibold hover:text-blue-600 transition-colors" 
                onClick={() => setMode(mode === "login" ? "register" : "login")}
              >
                {mode === "login" ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-slate-400 text-xs mt-8">
          &copy; 2026 Wiztric Technologies. All rights reserved.
        </p>
      </div>
    </div>
  );
}

export default Login;
