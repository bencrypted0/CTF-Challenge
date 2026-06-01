'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password || !confirmPassword) return;

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 4) {
      setError('Password must be at least 4 characters');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Register
      const regRes = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const regData = await regRes.json();

      if (!regRes.ok) {
        setError(regData.detail || regData.message || 'Registration failed');
        setIsLoading(false);
        return;
      }

      // Auto-login after registration
      const loginRes = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const loginData = await loginRes.json();

      if (loginRes.ok) {
        const userObj = loginData.user || {};
        const userInfo = {
          username: userObj.username || username.trim(),
          is_admin: userObj.role === 'admin',
        };
        localStorage.setItem('ctf_user', JSON.stringify(userInfo));
        router.push('/dashboard');
      } else {
        // Registration succeeded but login failed — redirect to login page
        router.push('/login');
      }
    } catch {
      setError('Network error. Check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="panel p-8 w-full max-w-md"
      >
        <h1 className="font-display text-2xl text-accent-blue glow-blue uppercase tracking-wider text-center mb-8">
          Register
        </h1>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-text-secondary mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input-field"
              placeholder="Choose a username"
              autoComplete="username"
              disabled={isLoading}
            />
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-text-secondary mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="Choose a password"
              autoComplete="new-password"
              disabled={isLoading}
            />
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-text-secondary mb-2">
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-field"
              placeholder="Re-enter password"
              autoComplete="new-password"
              disabled={isLoading}
            />
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-accent-red font-mono text-sm text-center p-2 border border-accent-red/30 rounded bg-accent-red/5"
            >
              {error}
            </motion.div>
          )}

          <button
            type="submit"
            disabled={isLoading || !username.trim() || !password || !confirmPassword}
            className={`btn-primary w-full font-display text-base tracking-wider ${
              isLoading ? 'opacity-50 cursor-wait' : ''
            }`}
          >
            {isLoading ? 'CREATING...' : 'CREATE ACCOUNT'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <span className="font-mono text-sm text-text-secondary">
            Already have an account?{' '}
          </span>
          <Link
            href="/login"
            className="font-mono text-sm text-accent-cyan hover:text-accent-blue transition-colors"
          >
            Login here
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
