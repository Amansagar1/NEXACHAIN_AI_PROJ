'use client';

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LuGitBranch, LuUser, LuChevronRight, LuChevronDown, LuAward, LuInfo } from 'react-icons/lu';

const TreeNode = ({ node }) => {
  const [isOpen, setIsOpen] = useState(true);

  if (!node) return null;

  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className={`pl-4 ml-1.5 mt-2 transition-all animate-fade-in ${hasChildren ? 'border-l border-dashed border-zinc-800' : 'border-l-0'}`}>
      <div className="flex items-center gap-2 py-1 px-1.5 hover:bg-zinc-800/40 rounded-md cursor-pointer select-none" onClick={() => setIsOpen(!isOpen)}>
        {hasChildren ? (
          isOpen ? <LuChevronDown size={14} className="text-zinc-500 shrink-0" /> : <LuChevronRight size={14} className="text-zinc-500 shrink-0" />
        ) : (
          <LuUser size={12} className="text-zinc-500 shrink-0" />
        )}
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5 flex-wrap">
            {node.fullName} {node.level > 0 && <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-indigo-950/40 text-indigo-400">Lvl {node.level}</span>}
          </span>
          <span className="text-[10px] text-zinc-500 truncate">
            {node.email} | Code: <strong className="text-indigo-400 font-mono">{node.referralCode}</strong>
          </span>
        </div>
      </div>
      
      {hasChildren && isOpen && (
        <div className="mt-1">
          {node.children.map((child) => (
            <TreeNode key={child._id} node={child} />
          ))}
        </div>
      )}
    </div>
  );
};

const ReferralTree = () => {
  const [treeData, setTreeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTree = async () => {
      try {
        const res = await axios.get('/api/referrals/tree');
        if (res.data.success) {
          setTreeData(res.data.data);
        }
      } catch (err) {
        console.error('Error fetching tree:', err);
        setError('Failed to load referral tree.');
      } finally {
        setLoading(false);
      }
    };

    fetchTree();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="w-6 h-6 animate-spin rounded-full border-2 border-zinc-800 border-t-indigo-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 p-3 bg-red-950/30 border border-red-900/50 rounded-lg text-red-400 text-xs">
        <LuInfo size={14} className="shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  if (!treeData || (treeData.children && treeData.children.length === 0)) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 flex flex-col items-center justify-center text-center">
        <LuGitBranch size={32} className="mb-2 text-zinc-500 opacity-50" />
        <p className="text-xs text-zinc-400 max-w-[200px]">No referrals found. Share your referral link to build your tree!</p>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 shadow-sm max-h-[450px] overflow-y-auto">
      <div className="mb-4 text-xs text-zinc-400 flex items-center gap-1.5">
        <LuAward size={14} className="text-indigo-400" />
        <span>Your referral network (Up to 3 levels deep)</span>
      </div>
      <div className="space-y-1">
        {treeData.children.map((child) => (
          <TreeNode key={child._id} node={child} />
        ))}
      </div>
    </div>
  );
};

export default ReferralTree;
