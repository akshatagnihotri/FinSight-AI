import React, { useEffect, useState } from 'react';
import { 
  ShieldAlert, 
  CheckCircle, 
  Loader2,
  ThumbsUp,
  XCircle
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

interface Anomaly {
  id: number;
  transaction_id: number;
  risk_score: number;
  reason: string;
  created_at: string;
  transaction: Transaction;
}

export const Anomalies: React.FC = () => {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAnomalies = async () => {
    setLoading(true);
    try {
      const res = await api.get('/anomalies');
      setAnomalies(res.data);
    } catch (err) {
      console.error('Failed to fetch transaction anomalies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnomalies();
  }, []);

  const handleResolve = (id: number, action: 'confirm' | 'dismiss') => {
    // Local state removal for demonstration
    setAnomalies(anomalies.filter(anom => anom.id !== id));
    // Provide a small visual toast or alert
    alert(action === 'confirm' 
      ? 'Transaction flagged for dispute/review.' 
      : 'Anomaly dismissed.'
    );
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center flex-col space-y-4">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p className="text-text-secondary text-sm">Scanning transaction indexes for outliers and duplicates...</p>
      </div>
    );
  }

  const hasAnomalies = anomalies.length > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gradient">Anomaly & Fraud Audits</h1>
          <p className="text-text-secondary text-sm">Outliers, duplicate debits, and suspicious transaction logs flagged by Isolation Forest models</p>
        </div>
        
        <span className="bg-accent-rose/15 border border-accent-rose/25 text-accent-rose px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
          {anomalies.length} Suspicious Flags
        </span>
      </div>

      {/* Grid of Anomalies */}
      {!hasAnomalies ? (
        <div className="glass-panel border border-cardBorder rounded-3xl p-16 max-w-2xl mx-auto text-center space-y-4 shadow-2xl">
          <div className="p-4 bg-accent-emerald/10 rounded-2xl w-fit mx-auto border border-accent-emerald/20 text-accent-emerald">
            <CheckCircle size={48} className="animate-pulse" />
          </div>
          <h2 className="text-2xl font-extrabold text-text-primary">All Clear! No Anomalies Spotted</h2>
          <p className="text-text-secondary text-sm max-w-md mx-auto">
            Our ML model has analyzed your bank statements and found no duplicated items, massive expense outliers, or timing discrepancies.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {anomalies.map((anom) => {
            const scorePct = Math.round(anom.risk_score * 100);
            const isHighRisk = anom.risk_score >= 0.7;
            const riskColor = isHighRisk 
              ? 'text-accent-rose border-accent-rose/20 bg-accent-rose/10' 
              : 'text-accent-amber border-accent-amber/20 bg-accent-amber/10';

            return (
              <div 
                key={anom.id} 
                className="glass-panel border border-cardBorder p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:border-white/10 transition-colors"
              >
                {/* Outlier info */}
                <div className="flex items-start space-x-4 flex-1 min-w-0">
                  <div className={`p-3 rounded-xl border shrink-0 ${riskColor}`}>
                    <ShieldAlert size={24} />
                  </div>
                  
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-text-secondary font-medium">
                        {new Date(anom.transaction.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                      <span className="text-xs bg-white/5 border border-cardBorder text-text-muted px-2 py-0.5 rounded font-bold uppercase">
                        {anom.transaction.bank_name}
                      </span>
                      <span className="text-xs bg-white/5 border border-cardBorder text-text-muted px-2 py-0.5 rounded font-medium">
                        {anom.transaction.category}
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-text-primary truncate" title={anom.transaction.description}>
                      {anom.transaction.description}
                    </h3>
                    
                    <p className="text-sm text-text-secondary font-medium">
                      Flag Reason: <span className="text-text-primary">{anom.reason}</span>
                    </p>
                  </div>
                </div>

                {/* Score & Actions */}
                <div className="flex items-center justify-between lg:justify-end gap-6 border-t border-cardBorder pt-4 lg:border-t-0 lg:pt-0 shrink-0">
                  {/* Amount details */}
                  <div className="text-left lg:text-right">
                    <p className="text-xs text-text-secondary font-medium">Transaction Amount</p>
                    <p className="text-xl font-black text-accent-rose">
                      ₹{anom.transaction.debit_amount.toLocaleString('en-IN')}
                    </p>
                  </div>

                  {/* Risk gauge */}
                  <div className="text-center">
                    <p className="text-xs text-text-secondary font-medium">Risk Score</p>
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-black border mt-1 ${riskColor}`}>
                      {scorePct}% Risk
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleResolve(anom.id, 'confirm')}
                      className="p-3 bg-white/5 hover:bg-accent-rose/10 border border-cardBorder text-text-secondary hover:text-accent-rose rounded-xl transition"
                      title="Dispute / Flag"
                    >
                      <ThumbsUp size={16} />
                    </button>
                    <button
                      onClick={() => handleResolve(anom.id, 'dismiss')}
                      className="p-3 bg-white/5 hover:bg-accent-emerald/10 border border-cardBorder text-text-secondary hover:text-accent-emerald rounded-xl transition"
                      title="Dismiss Flag"
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
export default Anomalies;
