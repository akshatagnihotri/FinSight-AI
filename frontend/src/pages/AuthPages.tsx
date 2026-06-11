import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Wallet, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import api from '../services/api';

export const AuthPages: React.FC<{ mode: 'login' | 'register' }> = ({ mode }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForgot, setShowForgot] = useState(false);
  
  // Handles demo pre-fill and auto-login
  useEffect(() => {
    const isDemo = searchParams.get('demo') === 'true';
    const isExpired = searchParams.get('expired') === 'true';
    
    if (isExpired) {
      setError('Your session has expired. Please sign in again.');
    }
    
    if (isDemo && mode === 'login') {
      setEmail('demo@finsight.com');
      setPassword('demo1234');
      
      // Auto login in 300ms for seamless onboarding experience
      const timer = setTimeout(() => {
        handleDemoLogin();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [searchParams, mode]);

  const handleDemoLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('username', 'demo@finsight.com');
      formData.append('password', 'demo1234');
      
      const response = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const { access_token } = response.data;
      localStorage.setItem('token', access_token);
      
      // Fetch user info
      const userRes = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${access_token}` }
      });
      localStorage.setItem('user', JSON.stringify(userRes.data));
      
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Demo login failed. Make sure the backend seed script has run.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    
    try {
      if (mode === 'login') {
        const formData = new FormData();
        formData.append('username', email);
        formData.append('password', password);
        
        const response = await api.post('/auth/login', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        const { access_token } = response.data;
        localStorage.setItem('token', access_token);
        
        const userRes = await api.get('/auth/me', {
          headers: { Authorization: `Bearer ${access_token}` }
        });
        localStorage.setItem('user', JSON.stringify(userRes.data));
        
        navigate('/dashboard');
      } else {
        // Register
        await api.post('/auth/register', {
          email,
          full_name: fullName,
          password
        });
        
        setSuccess('Account created successfully! Redirecting to login...');
        setTimeout(() => {
          navigate('/login');
        }, 1500);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    
    try {
      // Mock forgot password - standard client feedback
      setTimeout(() => {
        setSuccess('Password reset link sent! Check your inbox.');
        setLoading(false);
      }, 1000);
    } catch (err) {
      setError('Failed to send reset link.');
      setLoading(false);
    }
  };

  if (showForgot) {
    return (
      <div className="min-h-screen bg-gradient-mesh flex items-center justify-center p-6">
        <div className="glass-panel border border-cardBorder p-8 rounded-2xl w-full max-w-md shadow-2xl flex flex-col space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="p-3 bg-primary/10 rounded-xl border border-primary/20">
              <Wallet className="text-primary" size={28} />
            </div>
            <h2 className="text-2xl font-extrabold text-gradient">Reset Password</h2>
            <p className="text-xs text-text-secondary">Enter your email and we'll send you a link to reset your password.</p>
          </div>

          <form onSubmit={handleForgotPassword} className="space-y-4">
            {error && (
              <div className="flex items-center space-x-2 bg-accent-rose/10 border border-accent-rose/20 text-accent-rose text-xs p-3 rounded-lg">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="flex items-center space-x-2 bg-accent-emerald/10 border border-accent-emerald/20 text-accent-emerald text-xs p-3 rounded-lg">
                <CheckCircle size={16} />
                <span>{success}</span>
              </div>
            )}
            
            <div className="space-y-1">
              <label className="text-xs text-text-secondary font-medium">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-white/5 border border-cardBorder rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary/50 focus:bg-white/10"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center bg-primary hover:bg-primary-dark text-white font-bold py-3.5 px-4 rounded-xl text-sm transition-all duration-200 shadow-lg shadow-primary/25 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin mr-2" size={16} /> : 'Send Reset Link'}
            </button>
          </form>

          <button 
            onClick={() => setShowForgot(false)}
            className="text-xs text-text-secondary hover:text-text-primary text-center"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-mesh flex items-center justify-center p-6">
      <div className="glass-panel border border-cardBorder p-8 rounded-2xl w-full max-w-md shadow-2xl flex flex-col space-y-6">
        {/* Header Logo */}
        <div className="flex flex-col items-center text-center space-y-3">
          <Link to="/" className="p-3 bg-primary/10 rounded-xl border border-primary/20">
            <Wallet className="text-primary" size={28} />
          </Link>
          <h2 className="text-2xl font-extrabold text-gradient">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h2>
          <p className="text-xs text-text-secondary">
            {mode === 'login' 
              ? 'Enter credentials to manage your personal finance' 
              : 'Sign up to transform bank statements into intelligence'}
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center space-x-2 bg-accent-rose/10 border border-accent-rose/20 text-accent-rose text-xs p-3 rounded-lg">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-center space-x-2 bg-accent-emerald/10 border border-accent-emerald/20 text-accent-emerald text-xs p-3 rounded-lg">
              <CheckCircle size={16} />
              <span>{success}</span>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-xs text-text-secondary font-medium">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full bg-white/5 border border-cardBorder rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary/50 focus:bg-white/10"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs text-text-secondary font-medium">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-white/5 border border-cardBorder rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary/50 focus:bg-white/10"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs text-text-secondary font-medium">Password</label>
              {mode === 'login' && (
                <button 
                  type="button"
                  onClick={() => setShowForgot(true)}
                  className="text-xs text-primary hover:underline"
                >
                  Forgot Password?
                </button>
              )}
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-white/5 border border-cardBorder rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary/50 focus:bg-white/10"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center bg-primary hover:bg-primary-dark text-white font-bold py-3.5 px-4 rounded-xl text-sm transition-all duration-200 shadow-lg shadow-primary/25 disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin mr-2" size={16} /> : mode === 'login' ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        {/* Demo trigger & navigation */}
        <div className="flex flex-col space-y-4 border-t border-cardBorder pt-4">
          {mode === 'login' && (
            <button
              onClick={handleDemoLogin}
              disabled={loading}
              className="w-full inline-flex items-center justify-center bg-accent-cyan/10 hover:bg-accent-cyan/20 border border-accent-cyan/30 text-accent-cyan font-bold py-3 px-4 rounded-xl text-sm transition-colors duration-200"
            >
              Sign In with Demo Account
            </button>
          )}

          <p className="text-xs text-text-secondary text-center">
            {mode === 'login' ? (
              <>
                New to FinSight AI?{' '}
                <Link to="/register" className="text-primary hover:underline font-semibold">
                  Sign up for free
                </Link>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <Link to="/login" className="text-primary hover:underline font-semibold">
                  Sign in instead
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
export default AuthPages;
