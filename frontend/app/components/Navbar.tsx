'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface UserInfo {
  username: string;
  is_admin: boolean;
}

export default function Navbar() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // Check auth state on mount and on route change
    checkAuth();
  }, [pathname]);

  const checkAuth = async () => {
    // First check localStorage for quick state
    const storedUser = localStorage.getItem('ctf_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('ctf_user');
      }
    }

    // Verify with backend
    try {
      const res = await fetch(`${API_URL}/api/auth/me`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        const userInfo = { username: data.username, is_admin: data.role === 'admin' };
        setUser(userInfo);
        localStorage.setItem('ctf_user', JSON.stringify(userInfo));
      } else {
        setUser(null);
        localStorage.removeItem('ctf_user');
      }
    } catch {
      // If backend is unreachable, rely on localStorage
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // proceed regardless
    }
    setUser(null);
    localStorage.removeItem('ctf_user');
    router.push('/login');
  };

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/leaderboard', label: 'Leaderboard' },
    { href: '/dashboard', label: 'Dashboard' },
  ];

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <nav className="sticky top-0 z-50 bg-bg-panel border-b border-border-glow backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <span className="font-display text-xl text-accent-blue glow-blue tracking-wider">
              CTF PORTAL
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`font-display text-sm uppercase tracking-widest transition-colors duration-200 ${
                  isActive(link.href)
                    ? 'text-accent-cyan glow-cyan'
                    : 'text-text-secondary hover:text-accent-blue'
                }`}
              >
                {link.label}
              </Link>
            ))}

            {user?.is_admin && (
              <Link
                href="/admin"
                className={`font-display text-sm uppercase tracking-widest transition-colors duration-200 ${
                  isActive('/admin')
                    ? 'text-accent-cyan glow-cyan'
                    : 'text-accent-gold hover:text-accent-gold/80'
                }`}
              >
                Admin
              </Link>
            )}

            <div className="h-6 w-px bg-border-glow" />

            {user ? (
              <div className="flex items-center gap-4">
                <span className="font-mono text-sm text-accent-green">
                  {user.username}
                </span>
                <button
                  onClick={handleLogout}
                  className="btn-danger text-xs !py-1.5 !px-3"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  href="/login"
                  className={`font-display text-sm uppercase tracking-widest transition-colors duration-200 ${
                    isActive('/login')
                      ? 'text-accent-cyan glow-cyan'
                      : 'text-text-secondary hover:text-accent-blue'
                  }`}
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="btn-primary text-xs !py-1.5 !px-3"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden flex flex-col gap-1.5 p-2"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <motion.span
              animate={menuOpen ? { rotate: 45, y: 6 } : { rotate: 0, y: 0 }}
              className="block w-5 h-0.5 bg-accent-blue"
            />
            <motion.span
              animate={menuOpen ? { opacity: 0 } : { opacity: 1 }}
              className="block w-5 h-0.5 bg-accent-blue"
            />
            <motion.span
              animate={menuOpen ? { rotate: -45, y: -6 } : { rotate: 0, y: 0 }}
              className="block w-5 h-0.5 bg-accent-blue"
            />
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-bg-panel border-t border-border-glow overflow-hidden"
          >
            <div className="px-4 py-4 flex flex-col gap-3">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={`font-display text-sm uppercase tracking-widest ${
                    isActive(link.href)
                      ? 'text-accent-cyan glow-cyan'
                      : 'text-text-secondary'
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              {user?.is_admin && (
                <Link
                  href="/admin"
                  onClick={() => setMenuOpen(false)}
                  className={`font-display text-sm uppercase tracking-widest ${
                    isActive('/admin')
                      ? 'text-accent-cyan glow-cyan'
                      : 'text-accent-gold'
                  }`}
                >
                  Admin
                </Link>
              )}

              <div className="h-px w-full bg-border-glow my-1" />

              {user ? (
                <>
                  <span className="font-mono text-sm text-accent-green">
                    {user.username}
                  </span>
                  <button
                    onClick={() => {
                      handleLogout();
                      setMenuOpen(false);
                    }}
                    className="btn-danger text-xs !py-1.5 !px-3 w-fit"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="font-display text-sm uppercase tracking-widest text-text-secondary"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMenuOpen(false)}
                    className="btn-primary text-xs !py-1.5 !px-3 w-fit"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
