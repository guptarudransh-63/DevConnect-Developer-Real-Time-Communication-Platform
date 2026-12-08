import React, { useState } from 'react';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { MessageSquare, Sparkles, Shield, User, Lock, Mail } from 'lucide-react';

export const AuthModal = () => {
  const { login, register, isLoading, error } = useAuthStore();
  const [isRegister, setIsRegister] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isRegister) {
        await register({ email, password, username, displayName: displayName || username });
      } else {
        await login({ email, password });
      }
    } catch (err) {
      // Handled in store error state
    }
  };

  const handleDemoLogin = async (demoEmail) => {
    try {
      await login({ email: demoEmail, password: 'Password123!' });
    } catch (err) {
      console.error('Demo login error:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-devDark-950/90 backdrop-blur-md select-none">
      <div className="relative w-full max-w-lg bg-devDark-800 border border-devDark-600 rounded-2xl shadow-2xl overflow-hidden p-8 flex flex-col">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-brand-500 flex items-center justify-center text-white shadow-lg mb-3">
            <MessageSquare size={32} />
          </div>
          <h1 className="text-2xl font-bold text-devText-header tracking-wide">
            Welcome to DevConnect
          </h1>
          <p className="text-sm text-devText-muted mt-1">
            Real-time collaboration platform for developers and teams
          </p>
        </div>

        {/* Demo Accounts Quick Login Bar */}
        <div className="bg-devDark-850 border border-devDark-600/70 rounded-xl p-3 mb-6">
          <div className="flex items-center space-x-1.5 text-xs font-semibold text-brand-500 mb-2">
            <Sparkles size={14} />
            <span>Instant Demo Logins (Click to sign in)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => handleDemoLogin('alice@devconnect.local')}
              disabled={isLoading}
              className="px-2.5 py-1.5 rounded-lg bg-devDark-700 hover:bg-brand-500 hover:text-white transition font-medium text-devText-normal text-left truncate flex items-center space-x-1.5"
            >
              <span>👩‍💻</span>
              <span className="truncate">Alice (Owner)</span>
            </button>
            <button
              onClick={() => handleDemoLogin('bob@devconnect.local')}
              disabled={isLoading}
              className="px-2.5 py-1.5 rounded-lg bg-devDark-700 hover:bg-brand-500 hover:text-white transition font-medium text-devText-normal text-left truncate flex items-center space-x-1.5"
            >
              <span>👨‍💻</span>
              <span className="truncate">Bob (Core Eng)</span>
            </button>
            <button
              onClick={() => handleDemoLogin('charlie@devconnect.local')}
              disabled={isLoading}
              className="px-2.5 py-1.5 rounded-lg bg-devDark-700 hover:bg-brand-500 hover:text-white transition font-medium text-devText-normal text-left truncate flex items-center space-x-1.5"
            >
              <span>🐳</span>
              <span className="truncate">Charlie (DevOps)</span>
            </button>
            <button
              onClick={() => handleDemoLogin('admin@devconnect.local')}
              disabled={isLoading}
              className="px-2.5 py-1.5 rounded-lg bg-devDark-700 hover:bg-brand-500 hover:text-white transition font-medium text-devText-normal text-left truncate flex items-center space-x-1.5"
            >
              <span>⚡</span>
              <span className="truncate">Alex (Admin)</span>
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error ? (
          <div className="bg-status-dnd/10 border border-status-dnd/40 text-status-dnd text-xs p-3 rounded-lg mb-4">
            {error}
          </div>
        ) : null}

        {/* Tab Controls */}
        <div className="flex border-b border-devDark-600 mb-5">
          <button
            type="button"
            onClick={() => setIsRegister(false)}
            className={`flex-1 pb-2 text-sm font-semibold transition ${
              !isRegister
                ? 'text-brand-500 border-b-2 border-brand-500'
                : 'text-devText-muted hover:text-devText-normal'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setIsRegister(true)}
            className={`flex-1 pb-2 text-sm font-semibold transition ${
              isRegister
                ? 'text-brand-500 border-b-2 border-brand-500'
                : 'text-devText-muted hover:text-devText-normal'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister ? (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
                  Username
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="john_doe"
                    className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal pl-9 pr-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                  <User size={16} className="absolute left-3 top-2.5 text-devText-muted" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </>
          ) : null}

          <div>
            <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="developer@example.com"
                className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal pl-9 pr-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
              <Mail size={16} className="absolute left-3 top-2.5 text-devText-muted" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-devText-muted mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-devDark-950 border border-devDark-600 text-sm text-devText-normal pl-9 pr-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
              <Lock size={16} className="absolute left-3 top-2.5 text-devText-muted" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-brand-500 hover:bg-brand-600 text-white font-semibold py-2.5 rounded-lg transition shadow-md flex items-center justify-center space-x-2 mt-2"
          >
            <span>{isRegister ? 'Register Account' : 'Log In'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
