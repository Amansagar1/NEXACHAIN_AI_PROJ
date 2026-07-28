'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LuInfo, LuUserPlus, LuEye, LuEyeOff } from 'react-icons/lu';
import { toast } from 'react-hot-toast';

export default function Register() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const { user, register, loading: authLoading } = useAuth();
  const router = useRouter();

  // -------------------- Handle URL-based referral code e.g. /register?ref=NX1234 --------------------
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref');
      if (ref) {
        setReferralCode(ref.toUpperCase());
      }
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace('/dashboard');
    }
  }, [user, authLoading, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!fullName || !email || !mobileNumber || !password) {
      return setError('Please fill in all required fields');
    }

    if (password.length < 6) {
      return setError('Password must be at least 6 characters');
    }

    setFormLoading(true);
    const result = await register(fullName, email, mobileNumber, password, referralCode);
    setFormLoading(false);

    if (!result.success) {
      setError(result.message);
      toast.error(result.message);
    } else {
      toast.success('Registration successful! Redirecting to dashboard...');
    }
  };

  if (authLoading || user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-zinc-950">
        <div className="w-8 h-8 animate-spin rounded-full border-2 border-zinc-800 border-t-indigo-500"></div>
        <p className="text-zinc-500 text-xs">Authenticating...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-zinc-950 animate-fade-in">
      <div className="w-full max-w-[420px] bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-lg">
        <div className="text-center mb-6">
          <h1 className="flex justify-center items-center gap-2 font-bold text-xl text-zinc-100 tracking-tight mb-3">
            NEXACHAIN AI
          </h1>
          <h2 className="text-lg font-bold text-zinc-100 tracking-tight mb-1">Create Account</h2>
          <p className="text-zinc-400 text-xs">Join the investment network and start earning daily ROI</p>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-950/30 border border-red-900/50 rounded-lg text-red-400 text-xs mb-4">
            <LuInfo size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5" htmlFor="fullName">Full Name *</label>
            <input
              type="text"
              id="fullName"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 font-sans text-sm outline-none focus:border-indigo-500 transition-colors"
              placeholder="Aman Sagar"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5" htmlFor="email">Email Address *</label>
            <input
              type="email"
              id="email"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 font-sans text-sm outline-none focus:border-indigo-500 transition-colors"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5" htmlFor="mobileNumber">Mobile Number *</label>
            <input
              type="tel"
              id="mobileNumber"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 font-sans text-sm outline-none focus:border-indigo-500 transition-colors"
              placeholder="+1234567890"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5" htmlFor="password">Password *</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 pl-3 pr-10 text-zinc-100 font-sans text-sm outline-none focus:border-indigo-500 transition-colors"
                placeholder="•••••••• (Min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-zinc-500 hover:text-zinc-300 cursor-pointer flex items-center p-1"
              >
                {showPassword ? <LuEyeOff size={16} /> : <LuEye size={16} />}
              </button>
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-xs font-semibold text-zinc-400 mb-1.5" htmlFor="referralCode">Referral Code (Optional)</label>
            <input
              type="text"
              id="referralCode"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 font-sans text-sm outline-none focus:border-indigo-500 transition-colors"
              placeholder="NX1234"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
            />
          </div>

          <button 
            type="submit" 
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium rounded-lg text-zinc-100 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed transition-colors cursor-pointer" 
            disabled={formLoading}
          >
            {formLoading ? (
              <div className="w-4 h-4 animate-spin rounded-full border-2 border-zinc-800 border-t-zinc-200"></div>
            ) : (
              <>
                <LuUserPlus size={16} />
                Register Account
              </>
            )}
          </button>
        </form>

        <div className="text-center mt-5 text-xs text-zinc-400">
          Already have an account? <Link href="/login" className="text-indigo-400 font-semibold hover:underline">Sign In</Link>
        </div>
      </div>
    </div>
  );
}
