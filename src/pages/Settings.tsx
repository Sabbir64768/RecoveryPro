import { useState } from 'react';
import { Settings as SettingsIcon, Shield, Database, LogOut, Key } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

interface SettingsProps {
  darkMode: boolean;
  onToggleDark: () => void;
}

export default function Settings({ darkMode, onToggleDark }: SettingsProps) {
  const { user, signOut } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMessage, setPwMessage] = useState('');

  const bg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const text = darkMode ? 'text-white' : 'text-gray-900';
  const sub = darkMode ? 'text-gray-400' : 'text-gray-500';
  const inp = darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-200';

  async function handleChangePassword() {
    if (!newPassword || newPassword !== confirmPassword) {
      setPwMessage('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setPwMessage('Password must be at least 6 characters');
      return;
    }
    setPwLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) setPwMessage(error.message);
    else { setPwMessage('Password updated successfully!'); setNewPassword(''); setConfirmPassword(''); }
    setPwLoading(false);
  }

  return (
    <div className="max-w-xl space-y-5">
      {/* Admin Profile */}
      <div className={`${bg} border rounded-xl p-5`}>
        <div className="flex items-center gap-2 mb-4">
          <Shield size={16} className="text-blue-600" />
          <h3 className={`font-semibold text-sm ${text}`}>Admin Account</h3>
        </div>
        <div className="flex items-center gap-3 mb-4 p-3 bg-blue-50 rounded-lg">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">A</div>
          <div>
            <p className="font-semibold text-gray-900">Administrator</p>
            <p className="text-sm text-gray-500">{user?.email}</p>
          </div>
        </div>
        <button onClick={signOut} className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700 font-medium">
          <LogOut size={14} /> Sign Out
        </button>
      </div>

      {/* Change Password */}
      <div className={`${bg} border rounded-xl p-5`}>
        <div className="flex items-center gap-2 mb-4">
          <Key size={16} className="text-blue-600" />
          <h3 className={`font-semibold text-sm ${text}`}>Change Password</h3>
        </div>
        <div className="space-y-3">
          <div>
            <label className={`block text-xs font-medium mb-1 ${sub}`}>New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Min. 6 characters"
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${inp}`}
            />
          </div>
          <div>
            <label className={`block text-xs font-medium mb-1 ${sub}`}>Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Confirm password"
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${inp}`}
            />
          </div>
          {pwMessage && (
            <p className={`text-xs ${pwMessage.includes('success') ? 'text-green-600' : 'text-red-600'}`}>{pwMessage}</p>
          )}
          <button onClick={handleChangePassword} disabled={pwLoading} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg">
            {pwLoading ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </div>

      {/* Appearance */}
      <div className={`${bg} border rounded-xl p-5`}>
        <div className="flex items-center gap-2 mb-4">
          <SettingsIcon size={16} className="text-blue-600" />
          <h3 className={`font-semibold text-sm ${text}`}>Appearance</h3>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm font-medium ${text}`}>Dark Mode</p>
            <p className={`text-xs ${sub}`}>Switch between light and dark theme</p>
          </div>
          <button onClick={onToggleDark} className={`relative w-11 h-6 rounded-full transition-colors ${darkMode ? 'bg-blue-600' : 'bg-gray-200'}`}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${darkMode ? 'translate-x-5' : ''}`} />
          </button>
        </div>
      </div>

      {/* System Info */}
      <div className={`${bg} border rounded-xl p-5`}>
        <div className="flex items-center gap-2 mb-4">
          <Database size={16} className="text-blue-600" />
          <h3 className={`font-semibold text-sm ${text}`}>System Information</h3>
        </div>
        <div className="space-y-2 text-sm">
          {[
            { label: 'System', value: 'RecoveryPro - TextNow Account Manager' },
            { label: 'Version', value: '2.0.0' },
            { label: 'Database', value: 'Supabase PostgreSQL' },
            { label: 'Export Formats', value: 'CSV + XLSX' },
            { label: 'Hosting', value: 'Vercel / GitHub Pages compatible' },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between py-1.5 border-b border-gray-100 last:border-0">
              <span className={sub}>{label}</span>
              <span className={`font-medium text-right ${text}`}>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
