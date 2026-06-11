import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  FolderHeart, 
  Sparkles, 
  ArrowRight,
  UploadCloud,
  Loader2,
  Receipt
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend,
  PieChart, Pie, Cell,
  LineChart, Line
} from 'recharts';
import api from '../services/api';

interface SummaryData {
  monthly_spending: number;
  monthly_income: number;
  savings: number;
  savings_rate: number;
  top_expense_category: string;
  average_transaction_value: number;
}

interface ChartData {
  spending_trend: Array<{ date: string; amount: number }>;
  income_vs_expense: Array<{ month: string; income: number; expense: number }>;
  category_breakdown: Array<{ category: string; amount: number; percentage: number; color: string }>;
  monthly_comparison: Array<{ month: string; amount: number }>;
  cash_flow_trend: Array<{ date: string; balance: number }>;
  top_merchants: Array<{ merchant: string; amount: number; count: number }>;
}

export const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [charts, setCharts] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [sumRes, chartRes] = await Promise.all([
        api.get('/dashboard/summary'),
        api.get('/dashboard/charts')
      ]);
      setSummary(sumRes.data);
      setCharts(chartRes.data);
    } catch (err) {
      console.error('Failed to fetch dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center flex-col space-y-4">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p className="text-text-secondary text-sm">Analyzing transaction data and preparing dashboards...</p>
      </div>
    );
  }

  // If no transactions have been uploaded
  const hasData = charts && charts.spending_trend.length > 0;
  if (!hasData) {
    return (
      <div className="glass-panel border border-cardBorder rounded-3xl p-10 max-w-2xl mx-auto text-center space-y-8 mt-12 shadow-2xl">
        <div className="p-4 bg-primary/10 rounded-2xl w-fit mx-auto border border-primary/20 animate-bounce">
          <UploadCloud className="text-primary" size={48} />
        </div>
        
        <div className="space-y-3">
          <h2 className="text-3xl font-extrabold tracking-tight text-gradient">No Financial Records Found</h2>
          <p className="text-text-secondary text-base max-w-md mx-auto">
            Upload your bank statements (SBI, HDFC, ICICI, Axis Bank) as a CSV file to generate charts, detect spending patterns, and forecast cash flow.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/upload" className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-primary hover:bg-primary-dark text-white px-6 py-3.5 rounded-xl font-bold transition-all duration-200">
            <span>Upload Statement</span>
            <ArrowRight size={18} />
          </Link>
          <a href="/api/v1/auth/me" onClick={async (e) => {
            // Trigger automatic seed loading
            e.preventDefault();
            setLoading(true);
            try {
              // We can hit a custom script or login with demo
              // For simplicity, just reload the page and tell user to login to Demo
              window.location.href = '/login?demo=true';
            } catch (err) {}
          }} className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-white/5 hover:bg-white/10 border border-cardBorder px-6 py-3.5 rounded-xl font-bold transition-all duration-200">
            <Sparkles size={16} className="text-accent-cyan" />
            <span>Load Demo Seed Data</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gradient">Financial Command Center</h1>
          <p className="text-text-secondary text-sm">Real-time bank statement analytics and intelligence overview</p>
        </div>
        <Link to="/upload" className="inline-flex items-center space-x-2 bg-white/5 hover:bg-white/10 border border-cardBorder px-5 py-3 rounded-xl text-sm font-semibold transition-all">
          <UploadCloud size={16} className="text-primary" />
          <span>Import New Statement</span>
        </Link>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Monthly Spending */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between h-36">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-text-secondary">Monthly Spending</span>
            <div className="p-2 bg-accent-rose/10 rounded-lg text-accent-rose">
              <TrendingDown size={18} />
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold text-text-primary">₹{summary?.monthly_spending.toLocaleString('en-IN', {minimumFractionDigits: 2})}</p>
            <p className="text-xs text-text-muted mt-1">Total debits in the active month</p>
          </div>
        </div>

        {/* Monthly Income */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between h-36">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-text-secondary">Monthly Income</span>
            <div className="p-2 bg-accent-emerald/10 rounded-lg text-accent-emerald">
              <TrendingUp size={18} />
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold text-text-primary">₹{summary?.monthly_income.toLocaleString('en-IN', {minimumFractionDigits: 2})}</p>
            <p className="text-xs text-text-muted mt-1">Total credits in the active month</p>
          </div>
        </div>

        {/* Savings */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between h-36">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-text-secondary">Savings & Investment</span>
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <Wallet size={18} />
            </div>
          </div>
          <div>
            <p className={`text-2xl font-bold ${summary && summary.savings >= 0 ? 'text-accent-emerald' : 'text-accent-rose'}`}>
              ₹{summary?.savings.toLocaleString('en-IN', {minimumFractionDigits: 2})}
            </p>
            <p className="text-xs text-text-muted mt-1">
              Net surplus (Savings Rate: <span className="font-semibold">{summary?.savings_rate.toFixed(1)}%</span>)
            </p>
          </div>
        </div>

        {/* Top Expense Category */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between h-36">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-text-secondary">Top Expense Category</span>
            <div className="p-2 bg-accent-violet/10 rounded-lg text-accent-violet">
              <FolderHeart size={18} />
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold text-gradient">{summary?.top_expense_category}</p>
            <p className="text-xs text-text-muted mt-1">Category with highest spending share</p>
          </div>
        </div>

        {/* Average Transaction */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between h-36">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-text-secondary">Avg. Transaction Value</span>
            <div className="p-2 bg-accent-cyan/10 rounded-lg text-accent-cyan">
              <Receipt size={18} />
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold text-text-primary">₹{summary?.average_transaction_value.toLocaleString('en-IN', {minimumFractionDigits: 2})}</p>
            <p className="text-xs text-text-muted mt-1">Average value per debit order</p>
          </div>
        </div>

        {/* AI Insight banner */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl relative overflow-hidden flex items-center justify-between h-36 bg-gradient-to-r from-primary/10 to-accent-violet/5 hover:border-primary/30 transition-colors">
          <div className="space-y-1 pr-4">
            <div className="flex items-center space-x-2 text-primary">
              <Sparkles size={16} />
              <span className="text-xs font-bold uppercase tracking-wider">AI Insight Engine</span>
            </div>
            <p className="text-sm text-text-primary font-medium line-clamp-2">
              Generate actionable savings, anomaly warnings, and budget alerts dynamically.
            </p>
          </div>
          <Link to="/insights" className="p-3 bg-primary/20 hover:bg-primary/30 text-primary rounded-xl transition-all">
            <ArrowRight size={20} />
          </Link>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Spending Trend (Area) */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl lg:col-span-2 space-y-6">
          <div>
            <h3 className="text-lg font-bold">Daily Spending Trend</h3>
            <p className="text-xs text-text-secondary">Fluctuation of transaction debit sums throughout the month</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts?.spending_trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                <XAxis dataKey="date" stroke="#6B7280" tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis stroke="#6B7280" tickLine={false} tick={{ fontSize: 11 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '12px' }}
                  labelStyle={{ color: '#9CA3AF', fontWeight: 'bold' }}
                  itemStyle={{ color: '#3B82F6' }}
                />
                <Area type="monotone" dataKey="amount" stroke="#3B82F6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSpend)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown (Donut) */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl flex flex-col justify-between space-y-6">
          <div>
            <h3 className="text-lg font-bold">Category Distribution</h3>
            <p className="text-xs text-text-secondary">Proportional breakdown of monthly expenditures</p>
          </div>
          <div className="h-48 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts?.category_breakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="amount"
                  nameKey="category"
                >
                  {charts?.category_breakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '12px' }}
                  formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Amount']}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute text-center">
              <span className="text-xs text-text-secondary">Expenses</span>
              <p className="text-lg font-extrabold text-text-primary">
                ₹{summary?.monthly_spending.toLocaleString('en-IN', {maximumFractionDigits: 0})}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {charts?.category_breakdown.slice(0, 4).map((entry, index) => (
              <div key={index} className="flex items-center space-x-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
                <span className="text-text-secondary truncate">{entry.category} ({entry.percentage}%)</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Income vs Expense (Bar) */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl space-y-6">
          <div>
            <h3 className="text-lg font-bold">Income vs Expense</h3>
            <p className="text-xs text-text-secondary">Historical comparison of monthly inflows and outflows</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.income_vs_expense} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                <XAxis dataKey="month" stroke="#6B7280" tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis stroke="#6B7280" tickLine={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '12px' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="expense" fill="#8B5CF6" radius={[4, 4, 0, 0]} name="Expense" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Cash Flow Balance Trend (Line) */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl space-y-6">
          <div>
            <h3 className="text-lg font-bold">Liquid Net Value</h3>
            <p className="text-xs text-text-secondary">Bank balance progression during the active month</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts?.cash_flow_trend} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                <XAxis dataKey="date" stroke="#6B7280" tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis stroke="#6B7280" tickLine={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '12px' }} />
                <Line type="monotone" dataKey="balance" stroke="#06B6D4" strokeWidth={2} dot={false} name="Balance" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Merchants Card */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-lg font-bold">Top Outlets</h3>
            <p className="text-xs text-text-secondary">Merchants receiving the highest share of your cash</p>
          </div>
          <div className="divide-y divide-cardBorder flex-1 overflow-y-auto pr-1">
            {charts?.top_merchants.map((item, index) => (
              <div key={index} className="py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold text-text-primary">{item.merchant}</p>
                  <p className="text-xs text-text-secondary">{item.count} transactions</p>
                </div>
                <p className="font-bold text-text-primary">₹{item.amount.toLocaleString('en-IN')}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
export default Dashboard;
