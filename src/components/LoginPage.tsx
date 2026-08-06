import React, { useState } from 'react';
import { User } from '../types';

interface LoginPageProps {
  onLogin: (user?: User) => void;
  users?: User[];
  logo?: string;
}

export default function LoginPage({
  onLogin,
  users = [],
  logo = 'https://i.ibb.co/MDQGq1Nm/file-00000000f1088208a9ec994c86ab5c03.png'
}: LoginPageProps) {
  const [email, setEmail] = useState('system.manash@gmail.com');
  const [password, setPassword] = useState('!Office1@');
  const [error, setError] = useState('');

  const getDirectImageUrl = (val: string) => {
    if (!val) return '';
    if (val.includes('ibb.co/C5DMx90f') || val.includes('MDQGq1Nm')) {
      return 'https://i.ibb.co/MDQGq1Nm/file-00000000f1088208a9ec994c86ab5c03.png';
    }
    if (val.includes('ibb.co/') && !val.includes('i.ibb.co')) {
      const parts = val.split('ibb.co/');
      const code = parts[1]?.split('/')[0];
      if (code) {
        return `https://i.ibb.co/${code}/image.png`;
      }
    }
    return val;
  };

  const logoSrc = getDirectImageUrl(logo);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      setError('Please enter both email and password.');
      return;
    }

    // 1. Search in users array
    const matchedUser = users.find(u => u.email?.toLowerCase() === trimmedEmail);

    if (matchedUser) {
      if (matchedUser.password && matchedUser.password !== trimmedPassword) {
        setError('Invalid credentials');
        return;
      }
      onLogin(matchedUser);
      return;
    }

    // 2. Fallback check for system.manash@gmail.com
    if (trimmedEmail === 'system.manash@gmail.com' && trimmedPassword === '!Office1@') {
      const fallbackUser: User = {
        id: 'U1',
        empId: 'EMP-2026-001',
        name: 'Manash Das',
        email: 'system.manash@gmail.com',
        mobile: '9876543210',
        designation: 'General Manager',
        role: 'Admin',
        isActive: true,
        password: '!Office1@',
      };
      onLogin(fallbackUser);
      return;
    }

    // 3. Fallback check for dummy user
    if (trimmedEmail === 'dummy@workspace.com' && trimmedPassword === 'DummyPassword123!') {
      const dummyUser: User = {
        id: 'U16',
        empId: 'EMP-2026-016',
        name: 'Dummy User',
        email: 'dummy@workspace.com',
        mobile: '9876506666',
        designation: 'Operations Executive',
        role: 'Employee',
        isActive: true,
        password: 'DummyPassword123!',
      };
      onLogin(dummyUser);
      return;
    }

    // Legacy default admin check fallback
    if (trimmedEmail === 'admin@example.com' && trimmedPassword === 'password123') {
      onLogin();
      return;
    }

    setError('Invalid credentials');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-sm bg-white p-8 rounded-2xl shadow-lg border border-slate-100">
        <div className="mb-4 text-center flex flex-col items-center">
          {logoSrc && (
            <div className="h-24 w-full flex items-center justify-center">
              <img 
                src={logoSrc} 
                alt="TaskEasy Logo" 
                className="h-24 max-w-full object-contain"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const fallback = 'https://i.ibb.co/MDQGq1Nm/file-00000000f1088208a9ec994c86ab5c03.png';
                  if ((e.target as HTMLImageElement).src !== fallback) {
                    (e.target as HTMLImageElement).src = fallback;
                  }
                }}
              />
            </div>
          )}
        </div>

        {error && (
          <p className="text-xs text-red-500 text-center font-bold mb-4">{error}</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-lg transition-all shadow-md active:scale-95 cursor-pointer"
          >
            Login
          </button>
        </form>
      </div>
    </div>
  );
}
