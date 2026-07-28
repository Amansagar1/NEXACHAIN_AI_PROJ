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

  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState({ investments: [], roiHistory: [], referralIncome: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('investments');
  const [copied, setCopied] = useState(false);

  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [investAmount, setInvestAmount] = useState('');
  const [investPlan, setInvestPlan] = useState('Starter');
  const [modalError, setModalError] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  const [triggerLoading, setTriggerLoading] = useState(false);
  const [triggerMessage, setTriggerMessage] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const [overviewRes, historyRes] = await Promise.all([
        axios.get('/api/dashboard/overview'),
        axios.get('/api/dashboard/history')
      ]);

      if (overviewRes.data.success) {
        setStats(overviewRes.data.data);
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

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    } else if (user) {
      fetchData();
    }
  }, [user, authLoading, router, fetchData]);

  const copyReferralLink = () => {
    if (!user) return;
    const url = `${window.location.origin}/register?ref=${user.referralCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success('Referral link copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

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

  const handleInvestSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    if (!investAmount || isNaN(investAmount) || Number(investAmount) <= 0) {
      return setModalError('Please enter a valid amount');
    }
    setModalLoading(true);
    try {
      const res = await axios.post('/api/investments', { amount: Number(investAmount), planName: investPlan });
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

  const calculateCurrentDailyRoiRate = () => {
    if (!history.investments) return 0;
    return history.investments
      .filter(inv => inv.status === 'Active')
      .reduce((sum, inv) => sum + (inv.amount * (inv.dailyRoiPercentage / 100)), 0);
  };

  const currentDailyRoi = calculateCurrentDailyRoiRate();

  if (authLoading || loading || !stats || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-zinc-50">
        <div className="w-8 h-8 animate-spin rounded-full border-2 border-zinc-200 border-t-indigo-500"></div>
        <p className="text-zinc-400 text-xs font-medium">Loading dashboard...</p>
      </div>
    );
  }

  /* ---- shared style tokens ---- */
  const card = "bg-white border border-zinc-200 rounded-xl shadow-sm";
  const inputCls = "w-full bg-zinc-50 border border-zinc-200 rounded-lg py-2 px-3 text-zinc-900 font-sans text-sm outline-none focus:border-indigo-500 transition-colors";
  const labelCls = "block text-xs font-semibold text-zinc-500 mb-1.5";

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Dashboard Overview</h1>
            <p className="text-zinc-500 text-sm mt-0.5">Manage your investments and view referral network rewards.</p>
          </div>
          <div className="flex gap-2 flex-wrap w-full sm:w-auto">
            <button
              className="inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold rounded-lg text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer w-full sm:w-auto shadow-sm"
              onClick={() => setShowDepositModal(true)}
            >
              <LuWallet size={14} />
              Deposit
            </button>
            <button
              className="inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer w-full sm:w-auto shadow-sm"
              onClick={() => setShowInvestModal(true)}
            >
              <LuPlus size={14} />
              Invest
            </button>
            {showDebug && (
              <button
                className="inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-semibold rounded-lg text-white bg-emerald-600 hover:bg-emerald-500 transition-colors cursor-pointer w-full sm:w-auto shadow-sm"
                onClick={triggerManualRoi}
                disabled={triggerLoading}
              >
                <LuPlay size={14} />
                {triggerLoading ? 'Triggering...' : 'Run Cron'}
              </button>
            )}
          </div>
        </div>

        {/* Trigger message */}
        {triggerMessage && (
          <div className={`flex items-center gap-2 p-3.5 rounded-lg text-xs mb-6 ${triggerMessage.startsWith('Error') ? 'bg-red-50 border border-red-200 text-red-600' : 'bg-emerald-50 border border-emerald-200 text-emerald-700'}`}>
            <LuInfo size={14} className="shrink-0" />
            <span>{triggerMessage}</span>
          </div>
        )}

        {/* Referral code panel */}
        <div className={`${card} p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8`}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-zinc-50 rounded-lg border border-zinc-200">
              <LuUsers className="text-zinc-500" size={18} />
            </div>
            <div>
              <span className="text-xs text-zinc-500 block font-medium">Referral Code</span>
              <strong className="text-sm text-zinc-900 font-mono tracking-wider">{stats.referralCode}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-1 md:flex-initial w-full md:w-[380px] bg-zinc-50 py-2 px-3 rounded-lg border border-zinc-200">
            <span className="text-xs text-zinc-500 truncate flex-1">
              {typeof window !== 'undefined' ? `${window.location.origin}/register?ref=${stats.referralCode}` : ''}
            </span>
            <button
              onClick={copyReferralLink}
              className={`bg-transparent border-none ${copied ? 'text-emerald-600' : 'text-zinc-400 hover:text-zinc-700'} cursor-pointer flex items-center justify-center shrink-0 p-1`}
              title="Copy Referral Link"
            >
              {copied ? <LuCheck size={14} /> : <LuCopy size={14} />}
            </button>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className={`${card} p-5 hover:border-zinc-300 transition-all duration-200`}>
            <div className="text-xs font-semibold text-zinc-500 mb-1">Total Investments</div>
            <div className="text-2xl font-bold text-zinc-900 tracking-tight">₹{stats.totalInvestments?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}</div>
            <div className="text-xs text-zinc-400 mt-1.5">{stats.activeInvestmentsCount} active plans</div>
          </div>

          <div className={`${card} p-5 hover:border-zinc-300 transition-all duration-200`}>
            <div className="text-xs font-semibold text-zinc-500 mb-1">Wallet Balance</div>
            <div className="text-2xl font-bold text-zinc-900 tracking-tight">₹{stats.walletBalance?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}</div>
            <div className="text-xs text-zinc-400 mt-1.5">Available to invest</div>
          </div>

          <div className={`${card} p-5 hover:border-zinc-300 transition-all duration-200`}>
            <div className="text-xs font-semibold text-zinc-500 mb-1">Daily ROI Rate</div>
            <div className="text-2xl font-bold text-indigo-600 tracking-tight">
              ₹{currentDailyRoi?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
            </div>
            <div className="text-xs text-zinc-400 mt-1.5">Est. yield per day</div>
          </div>

          <div className={`${card} p-5 hover:border-zinc-300 transition-all duration-200`}>
            <div className="text-xs font-semibold text-zinc-500 mb-1">Total Rewards</div>
            <div className="text-2xl font-bold text-emerald-600 tracking-tight">
              ₹{(stats.totalRoiEarned + stats.totalLevelIncomeEarned)?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
            </div>
            <div className="text-xs text-zinc-400 mt-1.5">ROI: ₹{stats.totalRoiEarned?.toFixed(2)} | Ref: ₹{stats.totalLevelIncomeEarned?.toFixed(2)}</div>
          </div>
        </div>

        {/* Chart */}
        <EarningsChart roiHistory={history.roiHistory} referralIncome={history.referralIncome} />

        {/* Main layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start mt-8">

          {/* Transactions (Left) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex border-b border-zinc-200 gap-1 pb-1">
              <button
                className={`py-2 px-4 text-xs font-bold transition-colors rounded-t-lg border-b-2 ${activeTab === 'investments' ? 'border-indigo-500 text-indigo-600 bg-indigo-50/60' : 'border-transparent text-zinc-500 hover:text-zinc-800'}`}
                onClick={() => setActiveTab('investments')}
              >
                Investments ({history.investments?.length || 0})
              </button>
              <button
                className={`py-2 px-4 text-xs font-bold transition-colors rounded-t-lg border-b-2 ${activeTab === 'roi' ? 'border-indigo-500 text-indigo-600 bg-indigo-50/60' : 'border-transparent text-zinc-500 hover:text-zinc-800'}`}
                onClick={() => setActiveTab('roi')}
              >
                ROI History ({history.roiHistory?.length || 0})
              </button>
              <button
                className={`py-2 px-4 text-xs font-bold transition-colors rounded-t-lg border-b-2 ${activeTab === 'referrals' ? 'border-indigo-500 text-indigo-600 bg-indigo-50/60' : 'border-transparent text-zinc-500 hover:text-zinc-800'}`}
                onClick={() => setActiveTab('referrals')}
              >
                Referral Income ({history.referralIncome?.length || 0})
              </button>
            </div>

            {/* Investments tab */}
            {activeTab === 'investments' && (
              <div className={`overflow-x-auto ${card} animate-fade-in`}>
                {history.investments && history.investments.length > 0 ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-100 bg-zinc-50">
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Plan</th>
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Amount</th>
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Daily ROI</th>
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Dates</th>
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {history.investments.map((inv) => (
                        <tr key={inv._id} className="hover:bg-zinc-50 transition-colors">
                          <td className="py-3.5 px-4 font-medium text-zinc-800">{inv.planName}</td>
                          <td className="py-3.5 px-4 font-semibold text-zinc-900">₹{inv.amount.toLocaleString()}</td>
                          <td className="py-3.5 px-4 font-medium text-indigo-600">{inv.dailyRoiPercentage}%</td>
                          <td className="py-3.5 px-4 text-zinc-500">
                            <div className="flex items-center gap-1.5">
                              <LuCalendar size={12} className="text-zinc-400" />
                              <span>{new Date(inv.startDate).toLocaleDateString()} - {new Date(inv.endDate).toLocaleDateString()}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${inv.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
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

            {/* ROI History tab */}
            {activeTab === 'roi' && (
              <div className={`overflow-x-auto ${card} animate-fade-in`}>
                {history.roiHistory && history.roiHistory.length > 0 ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-100 bg-zinc-50">
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Plan Details</th>
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">ROI Received</th>
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Date Processed</th>
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {history.roiHistory.map((roi) => (
                        <tr key={roi._id} className="hover:bg-zinc-50 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-zinc-800 block">{roi.investment?.planName || 'Investment'}</span>
                            <span className="text-[10px] text-zinc-400 block mt-0.5">Principal: ₹{roi.investment?.amount || 0}</span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-indigo-600">+₹{roi.amount.toFixed(2)}</td>
                          <td className="py-3.5 px-4 text-zinc-500">
                            <div className="flex items-center gap-1.5">
                              <LuClock size={12} className="text-zinc-400" />
                              <span>{new Date(roi.date).toLocaleString()}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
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

            {/* Referral Income tab */}
            {activeTab === 'referrals' && (
              <div className={`overflow-x-auto ${card} animate-fade-in`}>
                {history.referralIncome && history.referralIncome.length > 0 ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-100 bg-zinc-50">
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Source User</th>
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Level</th>
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Referral Income</th>
                        <th className="py-3 px-4 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {history.referralIncome.map((inc) => (
                        <tr key={inc._id} className="hover:bg-zinc-50 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-zinc-800 block">{inc.sourceUser?.fullName || 'Anonymous'}</span>
                            <span className="text-[10px] text-zinc-400 block mt-0.5">{inc.sourceUser?.email || ''}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-600 border border-indigo-100">
                              Level {inc.level}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-emerald-600">+₹{inc.amount.toFixed(2)}</td>
                          <td className="py-3.5 px-4 text-zinc-500">
                            <div className="flex items-center gap-1.5">
                              <LuClock size={12} className="text-zinc-400" />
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

          {/* Referral tree (Right) */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2 border-b border-zinc-200 pb-1 mb-6 h-[37px]">
              <LuUsers size={14} className="text-zinc-400" />
              <span className="text-xs font-bold text-zinc-700">Referral Network Tree</span>
            </div>
            <ReferralTree />
          </div>
        </div>

        {/* MODAL: Deposit */}
        {showDepositModal && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setShowDepositModal(false)}>
            <div className={`w-full max-w-[400px] ${card} p-6 shadow-xl relative animate-fade-in`} onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-base font-bold text-zinc-900">Deposit Test Funds</h3>
                <button className="text-zinc-400 hover:text-zinc-700 text-sm bg-transparent border-none cursor-pointer p-1" onClick={() => setShowDepositModal(false)}>✕</button>
              </div>

              {modalError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs mb-4">
                  <LuInfo size={14} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <form onSubmit={handleDepositSubmit}>
                <div className="mb-4">
                  <label className={labelCls}>Deposit Amount (INR)</label>
                  <input type="number" className={inputCls} placeholder="Enter amount (e.g. 5000)" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} min="1" required />
                  <span className="text-[10px] text-zinc-400 mt-1.5 block">* Simulates immediate wallet funding for developer validation.</span>
                </div>
                <div className="flex gap-3 mt-6">
                  <button type="button" className="flex-1 inline-flex items-center justify-center py-2 px-4 text-xs font-semibold rounded-lg text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer" onClick={() => setShowDepositModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 inline-flex items-center justify-center py-2 px-4 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer" disabled={modalLoading}>
                    {modalLoading ? 'Depositing...' : 'Confirm'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: Invest */}
        {showInvestModal && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setShowInvestModal(false)}>
            <div className={`w-full max-w-[440px] ${card} p-6 shadow-xl relative animate-fade-in`} onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-base font-bold text-zinc-900">Create Investment Plan</h3>
                <button className="text-zinc-400 hover:text-zinc-700 text-sm bg-transparent border-none cursor-pointer p-1" onClick={() => setShowInvestModal(false)}>✕</button>
              </div>

              {modalError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs mb-4">
                  <LuInfo size={14} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <form onSubmit={handleInvestSubmit}>
                <div className="mb-4">
                  <label className={labelCls}>Select Plan Tier</label>
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {[
                      { name: 'Starter', roi: '1.0% Daily', range: '₹100-999', defaultAmt: '100' },
                      { name: 'Premium', roi: '1.5% Daily', range: '₹1k-5k', defaultAmt: '1000' },
                      { name: 'Enterprise', roi: '2.0% Daily', range: '₹5k+', defaultAmt: '5000' },
                    ].map((plan) => (
                      <div
                        key={plan.name}
                        onClick={() => { setInvestPlan(plan.name); setInvestAmount(plan.defaultAmt); }}
                        className={`p-2.5 rounded-lg border text-center cursor-pointer transition-all duration-150 ${investPlan === plan.name ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300'}`}
                      >
                        <strong className="text-xs block">{plan.name}</strong>
                        <span className="text-[10px] text-zinc-500">{plan.roi}</span>
                        <span className="text-[9px] text-zinc-400 block mt-0.5">{plan.range}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mb-4">
                  <label className={labelCls}>Investment Amount (INR)</label>
                  <input type="number" className={inputCls} placeholder="Enter amount" value={investAmount} onChange={(e) => setInvestAmount(e.target.value)} required />
                  <span className="text-[10px] text-zinc-400 mt-1.5 block">
                    Available: <strong className="text-zinc-700">₹{stats.walletBalance?.toFixed(2)}</strong>
                  </span>
                </div>
                <div className="flex gap-3 mt-6">
                  <button type="button" className="flex-1 inline-flex items-center justify-center py-2 px-4 text-xs font-semibold rounded-lg text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer" onClick={() => setShowInvestModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 inline-flex items-center justify-center py-2 px-4 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-500 transition-colors cursor-pointer" disabled={modalLoading}>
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
