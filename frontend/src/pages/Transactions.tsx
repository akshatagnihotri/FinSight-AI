import React, { useEffect, useState } from 'react';
import { 
  Search, 
  Trash2, 
  Download, 
  Edit3, 
  ChevronUp, 
  ChevronDown, 
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import api from '../services/api';

interface Transaction {
  id: number;
  date: string;
  description: string;
  debit_amount: number;
  credit_amount: number;
  balance: number;
  category: string;
  bank_name: string;
}

const CATEGORY_DETAILS: Record<string, { label: string; color: string }> = {
  Salary: { label: 'Salary & Income', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  Food: { label: 'Food & Dining', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  Shopping: { label: 'Shopping', color: 'bg-pink-500/10 text-pink-400 border-pink-500/20' },
  Utilities: { label: 'Bills & Utilities', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  Travel: { label: 'Travel & Transport', color: 'bg-violet-500/10 text-violet-400 border-violet-500/20' },
  Entertainment: { label: 'Entertainment', color: 'bg-red-500/10 text-red-400 border-red-500/20' },
  Healthcare: { label: 'Healthcare & Medical', color: 'bg-teal-500/10 text-teal-400 border-teal-500/20' },
  Investments: { label: 'Savings & Investments', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' },
  Education: { label: 'Education', color: 'bg-orange-500/10 text-orange-400 border-orange-500/20' },
  Miscellaneous: { label: 'Miscellaneous', color: 'bg-gray-500/10 text-gray-400 border-gray-500/20' },
};

export const Transactions: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [bank, setBank] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  const [activeEditingId, setActiveEditingId] = useState<number | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params: any = {
        sort_by: sortBy,
        sort_order: sortOrder,
        limit: 200 // Show up to 200 transactions
      };
      if (search) params.search = search;
      if (category) params.category = category;
      if (bank) params.bank_name = bank;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const res = await api.get('/transactions', { params });
      setTransactions(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [sortBy, sortOrder, category, bank, startDate, endDate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTransactions();
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this transaction? This will recalculate anomalies and forecasting.")) return;
    try {
      await api.delete(`/transactions/${id}`);
      setTransactions(transactions.filter(t => t.id !== id));
    } catch (err) {
      alert("Failed to delete transaction.");
    }
  };

  const handleOverrideCategory = async (id: number, newCategory: string) => {
    setUpdatingId(id);
    try {
      await api.put(`/transactions/${id}/category`, { category: newCategory });
      // Update transaction locally
      setTransactions(transactions.map(t => t.id === id ? { ...t, category: newCategory } : t));
      setActiveEditingId(null);
    } catch (err) {
      alert("Failed to update category.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportCSV = () => {
    if (transactions.length === 0) return;
    
    const headers = "Date,Description,Bank,Category,Debit Amount,Credit Amount,Balance\n";
    const rows = transactions.map(t => {
      return `"${t.date}","${t.description.replace(/"/g, '""')}","${t.bank_name}","${t.category}",${t.debit_amount},${t.credit_amount},${t.balance}`;
    }).join("\n");

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `finsight_transactions_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategory('');
    setBank('');
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gradient">Transaction Explorer</h1>
          <p className="text-text-secondary text-sm">Search, filter, and override category assignments manually</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <button 
            onClick={handleResetFilters}
            className="text-xs text-text-secondary hover:text-text-primary px-3 py-2 border border-cardBorder rounded-xl hover:bg-white/5 transition"
          >
            Clear Filters
          </button>
          
          <button
            onClick={handleExportCSV}
            disabled={transactions.length === 0}
            className="inline-flex items-center space-x-2 bg-primary hover:bg-primary-dark text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-50"
          >
            <Download size={16} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Advanced Filters Drawer */}
      <div className="glass-panel border border-cardBorder p-6 rounded-2xl">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Keyword Search */}
          <div className="relative">
            <Search className="absolute left-3 top-3.5 text-text-muted" size={18} />
            <input
              type="text"
              placeholder="Search description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/5 border border-cardBorder rounded-xl pl-10 pr-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary/50"
            />
          </div>

          {/* Category Filter */}
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full bg-background border border-cardBorder text-text-primary rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50"
          >
            <option value="">All Categories</option>
            {Object.keys(CATEGORY_DETAILS).map(cat => (
              <option key={cat} value={cat}>{CATEGORY_DETAILS[cat].label}</option>
            ))}
          </select>

          {/* Bank Filter */}
          <select
            value={bank}
            onChange={(e) => setBank(e.target.value)}
            className="w-full bg-background border border-cardBorder text-text-primary rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50"
          >
            <option value="">All Banks</option>
            <option value="HDFC">HDFC Bank</option>
            <option value="SBI">SBI</option>
            <option value="ICICI">ICICI Bank</option>
            <option value="Axis Bank">Axis Bank</option>
            <option value="Custom">Custom</option>
          </select>

          {/* Start Date */}
          <input
            type="date"
            placeholder="Start Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full bg-white/5 border border-cardBorder text-text-primary rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50"
          />

          {/* End Date */}
          <input
            type="date"
            placeholder="End Date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full bg-white/5 border border-cardBorder text-text-primary rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50"
          />
        </form>
      </div>

      {/* Transactions Table Card */}
      <div className="glass-panel border border-cardBorder rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-24 text-center flex flex-col items-center justify-center space-y-4">
              <RefreshCw className="animate-spin text-primary" size={32} />
              <p className="text-text-secondary text-sm">Filtering explorer index...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-24 text-center space-y-3">
              <AlertCircle className="text-text-muted mx-auto" size={40} />
              <h3 className="font-bold text-lg text-text-primary">No Transactions Found</h3>
              <p className="text-xs text-text-secondary">Try adjusting filters or import statements to expand search.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-cardBorder bg-white/2 text-xs text-text-secondary uppercase font-semibold">
                  <th onClick={() => handleSort('date')} className="px-6 py-4 cursor-pointer hover:text-text-primary select-none">
                    <div className="flex items-center space-x-1">
                      <span>Date</span>
                      {sortBy === 'date' && (sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                    </div>
                  </th>
                  <th onClick={() => handleSort('description')} className="px-6 py-4 cursor-pointer hover:text-text-primary select-none">
                    <div className="flex items-center space-x-1">
                      <span>Description</span>
                      {sortBy === 'description' && (sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                    </div>
                  </th>
                  <th className="px-6 py-4">Bank</th>
                  <th className="px-6 py-4">Category</th>
                  <th onClick={() => handleSort('debit_amount')} className="px-6 py-4 cursor-pointer hover:text-text-primary select-none text-right">
                    <div className="flex items-center justify-end space-x-1">
                      <span>Debit</span>
                      {sortBy === 'debit_amount' && (sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                    </div>
                  </th>
                  <th onClick={() => handleSort('credit_amount')} className="px-6 py-4 cursor-pointer hover:text-text-primary select-none text-right">
                    <div className="flex items-center justify-end space-x-1">
                      <span>Credit</span>
                      {sortBy === 'credit_amount' && (sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                    </div>
                  </th>
                  <th className="px-6 py-4 text-right">Balance</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cardBorder text-sm text-text-primary">
                {transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-white/2 transition duration-150">
                    <td className="px-6 py-4 whitespace-nowrap text-text-secondary font-medium">
                      {new Date(t.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4 font-semibold max-w-xs truncate" title={t.description}>
                      {t.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-text-secondary">
                      <span className="bg-white/5 px-2 py-1 rounded border border-cardBorder font-bold uppercase">{t.bank_name}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {activeEditingId === t.id ? (
                        <div className="flex items-center space-x-2">
                          <select
                            defaultValue={t.category}
                            onChange={(e) => handleOverrideCategory(t.id, e.target.value)}
                            disabled={updatingId === t.id}
                            className="bg-background border border-cardBorder text-xs text-text-primary rounded px-2 py-1 focus:outline-none focus:border-primary"
                          >
                            {Object.keys(CATEGORY_DETAILS).map(cat => (
                              <option key={cat} value={cat}>{CATEGORY_DETAILS[cat].label}</option>
                            ))}
                          </select>
                          <button 
                            onClick={() => setActiveEditingId(null)}
                            className="text-[10px] text-text-muted hover:underline"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2 group">
                          <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${
                            CATEGORY_DETAILS[t.category]?.color || 'bg-gray-500/15 text-gray-400 border-gray-500/20'
                          }`}>
                            {CATEGORY_DETAILS[t.category]?.label || t.category}
                          </span>
                          <button 
                            onClick={() => setActiveEditingId(t.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/5 rounded text-text-muted hover:text-text-primary transition"
                          >
                            <Edit3 size={12} />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap font-medium text-accent-rose">
                      {t.debit_amount > 0 ? `₹${t.debit_amount.toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap font-medium text-accent-emerald">
                      {t.credit_amount > 0 ? `₹${t.credit_amount.toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap font-bold text-text-primary">
                      ₹{t.balance.toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <button
                        onClick={() => handleDelete(t.id)}
                        className="p-2 hover:bg-accent-rose/10 rounded-lg text-text-muted hover:text-accent-rose transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
export default Transactions;
