import React, { useEffect, useState } from 'react';
import { 
  Lightbulb, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  Info,
  Loader2,
  ArrowRight
} from 'lucide-react';
import api from '../services/api';

interface Insight {
  id: number;
  type: string;
  content: string;
  severity: string;
  created_at: string;
}

export const Insights: React.FC = () => {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchInsights = async () => {
    setLoading(true);
    try {
      const res = await api.get('/insights');
      setInsights(res.data);
    } catch (err) {
      console.error('Failed to fetch AI insights:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center flex-col space-y-4">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p className="text-text-secondary text-sm">Reviewing budgeting structures and compiling savings recommendations...</p>
      </div>
    );
  }

  const hasInsights = insights.length > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 bg-primary/10 border border-primary/20 rounded-full px-3 py-1 text-xs text-primary font-semibold mb-2">
            <Sparkles size={12} />
            <span>AI Advisor Engine Active</span>
          </div>
          <h1 className="text-3xl font-extrabold text-gradient">AI Financial Recommendations</h1>
          <p className="text-text-secondary text-sm">Personalized insights, spending spikes, and saving metrics based on statements</p>
        </div>
      </div>

      {/* Grid of Recommendations */}
      {!hasInsights ? (
        <div className="glass-panel border border-cardBorder rounded-3xl p-16 max-w-2xl mx-auto text-center space-y-4 shadow-2xl">
          <Info className="text-text-muted mx-auto" size={48} />
          <h2 className="text-2xl font-extrabold text-text-primary">No Advisor Bulletins Generated</h2>
          <p className="text-text-secondary text-sm max-w-md mx-auto">
            Upload statement files to allow the rule-based advisor engine to audit category percentages and compare trends.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {insights.map((ins) => {
            // Pick styles based on severity
            let severityBorder = "border-cardBorder";
            let severityGlow = "hover:border-white/10";
            let IconComponent = Info;
            let iconColor = "text-text-secondary";
            let bgLight = "bg-white/2";

            if (ins.severity === 'warning') {
              severityBorder = "border-accent-amber/20 bg-accent-amber/5";
              severityGlow = "hover:border-accent-amber/40";
              IconComponent = AlertTriangle;
              iconColor = "text-accent-amber";
              bgLight = "bg-accent-amber/10";
            } else if (ins.severity === 'success') {
              severityBorder = "border-accent-emerald/20 bg-accent-emerald/5";
              severityGlow = "hover:border-accent-emerald/40";
              IconComponent = CheckCircle2;
              iconColor = "text-accent-emerald";
              bgLight = "bg-accent-emerald/10";
            } else if (ins.severity === 'info') {
              severityBorder = "border-primary/20 bg-primary/5";
              severityGlow = "hover:border-primary/40";
              IconComponent = Lightbulb;
              iconColor = "text-primary";
              bgLight = "bg-primary/10";
            }

            return (
              <div 
                key={ins.id}
                className={`glass-panel border p-6 rounded-2xl flex flex-col justify-between space-y-6 transition-all duration-300 ${severityBorder} ${severityGlow}`}
              >
                <div className="space-y-4">
                  {/* Icon and Type */}
                  <div className="flex items-center justify-between">
                    <div className={`p-2.5 rounded-xl ${bgLight} ${iconColor}`}>
                      <IconComponent size={20} />
                    </div>
                    <span className="text-[10px] text-text-muted bg-white/5 px-2.5 py-1 rounded-full uppercase font-bold tracking-wider">
                      {ins.type.replace('_', ' ')}
                    </span>
                  </div>
                  
                  {/* Recommendation Content */}
                  <p className="text-sm text-text-primary leading-relaxed font-semibold">
                    {ins.content}
                  </p>
                </div>

                {/* Bottom interactive recommendation card */}
                <div className="border-t border-cardBorder pt-4 flex items-center justify-between text-xs text-text-secondary">
                  <span>Recommendation Action</span>
                  <button 
                    onClick={() => alert('Action plan activated. Check budget settings.')}
                    className="inline-flex items-center text-primary font-bold hover:underline"
                  >
                    <span>Apply Advice</span>
                    <ArrowRight size={12} className="ml-1" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
export default Insights;
