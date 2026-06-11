import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  TrendingUp, 
  ShieldAlert, 
  Lightbulb, 
  Wallet, 
  ArrowRight, 
  UploadCloud, 
  CheckCircle,
  Play
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const handleDemoAccess = () => {
    // We can redirect to login or automatically seed / mock login
    navigate('/login?demo=true');
  };

  return (
    <div className="min-h-screen bg-gradient-mesh text-text-primary flex flex-col justify-between">
      {/* Header */}
      <header className="max-w-7xl mx-auto w-full px-6 py-6 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-primary/10 rounded-xl border border-primary/20">
            <Wallet className="text-primary" size={24} />
          </div>
          <span className="font-extrabold text-xl tracking-tight text-gradient">FinSight AI</span>
        </div>
        <div className="flex items-center space-x-4">
          <Link to="/login" className="text-sm text-text-secondary hover:text-text-primary px-3 py-2 transition-colors">
            Login
          </Link>
          <Link to="/register" className="text-sm font-semibold bg-primary hover:bg-primary-dark text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-lg shadow-primary/20">
            Sign Up
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12 md:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-8 text-center lg:text-left">
          <div className="inline-flex items-center space-x-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 text-sm text-primary">
            <span className="h-2 w-2 rounded-full bg-primary animate-ping"></span>
            <span>Unleash the Power of AI on Your Finances</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-tight">
            Transform Bank Statements Into <span className="text-gradient">Financial Intelligence</span>
          </h1>
          
          <p className="text-text-secondary text-lg max-w-lg mx-auto lg:mx-0">
            Upload your CSV statements from SBI, HDFC, ICICI, or Axis bank. Instantly visualize spending trends, categorize expenses, detect anomalies, and forecast future cash flow.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
            <Link to="/register" className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-primary hover:bg-primary-dark text-white px-8 py-4 rounded-xl text-base font-bold transition-all duration-200 glow-btn shadow-lg shadow-primary/20">
              <span>Get Started Free</span>
              <ArrowRight size={18} />
            </Link>
            <button 
              onClick={handleDemoAccess}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-white/5 hover:bg-white/10 border border-cardBorder px-8 py-4 rounded-xl text-base font-bold transition-all duration-200"
            >
              <Play size={16} className="text-accent-cyan fill-accent-cyan" />
              <span>Explore Live Demo</span>
            </button>
          </div>

          <div className="pt-4 grid grid-cols-3 gap-4 border-t border-cardBorder max-w-md mx-auto lg:mx-0">
            <div>
              <p className="text-2xl font-bold text-gradient">99.8%</p>
              <p className="text-xs text-text-secondary">Categorization Accuracy</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-gradient">4 Banks</p>
              <p className="text-xs text-text-secondary">SBI, HDFC, ICICI, Axis</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-gradient">100%</p>
              <p className="text-xs text-text-secondary">Secure & Encrypted</p>
            </div>
          </div>
        </div>

        {/* Dashboard Preview / Card Mockup */}
        <div className="relative mx-auto max-w-lg lg:max-w-none w-full">
          <div className="absolute -inset-1 bg-gradient-to-tr from-primary to-accent-violet rounded-3xl blur-xl opacity-20 animate-pulse-slow"></div>
          
          <div className="relative glass-panel rounded-2xl border border-cardBorder p-6 shadow-2xl flex flex-col space-y-6">
            <div className="flex items-center justify-between border-b border-cardBorder pb-4">
              <div className="flex items-center space-x-2">
                <div className="h-3 w-3 rounded-full bg-red-500"></div>
                <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
                <div className="h-3 w-3 rounded-full bg-green-500"></div>
              </div>
              <div className="text-xs text-text-secondary bg-white/5 px-3 py-1 rounded-full border border-cardBorder">
                app.finsight-ai.com/dashboard
              </div>
            </div>

            {/* Quick stats grid mockup */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 border border-cardBorder p-4 rounded-xl space-y-1">
                <span className="text-xs text-text-secondary">Savings Rate</span>
                <p className="text-xl font-bold text-accent-emerald">32.4%</p>
              </div>
              <div className="bg-white/5 border border-cardBorder p-4 rounded-xl space-y-1">
                <span className="text-xs text-text-secondary">Monthly Savings</span>
                <p className="text-xl font-bold text-primary">₹38,500.00</p>
              </div>
            </div>

            {/* Graphic element */}
            <div className="h-44 bg-gradient-to-b from-primary/10 to-accent-violet/5 rounded-xl border border-cardBorder flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 flex items-end">
                {/* SVG trend line mockup */}
                <svg className="w-full h-32 text-primary" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <path 
                    d="M0 100 Q 20 60, 40 80 T 80 30 T 100 10 L 100 100 Z" 
                    fill="url(#grad)" 
                    stroke="currentColor" 
                    strokeWidth="2"
                  />
                  <defs>
                    <linearGradient id="grad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="rgba(59, 130, 246, 0.4)" />
                      <stop offset="100%" stopColor="rgba(59, 130, 246, 0)" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <UploadCloud size={32} className="text-primary mb-6 animate-bounce" />
            </div>

            {/* Feature pill list */}
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-sm text-text-secondary">
                <CheckCircle size={16} className="text-accent-emerald" />
                <span>Automatic categorization for Swiggy, Uber, Netflix, etc.</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-text-secondary">
                <CheckCircle size={16} className="text-accent-emerald" />
                <span>Smart anomaly detection flagging duplicate debits.</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Features Grid Section */}
      <section className="bg-white/2 max-w-7xl mx-auto w-full px-6 py-16 border-t border-cardBorder">
        <h2 className="text-3xl font-bold text-center mb-12">Packed With Powerful Intelligence</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1 */}
          <div className="glass-panel border border-cardBorder p-6 rounded-2xl flex flex-col space-y-4 hover:border-primary/40 transition-colors">
            <div className="p-3 bg-primary/10 rounded-xl text-primary w-fit">
              <UploadCloud size={24} />
            </div>
            <h3 className="text-lg font-bold">Statement Parser</h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              Drop PDFs or CSVs from HDFC, SBI, ICICI, or Axis Bank. The system parses and indexes transactions in real-time.
            </p>
          </div>
          {/* Card 2 */}
          <div className="glass-panel border border-cardBorder p-6 rounded-2xl flex flex-col space-y-4 hover:border-accent-violet/40 transition-colors">
            <div className="p-3 bg-accent-violet/10 rounded-xl text-accent-violet w-fit">
              <TrendingUp size={24} />
            </div>
            <h3 className="text-lg font-bold">Predictive Forecasting</h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              ML algorithms forecast next month's spending by category and project future savings with confidence bounds.
            </p>
          </div>
          {/* Card 3 */}
          <div className="glass-panel border border-cardBorder p-6 rounded-2xl flex flex-col space-y-4 hover:border-accent-rose/40 transition-colors">
            <div className="p-3 bg-accent-rose/10 rounded-xl text-accent-rose w-fit">
              <ShieldAlert size={24} />
            </div>
            <h3 className="text-lg font-bold">Anomaly Detection</h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              An Isolation Forest flags unusually large outliers and spots duplicate transactions to prevent fraud.
            </p>
          </div>
          {/* Card 4 */}
          <div className="glass-panel border border-cardBorder p-6 rounded-2xl flex flex-col space-y-4 hover:border-accent-cyan/40 transition-colors">
            <div className="p-3 bg-accent-cyan/10 rounded-xl text-accent-cyan w-fit">
              <Lightbulb size={24} />
            </div>
            <h3 className="text-lg font-bold">AI Financial Advisor</h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              Receive rule-based financial advice highlighting areas to cut spending and options to boost savings.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-cardBorder py-8 text-center text-xs text-text-muted">
        <p>&copy; {new Date().getFullYear()} FinSight AI. Built for recruitment demonstration. All rights reserved.</p>
      </footer>
    </div>
  );
};
export default LandingPage;
