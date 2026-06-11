import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, 
  ArrowRight,
  ShieldCheck,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import api from '../services/api';

interface Prediction {
  id: number;
  forecast_date: string;
  category: string;
  predicted_amount: number;
  lower_bound: number;
  upper_bound: number;
}

export const Forecast: React.FC = () => {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchForecast = async () => {
    setLoading(true);
    try {
      const res = await api.get('/forecast');
      setPredictions(res.data);
    } catch (err) {
      console.error('Failed to fetch forecasting estimates:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForecast();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center flex-col space-y-4">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p className="text-text-secondary text-sm">Running regression modeling on spending history...</p>
      </div>
    );
  }

  const totalForecast = predictions.find(p => p.category === 'Total');
  const savingsForecast = predictions.find(p => p.category === 'Savings');
  const catPredictions = predictions.filter(p => p.category !== 'Total' && p.category !== 'Savings');

  const hasPredictions = predictions.length > 0;

  if (!hasPredictions) {
    return (
      <div className="glass-panel border border-cardBorder rounded-3xl p-10 max-w-2xl mx-auto text-center space-y-6 mt-12 shadow-2xl">
        <AlertCircle className="text-text-muted mx-auto" size={48} />
        <h2 className="text-3xl font-extrabold tracking-tight text-gradient">Forecasting Model Dormant</h2>
        <p className="text-text-secondary text-base max-w-md mx-auto">
          We need historical statement transactions (ideally across 2 or more months) to fit OLS regression lines and project future spending.
        </p>
        <Link to="/upload" className="inline-flex items-center space-x-2 bg-primary hover:bg-primary-dark text-white px-6 py-3.5 rounded-xl font-bold transition-all">
          <span>Injest Statement Now</span>
          <ArrowRight size={18} />
        </Link>
      </div>
    );
  }

  // Formatting date for display (e.g. July 2026)
  const targetDateStr = totalForecast 
    ? new Date(totalForecast.forecast_date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Next Month';

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 bg-accent-violet/10 border border-accent-violet/25 rounded-full px-3 py-1 text-xs text-accent-violet font-semibold mb-2">
            <Sparkles size={12} />
            <span>ML Predictive Engine Active</span>
          </div>
          <h1 className="text-3xl font-extrabold text-gradient">Expense & Budget Forecasting</h1>
          <p className="text-text-secondary text-sm">Time-series forecasting and linear regression models for {targetDateStr}</p>
        </div>
      </div>

      {/* Forecast Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Total Spending Projection */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between h-48">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-text-secondary">Projected Spending ({targetDateStr})</span>
              <span className="text-[10px] bg-white/5 border border-cardBorder text-text-muted px-2.5 py-1 rounded-full uppercase font-bold">Linear Trend</span>
            </div>
            <p className="text-4xl font-extrabold text-text-primary mt-4">
              ₹{totalForecast?.predicted_amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}
            </p>
          </div>
          <div className="border-t border-cardBorder pt-3 flex justify-between items-center text-xs text-text-secondary">
            <span>Confidence Range (80% CI):</span>
            <span className="font-semibold text-text-primary">
              ₹{totalForecast?.lower_bound.toLocaleString('en-IN', {maximumFractionDigits: 0})} - ₹{totalForecast?.upper_bound.toLocaleString('en-IN', {maximumFractionDigits: 0})}
            </span>
          </div>
        </div>

        {/* Savings & Cash Flow Projection */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl relative overflow-hidden flex flex-col justify-between h-48">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-text-secondary">Projected Net Surplus / Savings</span>
              <span className="text-[10px] bg-white/5 border border-cardBorder text-text-muted px-2.5 py-1 rounded-full uppercase font-bold">Liquid Reserves</span>
            </div>
            <p className={`text-4xl font-extrabold mt-4 ${savingsForecast && savingsForecast.predicted_amount >= 0 ? 'text-accent-emerald' : 'text-accent-rose'}`}>
              ₹{savingsForecast?.predicted_amount.toLocaleString('en-IN', {minimumFractionDigits: 2})}
            </p>
          </div>
          <div className="border-t border-cardBorder pt-3 flex justify-between items-center text-xs text-text-secondary">
            <span>Confidence Range:</span>
            <span className="font-semibold text-text-primary">
              ₹{savingsForecast?.lower_bound.toLocaleString('en-IN', {maximumFractionDigits: 0})} - ₹{savingsForecast?.upper_bound.toLocaleString('en-IN', {maximumFractionDigits: 0})}
            </span>
          </div>
        </div>
      </div>

      {/* Category Forecasting Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Category Projection Chart */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl lg:col-span-2 space-y-6">
          <div>
            <h3 className="text-lg font-bold">Predicted Category-wise Outflow</h3>
            <p className="text-xs text-text-secondary">Estimated spending thresholds per category</p>
          </div>

          <div className="h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={catPredictions}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 10, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" horizontal={false} />
                <XAxis type="number" stroke="#6B7280" tickLine={false} tick={{ fontSize: 11 }} />
                <YAxis dataKey="category" type="category" stroke="#6B7280" tickLine={false} tick={{ fontSize: 11 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '12px' }}
                  formatter={(value: any, name: any) => [`₹${Number(value).toLocaleString()}`, name === 'predicted_amount' ? 'Forecasted' : name]}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="lower_bound" fill="rgba(59, 130, 246, 0.2)" name="Lower Limit" radius={[0, 4, 4, 0]} />
                <Bar dataKey="predicted_amount" fill="#8B5CF6" name="Expected Estimate" radius={[0, 4, 4, 0]} />
                <Bar dataKey="upper_bound" fill="rgba(244, 63, 94, 0.2)" name="Upper Limit" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Advisor & Stats checklist */}
        <div className="space-y-6">
          <div className="glass-panel border border-cardBorder p-6 rounded-2xl space-y-4">
            <div className="flex items-center space-x-2 text-primary">
              <ShieldCheck size={20} />
              <h3 className="font-bold text-text-primary">Reliability Score</h3>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              We fit linear regression lines with standard error confidence bounds on top of daily transaction velocity.
            </p>
            <div className="space-y-3 pt-2">
              <div className="bg-white/5 border border-cardBorder p-3 rounded-xl flex items-center justify-between text-xs">
                <span className="text-text-secondary">Regression Algorithm</span>
                <span className="font-semibold text-accent-cyan">Ordinary Least Squares</span>
              </div>
              <div className="bg-white/5 border border-cardBorder p-3 rounded-xl flex items-center justify-between text-xs">
                <span className="text-text-secondary">Historical Baseline</span>
                <span className="font-semibold text-text-primary">4 Months</span>
              </div>
              <div className="bg-white/5 border border-cardBorder p-3 rounded-xl flex items-center justify-between text-xs">
                <span className="text-text-secondary">Forecasting Interval</span>
                <span className="font-semibold text-text-primary">1 Month Ahead</span>
              </div>
            </div>
          </div>

          <div className="glass-panel border border-cardBorder p-6 rounded-2xl bg-gradient-to-tr from-accent-violet/10 to-primary/5 space-y-4">
            <div className="flex items-center space-x-2 text-accent-violet">
              <Sparkles size={18} />
              <h4 className="font-bold text-sm text-text-primary">Advisor Recommendation</h4>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              Based on the forecasts, your spending is trending upwards in <span className="font-semibold text-text-primary">Utilities</span>. Setting a budget cap of ₹{((totalForecast?.predicted_amount || 0) * 0.9).toLocaleString('en-IN', {maximumFractionDigits: 0})} (10% lower) will secure your savings goals.
            </p>
            <Link to="/insights" className="inline-flex items-center text-xs text-primary font-semibold hover:underline">
              <span>View detailed AI advice</span>
              <ArrowRight size={12} className="ml-1" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Forecast;
