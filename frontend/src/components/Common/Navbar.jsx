'use client';

import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LuLogOut, LuWallet, LuUser } from 'react-icons/lu';
import { toast } from 'react-hot-toast';

const Navbar = () => {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <header className="flex justify-between items-center px-6 py-4 bg-zinc-950 border-b border-zinc-800 sticky top-0 z-50">
      <a href="/dashboard" className="flex items-center gap-2 hover:opacity-90 no-underline">
        <img src="/logo.png" alt="Nexa Chain Logo" className="h-10 w-auto object-contain" />
      </a>
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <LuWallet size={14} className="text-zinc-500" />
          <span>Wallet: <span className="font-semibold text-zinc-200">₹{user.walletBalance?.toFixed(2) || '0.00'}</span></span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <LuUser size={14} className="text-zinc-500" />
          <span className="font-semibold text-zinc-200">{user.fullName}</span>
        </div>
        <button 
          onClick={() => { logout(); toast.success('Logged out successfully'); }} 
          className="inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-[0.8rem] font-medium rounded-lg text-zinc-300 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer w-auto"
          title="Logout"
        >
          <LuLogOut size={14} />
          Logout
        </button>
      </div>
    </header>
  );
};

export default Navbar;
