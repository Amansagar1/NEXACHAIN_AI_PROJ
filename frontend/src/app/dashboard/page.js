'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import Navbar from '../../components/Common/Navbar';
import ReferralTree from '../../components/Dashboard/ReferralTree';
import EarningsChart from '../../components/Dashboard/EarningsChart';
import { toast } from 'react-hot-toast';
import { 
  LuTrendingUp, 
  LuWallet, 
  LuUsers, 
  LuPlus, 
  LuPlay,
  LuInfo,
  LuCopy,
  LuCheck,
  LuClock,
  LuCalendar
} from 'react-icons/lu';

export default function Dashboard() {
  const { user, setUser, loading: authLoading } = useAuth();
  const router = useRouter();
  const showDebug = process.env.NEXT_PUBLIC_SHOW_DEBUG_ACTIONS === 'true';

  // -------------------- State --------------------
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState({ investments: [], roiHistory: [], referralIncome: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('investments');
  const [copied, setCopied] = useState(false);

  // -------------------- Modals state --------------------
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [investAmount, setInvestAmount] = useState('');
  const [investPlan, setInvestPlan] = useState('Starter');
  const [modalError, setModalError] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  // -------------------- Trigger ROI State --------------------
  const [triggerLoading, setTriggerLoading] = useState(false);
  const [triggerMessage, setTriggerMessage] = useState('');

  // -------------------- Fetch Dashboard Stats and Transaction Histories --------------------
  const fetchData = useCallback(async () => {
    try {
      const [overviewRes, historyRes] = await Promise.all([
        axios.get('/api/dashboard/overview'),
        axios.get('/api/dashboard/history')
      ]);

      if (overviewRes.data.success) {
        setStats(overviewRes.data.data);
        // -------------------- Sync user state in AuthContext with new balance --------------------
        setUser(prev => ({
          ...prev,
          walletBalance: overviewRes.data.data.walletBalance,
          totalRoiEarned: overviewRes.data.data.totalRoiEarned,
          totalLevelIncomeEarned: overviewRes.data.data.totalLevelIncomeEarned
        }));
      }

      if (historyRes.data.success) {
        setHistory(historyRes.data.data);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  // -------------------- Auth Guard --------------------
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    } else if (user) {
      fetchData();
    }
  }, [user, authLoading, router, fetchData]);

  // -------------------- Copy referral link --------------------
  const copyReferralLink = () => {
    if (!user) return;
    const url = `${window.location.origin}/register?ref=${user.referralCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success('Referral link copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  // -------------------- Handle Deposit --------------------
  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    
    if (!depositAmount || isNaN(depositAmount) || Number(depositAmount) <= 0) {
      return setModalError('Please enter a valid amount');
    }

    setModalLoading(true);
    try {
      const res = await axios.post('/api/dashboard/deposit', { amount: Number(depositAmount) });
      if (res.data.success) {
        toast.success(`Deposit of ₹${Number(depositAmount).toLocaleString()} successful!`);
        setDepositAmount('');
        setShowDepositModal(false);
        fetchData();
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Deposit failed';
      setModalError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setModalLoading(false);
    }
  };

  // -------------------- Handle Investment --------------------
  const handleInvestSubmit = async (e) => {
    e.preventDefault();
    setModalError('');

    if (!investAmount || isNaN(investAmount) || Number(investAmount) <= 0) {
      return setModalError('Please enter a valid amount');
    }

    setModalLoading(true);
    try {
      const res = await axios.post('/api/investments', {
        amount: Number(investAmount),
        planName: investPlan
      });
      if (res.data.success) {
        toast.success(`Investment of ₹${Number(investAmount).toLocaleString()} active!`);
        setInvestAmount('');
        setShowInvestModal(false);
        fetchData();
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Investment failed';
      setModalError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setModalLoading(false);
    }
  };

  // -------------------- Handle Manual ROI Trigger (Developer testing helper) --------------------
  const triggerManualRoi = async () => {
    setTriggerLoading(true);
    setTriggerMessage('');
    try {
      const res = await axios.post('/api/cron/trigger-roi', {});
      if (res.data.success) {
        const { processed, alreadyPaid, totalDistributed } = res.data.data;
        const successMsg = `Cron run: processed ${processed} plans, distributed ₹${totalDistributed}.`;
        setTriggerMessage(successMsg);
        toast.success(successMsg);
        fetchData();
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Trigger failed';
      setTriggerMessage(`Error: ${errorMsg}`);
      toast.error(errorMsg);
    } finally {
      setTriggerLoading(false);
      setTimeout(() => setTriggerMessage(''), 8000);
    }
  };

  // -------------------- Estimate current daily ROI rate from active investments --------------------
  const calculateCurrentDailyRoiRate = () => {
    if (!history.investments) return 0;
    return history.investments
      .filter(inv => inv.status === 'Active')
      .reduce((sum, inv) => sum + (inv.amount * (inv.dailyRoiPercentage / 100)), 0);
  };

  const currentDailyRoi = calculateCurrentDailyRoiRate();

  if (authLoading || loading || !stats || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-zinc-950">
        <div className="w-8 h-8 animate-spin rounded-full border-2 border-zinc-800 border-t-indigo-500"></div>
        <p className="text-zinc-500 text-xs font-medium">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
        
        {/* -------------------- Header Section -------------------- */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Dashboard Overview</h1>
            <p className="text-zinc-400 text-sm mt-0.5">Manage your investments and view referral network rewards.</p>
          </div>
          
          {/* -------------------- Action Buttons -------------------- */}
          <div className="flex gap-2 flex-wrap w-full sm:w-auto">
            <button 
              className="inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold rounded-lg text-zinc-300 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer w-full sm:w-auto" 
              onClick={() => setShowDepositModal(true)}
            >
              <LuWallet size={14} />
              Deposit
            </button>
            <button 
              className="inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold rounded-lg text-zinc-100 bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer w-full sm:w-auto" 
              onClick={() => setShowInvestModal(true)}
            >
              <LuPlus size={14} />
              Invest
            </button>
             {showDebug && (
               <button 
                 className="inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold rounded-lg text-zinc-100 bg-emerald-600 hover:bg-emerald-500 transition-colors cursor-pointer w-full sm:w-auto" 
                 onClick={triggerManualRoi} 
                 disabled={triggerLoading}
               >
                 <LuPlay size={14} />
                 {triggerLoading ? 'Triggering...' : 'Run Cron'}
               </button>
             )}
          </div>
        </div>

        {/* -------------------- Trigger Message notification -------------------- */}
        {triggerMessage && (
          <div className={`flex items-center gap-2 p-3.5 rounded-lg text-xs mb-6 ${triggerMessage.startsWith('Error') ? 'bg-red-950/30 border border-red-900/50 text-red-400' : 'bg-emerald-950/30 border border-emerald-900/50 text-emerald-400'}`}>
            <LuInfo size={14} className="shrink-0" />
            <span>{triggerMessage}</span>
          </div>
        )}

        {/* -------------------- Referral Code Copy Panel -------------------- */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-zinc-850 rounded-lg border border-zinc-700/50">
              <LuUsers className="text-zinc-400" size={18} />
            </div>
            <div>
              <span className="text-xs text-zinc-400 block font-medium">Referral Code</span>
              <strong className="text-sm text-zinc-100 font-mono tracking-wider">{stats.referralCode}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-1 md:flex-initial w-full md:w-[380px] bg-zinc-950 py-2 px-3 rounded-lg border border-zinc-800">
            <span className="text-xs text-zinc-400 truncate flex-1">
              {typeof window !== 'undefined' ? `${window.location.origin}/register?ref=${stats.referralCode}` : ''}
            </span>
            <button 
              onClick={copyReferralLink} 
              className={`bg-transparent border-none ${copied ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'} cursor-pointer flex items-center justify-center shrink-0 p-1`} 
              title="Copy Referral Link"
            >
              {copied ? <LuCheck size={14} /> : <LuCopy size={14} />}
            </button>
          </div>
        </div>

        {/* -------------------- Overview Stats Cards -------------------- */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-all duration-200 shadow-sm relative overflow-hidden">
            <div className="text-xs font-semibold text-zinc-400 mb-1">Total Investments</div>
            <div className="text-2xl font-bold text-zinc-100 tracking-tight">₹{stats.totalInvestments?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}</div>
            <div className="text-xs text-zinc-500 mt-1.5">{stats.activeInvestmentsCount} active plans</div>
          </div>
          
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-all duration-200 shadow-sm relative overflow-hidden">
            <div className="text-xs font-semibold text-zinc-400 mb-1">Wallet Balance</div>
            <div className="text-2xl font-bold text-zinc-100 tracking-tight">₹{stats.walletBalance?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}</div>
            <div className="text-xs text-zinc-500 mt-1.5">Available to invest</div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-all duration-200 shadow-sm relative overflow-hidden">
            <div className="text-xs font-semibold text-zinc-400 mb-1">Daily ROI Rate</div>
            <div className="text-2xl font-bold text-indigo-400 tracking-tight">
              ₹{currentDailyRoi?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
            </div>
            <div className="text-xs text-zinc-500 mt-1.5">Est. yield per day</div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-all duration-200 shadow-sm relative overflow-hidden">
            <div className="text-xs font-semibold text-zinc-400 mb-1">Total Rewards</div>
            <div className="text-2xl font-bold text-emerald-400 tracking-tight">
              ₹{(stats.totalRoiEarned + stats.totalLevelIncomeEarned)?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
            </div>
            <div className="text-xs text-zinc-500 mt-1.5">ROI: ₹{stats.totalRoiEarned?.toFixed(2)} | Ref: ₹{stats.totalLevelIncomeEarned?.toFixed(2)}</div>
          </div>
        </div>

        {/* -------------------- Chart Section -------------------- */}
        <EarningsChart roiHistory={history.roiHistory} referralIncome={history.referralIncome} />

        {/* -------------------- Main Dashboard Layout -------------------- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start mt-8">
          
          {/* -------------------- Transactions lists (Left Column) -------------------- */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex border-b border-zinc-800 gap-1 pb-1">
              <button 
                className={`py-2 px-4 text-xs font-bold transition-colors rounded-t-lg border-b-2 ${activeTab === 'investments' ? 'border-indigo-500 text-zinc-100 bg-zinc-900/40' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`} 
                onClick={() => setActiveTab('investments')}
              >
                Investments ({history.investments?.length || 0})
              </button>
              <button 
                className={`py-2 px-4 text-xs font-bold transition-colors rounded-t-lg border-b-2 ${activeTab === 'roi' ? 'border-indigo-500 text-zinc-100 bg-zinc-900/40' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`} 
                onClick={() => setActiveTab('roi')}
              >
                ROI History ({history.roiHistory?.length || 0})
              </button>
              <button 
                className={`py-2 px-4 text-xs font-bold transition-colors rounded-t-lg border-b-2 ${activeTab === 'referrals' ? 'border-indigo-500 text-zinc-100 bg-zinc-900/40' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`} 
                onClick={() => setActiveTab('referrals')}
              >
                Referral Income ({history.referralIncome?.length || 0})
              </button>
            </div>

            {/* -------------------- TAB: Investments -------------------- */}
            {activeTab === 'investments' && (
              <div className="overflow-x-auto bg-zinc-900 border border-zinc-800 rounded-xl shadow-sm animate-fade-in">
                {history.investments && history.investments.length > 0 ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 bg-zinc-950/40">
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Plan</th>
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Amount</th>
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Daily ROI</th>
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Dates</th>
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/40">
                      {history.investments.map((inv) => (
                        <tr key={inv._id} className="hover:bg-zinc-800/30 transition-colors">
                          <td className="py-3.5 px-4 font-medium text-zinc-200">{inv.planName}</td>
                          <td className="py-3.5 px-4 font-semibold text-zinc-100">₹{inv.amount.toLocaleString()}</td>
                          <td className="py-3.5 px-4 font-medium text-indigo-400">{inv.dailyRoiPercentage}%</td>
                          <td className="py-3.5 px-4 text-zinc-400">
                            <div className="flex items-center gap-1.5">
                              <LuCalendar size={12} className="text-zinc-500" />
                              <span>{new Date(inv.startDate).toLocaleDateString()} - {new Date(inv.endDate).toLocaleDateString()}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${inv.status === 'Active' ? 'bg-emerald-950/40 text-emerald-400' : 'bg-red-950/40 text-red-400'}`}>
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-zinc-400 text-sm">
                    No investments made yet. Click "Invest" to purchase a plan.
                  </div>
                )}
              </div>
            )}

            {/* -------------------- TAB: ROI History -------------------- */}
            {activeTab === 'roi' && (
              <div className="overflow-x-auto bg-zinc-900 border border-zinc-800 rounded-xl shadow-sm animate-fade-in">
                {history.roiHistory && history.roiHistory.length > 0 ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 bg-zinc-950/40">
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Plan Details</th>
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">ROI Received</th>
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Date Processed</th>
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/40">
                      {history.roiHistory.map((roi) => (
                        <tr key={roi._id} className="hover:bg-zinc-800/30 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-zinc-200 block">{roi.investment?.planName || 'Investment'}</span>
                            <span className="text-[10px] text-zinc-500 block mt-0.5">Principal: ₹{roi.investment?.amount || 0}</span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-indigo-400">+₹{roi.amount.toFixed(2)}</td>
                          <td className="py-3.5 px-4 text-zinc-400">
                            <div className="flex items-center gap-1.5">
                              <LuClock size={12} className="text-zinc-500" />
                              <span>{new Date(roi.date).toLocaleString()}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-950/40 text-emerald-400">
                              Paid
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-zinc-400 text-sm">
                    No daily ROI distributions logged yet.
                  </div>
                )}
              </div>
            )}

            {/* -------------------- TAB: Referral Income -------------------- */}
            {activeTab === 'referrals' && (
              <div className="overflow-x-auto bg-zinc-900 border border-zinc-800 rounded-xl shadow-sm animate-fade-in">
                {history.referralIncome && history.referralIncome.length > 0 ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 bg-zinc-950/40">
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Source User</th>
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Level</th>
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Referral Income</th>
                        <th className="py-3 px-4 font-semibold text-zinc-400 uppercase tracking-wider text-[10px]">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/40">
                      {history.referralIncome.map((inc) => (
                        <tr key={inc._id} className="hover:bg-zinc-800/30 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-zinc-200 block">{inc.sourceUser?.fullName || 'Anonymous'}</span>
                            <span className="text-[10px] text-zinc-500 block mt-0.5">{inc.sourceUser?.email || ''}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-950/40 text-indigo-400">
                              Level {inc.level}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-emerald-400">+₹{inc.amount.toFixed(2)}</td>
                          <td className="py-3.5 px-4 text-zinc-400">
                            <div className="flex items-center gap-1.5">
                              <LuClock size={12} className="text-zinc-500" />
                              <span>{new Date(inc.date).toLocaleString()}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-zinc-400 text-sm">
                    No level income commission received yet.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* -------------------- Referral tree panel (Right Column) -------------------- */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2 border-b border-zinc-800 pb-1 mb-6 h-[37px]">
              <LuUsers size={14} className="text-zinc-500" />
              <span className="text-xs font-bold text-zinc-100">Referral Network Tree</span>
            </div>
            <ReferralTree />
          </div>

        </div>

        {/* -------------------- MODAL: Deposit Funds -------------------- */}
        {showDepositModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setShowDepositModal(false)}>
            <div className="w-full max-w-[400px] bg-zinc-900 border border-zinc-800 rounded-xl p-6 shadow-xl relative animate-fade-in" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-base font-bold text-zinc-100">Deposit Test Funds</h3>
                <button className="text-zinc-500 hover:text-zinc-300 text-sm bg-transparent border-none cursor-pointer p-1" onClick={() => setShowDepositModal(false)}>✕</button>
              </div>
              
              {modalError && (
                <div className="flex items-center gap-2 p-3 bg-red-950/30 border border-red-900/50 rounded-lg text-red-400 text-xs mb-4">
                  <LuInfo size={14} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <form onSubmit={handleDepositSubmit}>
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Deposit Amount (INR)</label>
                  <input
                    type="number"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 font-sans text-sm outline-none focus:border-indigo-500 transition-colors"
                    placeholder="Enter amount (e.g. 5000)"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    min="1"
                    required
                  />
                  <span className="text-[10px] text-zinc-500 mt-1.5 block">
                    * Simulates immediate wallet funding for developer validation.
                  </span>
                </div>

                <div className="flex gap-3 mt-6">
                  <button type="button" className="flex-1 inline-flex items-center justify-center py-2 px-4 text-xs font-semibold rounded-lg text-zinc-300 bg-zinc-800 border border-zinc-700 hover:bg-zinc-750 transition-colors cursor-pointer" onClick={() => setShowDepositModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 inline-flex items-center justify-center py-2 px-4 text-xs font-semibold rounded-lg text-zinc-100 bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer" disabled={modalLoading}>
                    {modalLoading ? 'Depositing...' : 'Confirm'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* -------------------- MODAL: Create Investment -------------------- */}
        {showInvestModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setShowInvestModal(false)}>
            <div className="w-full max-w-[440px] bg-zinc-900 border border-zinc-800 rounded-xl p-6 shadow-xl relative animate-fade-in" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-base font-bold text-zinc-100">Create Investment Plan</h3>
                <button className="text-zinc-500 hover:text-zinc-300 text-sm bg-transparent border-none cursor-pointer p-1" onClick={() => setShowInvestModal(false)}>✕</button>
              </div>

              {modalError && (
                <div className="flex items-center gap-2 p-3 bg-red-950/30 border border-red-900/50 rounded-lg text-red-400 text-xs mb-4">
                  <LuInfo size={14} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <form onSubmit={handleInvestSubmit}>
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Select Plan Tier</label>
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    <div 
                      onClick={() => { setInvestPlan('Starter'); setInvestAmount('100'); }} 
                      className={`p-2.5 rounded-lg border text-center cursor-pointer transition-all duration-150 ${investPlan === 'Starter' ? 'border-indigo-500 bg-indigo-950/35 text-indigo-400' : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'}`}
                    >
                      <strong className="text-xs block">Starter</strong>
                      <span className="text-[10px] text-zinc-400">1.0% Daily</span>
                      <span className="text-[9px] text-zinc-500 block mt-0.5">₹100-999</span>
                    </div>
                    <div 
                      onClick={() => { setInvestPlan('Premium'); setInvestAmount('1000'); }} 
                      className={`p-2.5 rounded-lg border text-center cursor-pointer transition-all duration-150 ${investPlan === 'Premium' ? 'border-indigo-500 bg-indigo-950/35 text-indigo-400' : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'}`}
                    >
                      <strong className="text-xs block">Premium</strong>
                      <span className="text-[10px] text-zinc-400">1.5% Daily</span>
                      <span className="text-[9px] text-zinc-500 block mt-0.5">₹1k-5k</span>
                    </div>
                    <div 
                      onClick={() => { setInvestPlan('Enterprise'); setInvestAmount('5000'); }} 
                      className={`p-2.5 rounded-lg border text-center cursor-pointer transition-all duration-150 ${investPlan === 'Enterprise' ? 'border-indigo-500 bg-indigo-950/35 text-indigo-400' : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'}`}
                    >
                      <strong className="text-xs block">Enterprise</strong>
                      <span className="text-[10px] text-zinc-400">2.0% Daily</span>
                      <span className="text-[9px] text-zinc-500 block mt-0.5">₹5k+</span>
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Investment Amount (INR)</label>
                  <input
                    type="number"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-zinc-100 font-sans text-sm outline-none focus:border-indigo-500 transition-colors"
                    placeholder="Enter amount"
                    value={investAmount}
                    onChange={(e) => setInvestAmount(e.target.value)}
                    required
                  />
                  <span className="text-[10px] text-zinc-500 mt-1.5 block">
                    Available: <strong className="text-zinc-300">₹{stats.walletBalance?.toFixed(2)}</strong>
                  </span>
                </div>

                <div className="flex gap-3 mt-6">
                  <button type="button" className="flex-1 inline-flex items-center justify-center py-2 px-4 text-xs font-semibold rounded-lg text-zinc-300 bg-zinc-800 border border-zinc-700 hover:bg-zinc-750 transition-colors cursor-pointer" onClick={() => setShowInvestModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 inline-flex items-center justify-center py-2 px-4 text-xs font-semibold rounded-lg text-zinc-100 bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer" disabled={modalLoading}>
                    {modalLoading ? 'Investing...' : 'Confirm'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
