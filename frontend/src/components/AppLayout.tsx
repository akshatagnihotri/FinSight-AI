import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  UploadCloud, 
  TableProperties, 
  TrendingUp, 
  ShieldAlert, 
  Lightbulb, 
  UserCircle, 
  LogOut, 
  Menu, 
  X, 
  Wallet
} from 'lucide-react';

interface SidebarLinkProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick?: () => void;
}

const SidebarLink: React.FC<SidebarLinkProps> = ({ to, icon, label, active, onClick }) => {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
        active 
          ? 'bg-gradient-to-r from-primary/20 to-accent-violet/10 text-primary border-l-4 border-primary font-medium' 
          : 'text-text-secondary hover:text-text-primary hover:bg-white/5'
      }`}
    >
      {icon}
      <span>{label}</span>
    </Link>
  );
};

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<{ full_name: string; email: string } | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        setUser({ full_name: 'User', email: '' });
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { to: '/upload', icon: <UploadCloud size={20} />, label: 'Upload Statement' },
    { to: '/transactions', icon: <TableProperties size={20} />, label: 'Transactions' },
    { to: '/forecasting', icon: <TrendingUp size={20} />, label: 'Forecasting' },
    { to: '/anomalies', icon: <ShieldAlert size={20} />, label: 'Anomalies' },
    { to: '/insights', icon: <Lightbulb size={20} />, label: 'AI Insights' },
    { to: '/profile', icon: <UserCircle size={20} />, label: 'Profile' },
  ];

  return (
    <div className="min-h-screen bg-gradient-mesh flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between px-6 py-4 glass-panel border-b border-cardBorder">
        <Link to="/dashboard" className="flex items-center space-x-2">
          <Wallet className="text-primary" size={24} />
          <span className="font-extrabold text-xl tracking-tight text-gradient">FinSight AI</span>
        </Link>
        <button onClick={() => setIsOpen(!isOpen)} className="text-text-primary p-1 focus:outline-none">
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 glass-panel border-r border-cardBorder flex flex-col justify-between p-6 transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:h-screen
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col space-y-8">
          {/* Logo */}
          <div className="hidden md:flex items-center justify-between">
            <Link to="/dashboard" className="flex items-center space-x-3">
              <div className="p-2 bg-primary/10 rounded-xl border border-primary/20">
                <Wallet className="text-primary animate-pulse-slow" size={26} />
              </div>
              <span className="font-extrabold text-2xl tracking-tight text-gradient">FinSight AI</span>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col space-y-1">
            {navItems.map((item) => (
              <SidebarLink
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                active={location.pathname === item.to}
                onClick={() => setIsOpen(false)}
              />
            ))}
          </nav>
        </div>

        {/* User profile & Logout */}
        <div className="pt-6 border-t border-cardBorder flex flex-col space-y-4">
          <div className="flex items-center space-x-3 px-2">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-primary to-accent-violet flex items-center justify-center font-bold text-text-primary">
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate text-text-primary">{user?.full_name || 'User Account'}</p>
              <p className="text-xs truncate text-text-secondary">{user?.email || 'user@finsight.com'}</p>
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            className="flex items-center space-x-3 w-full px-4 py-3 text-sm text-accent-rose hover:bg-accent-rose/10 rounded-xl transition-all duration-200"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Page Area */}
      <main className="flex-1 overflow-y-auto h-screen p-6 md:p-10">
        <div className="max-w-7xl mx-auto space-y-8 animate-slide-up">
          {children}
        </div>
      </main>
    </div>
  );
};
export default AppLayout;
