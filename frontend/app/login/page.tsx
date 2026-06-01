'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;

    setIsLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();

      if (res.ok) {
        const userObj = data.user || {};
        const userInfo = {
          username: userObj.username || username.trim(),
          is_admin: userObj.role === 'admin',
        };
        localStorage.setItem('ctf_user', JSON.stringify(userInfo));
        router.push('/dashboard');
      } else {
        setError(data.detail || data.message || 'Invalid credentials');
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
          Login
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
              placeholder="Enter username"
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
              placeholder="Enter password"
              autoComplete="current-password"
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
            disabled={isLoading || !username.trim() || !password}
            className={`btn-primary w-full font-display text-base tracking-wider ${
              isLoading ? 'opacity-50 cursor-wait' : ''
            }`}
          >
            {isLoading ? 'ACCESSING...' : 'ACCESS TERMINAL'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <span className="font-mono text-sm text-text-secondary">
            No account?{' '}
          </span>
          <Link
            href="/register"
            className="font-mono text-sm text-accent-cyan hover:text-accent-blue transition-colors"
          >
            Register here
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
