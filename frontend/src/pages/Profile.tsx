import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  User, 
  Lock, 
  Trash2, 
  CheckCircle, 
  AlertCircle
} from 'lucide-react';
import api from '../services/api';

export const Profile: React.FC = () => {
  const navigate = useNavigate();
  
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [profileLoading, setProfileLoading] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const u = JSON.parse(storedUser);
        setFullName(u.full_name || '');
        setEmail(u.email || '');
      } catch (e) {}
    }
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileSuccess('');
    setProfileError('');
    
    try {
      const res = await api.put('/auth/me', { full_name: fullName, email });
      localStorage.setItem('user', JSON.stringify(res.data));
      setProfileSuccess('Profile details updated successfully.');
    } catch (err: any) {
      setProfileError(err.response?.data?.detail || 'Failed to update details.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdLoading(true);
    setPwdSuccess('');
    setPwdError('');
    
    if (newPassword !== confirmPassword) {
      setPwdError('New passwords do not match.');
      setPwdLoading(false);
      return;
    }
    
    try {
      await api.put('/auth/me/change-password', {
        current_password: currentPassword,
        new_password: newPassword
      });
      setPwdSuccess('Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPwdError(err.response?.data?.detail || 'Failed to change password.');
    } finally {
      setPwdLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("CRITICAL WARNING:\nAre you sure you want to permanently delete your account? All transactions, anomalies, forecasts, and AI insights will be lost forever. This action is irreversible!")) {
      return;
    }
    
    try {
      await api.delete('/auth/me');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/');
    } catch (err) {
      alert("Failed to delete account.");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-gradient">Profile & Settings</h1>
        <p className="text-text-secondary text-sm">Manage details, modify security configurations, or delete accounts</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Profile Info Form */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl space-y-6">
          <div className="flex items-center space-x-2 text-primary border-b border-cardBorder pb-3">
            <User size={18} />
            <h3 className="font-bold text-text-primary">Personal Details</h3>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            {profileSuccess && (
              <div className="flex items-center space-x-2 bg-accent-emerald/10 border border-accent-emerald/20 text-accent-emerald text-xs p-3 rounded-lg">
                <CheckCircle size={16} />
                <span>{profileSuccess}</span>
              </div>
            )}
            {profileError && (
              <div className="flex items-center space-x-2 bg-accent-rose/10 border border-accent-rose/20 text-accent-rose text-xs p-3 rounded-lg">
                <AlertCircle size={16} />
                <span>{profileError}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs text-text-secondary font-medium">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-white/5 border border-cardBorder rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary/50"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-text-secondary font-medium">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-cardBorder rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary/50"
              />
            </div>

            <button
              type="submit"
              disabled={profileLoading}
              className="bg-primary hover:bg-primary-dark text-white font-bold py-2.5 px-6 rounded-xl text-sm transition shadow-md shadow-primary/20 disabled:opacity-50"
            >
              {profileLoading ? 'Saving...' : 'Update Details'}
            </button>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="glass-panel border border-cardBorder p-6 rounded-2xl space-y-6">
          <div className="flex items-center space-x-2 text-accent-cyan border-b border-cardBorder pb-3">
            <Lock size={18} />
            <h3 className="font-bold text-text-primary">Change Password</h3>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4">
            {pwdSuccess && (
              <div className="flex items-center space-x-2 bg-accent-emerald/10 border border-accent-emerald/20 text-accent-emerald text-xs p-3 rounded-lg">
                <CheckCircle size={16} />
                <span>{pwdSuccess}</span>
              </div>
            )}
            {pwdError && (
              <div className="flex items-center space-x-2 bg-accent-rose/10 border border-accent-rose/20 text-accent-rose text-xs p-3 rounded-lg">
                <AlertCircle size={16} />
                <span>{pwdError}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs text-text-secondary font-medium">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-cardBorder rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary/50"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-text-secondary font-medium">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-cardBorder rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary/50"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-text-secondary font-medium">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-cardBorder rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary/50"
              />
            </div>

            <button
              type="submit"
              disabled={pwdLoading}
              className="bg-primary hover:bg-primary-dark text-white font-bold py-2.5 px-6 rounded-xl text-sm transition shadow-md shadow-primary/20 disabled:opacity-50"
            >
              {pwdLoading ? 'Updating...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="glass-panel border border-accent-rose/25 bg-accent-rose/5 p-6 rounded-2xl space-y-4">
        <div className="flex items-center space-x-2 text-accent-rose">
          <Trash2 size={20} />
          <h3 className="font-extrabold text-text-primary text-base">Danger Zone</h3>
        </div>
        <p className="text-xs text-text-secondary max-w-xl leading-relaxed">
          Deleting your account is permanent. It removes your credentials and all statement records, parsed transactions, custom categories, forecasts, and AI advisor insights immediately.
        </p>
        <button
          onClick={handleDeleteAccount}
          className="bg-accent-rose hover:bg-red-700 text-white font-bold py-3 px-6 rounded-xl text-xs transition"
        >
          Permanently Delete My Account
        </button>
      </div>
    </div>
  );
};
export default Profile;
