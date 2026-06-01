'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import FlagSubmitForm from '../components/FlagSubmitForm';
import CountdownTimer from '../components/CountdownTimer';
import GrandFlagBadge from '../components/GrandFlagBadge';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface CapturedFlag {
  flag_name: string;
  domain: string;
  points: number;
  is_grand: boolean;
  submitted_at?: string;
}

interface UserStats {
  username: string;
  total_points: number;
  rank: number;
  flags: CapturedFlag[];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();

  const fetchStats = useCallback(async () => {
    try {
      // Fetch submitted flags
      const flagsRes = await fetch(`${API_URL}/api/flags/submitted`, {
        credentials: 'include',
      });

      if (flagsRes.status === 401 || flagsRes.status === 403) {
        localStorage.removeItem('ctf_user');
        router.push('/login');
        return;
      }

      // Fetch leaderboard for rank
      const leaderboardRes = await fetch(`${API_URL}/api/leaderboard`, {
        credentials: 'include',
      });

      const storedUser = localStorage.getItem('ctf_user');
      const username = storedUser ? JSON.parse(storedUser).username : 'Unknown';

      if (flagsRes.ok) {
        const flagsData = await flagsRes.json();
        const flags: CapturedFlag[] = (flagsData.flags || flagsData || []).map(
          (f: Record<string, unknown>) => ({
            flag_name: (f.flag_name as string) || (f.name as string) || 'Unknown',
            domain: (f.domain as string) || 'General',
            points: (f.points_value as number) || (f.points as number) || 0,
            is_grand: (f.is_grand as boolean) || (f.is_grand_flag as boolean) || false,
            submitted_at: f.submitted_at as string,
          })
        );

        let rank = 0;
        let total_points = 0;

        if (leaderboardRes.ok) {
          const lbData = await leaderboardRes.json();
          const leaderboard = lbData.leaderboard || lbData || [];
          const userEntry = leaderboard.find(
            (e: Record<string, unknown>) =>
              (e.username as string)?.toLowerCase() === username.toLowerCase()
          );
          if (userEntry) {
            rank = (userEntry.rank as number) || 0;
            total_points =
              (userEntry.total_points as number) ||
              (userEntry.score as number) ||
              0;
          }
        }

        // If we couldn't find rank from leaderboard, calculate from flags
        if (total_points === 0) {
          total_points = flags.reduce((sum, f) => sum + f.points, 0);
        }

        setStats({ username, total_points, rank, flags });
      } else {
        setError('Failed to load stats');
      }
    } catch {
      setError('Network error');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    // Check auth
    const storedUser = localStorage.getItem('ctf_user');
    if (!storedUser) {
      router.push('/login');
      return;
    }
    fetchStats();
  }, [fetchStats, router]);

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center">
        <span className="font-mono text-text-dim animate-pulse">
          LOADING DASHBOARD...
        </span>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center">
        <span className="font-mono text-accent-red">{error}</span>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] px-4 py-8 sm:py-12 max-w-7xl mx-auto">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="font-display text-2xl sm:text-3xl text-accent-blue glow-blue uppercase tracking-wider mb-8"
      >
        Dashboard
      </motion.h1>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: User Stats */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="lg:col-span-3 space-y-6"
        >
          {/* User Info Card */}
          <div className="panel p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <div className="font-mono text-xs text-text-secondary uppercase tracking-wider mb-1">
                  Operative
                </div>
                <div className="font-display text-2xl text-text-primary">
                  {stats?.username}
                </div>
              </div>

              <div className="flex gap-6">
                <div className="text-center">
                  <div className="font-display text-3xl sm:text-4xl text-accent-cyan glow-cyan tabular-nums">
                    {stats?.total_points.toLocaleString() || 0}
                  </div>
                  <div className="font-mono text-xs text-text-secondary uppercase tracking-wider mt-1">
                    Points
                  </div>
                </div>

                <div className="text-center">
                  <div className="font-display text-3xl sm:text-4xl text-accent-green tabular-nums">
                    {stats?.rank ? `#${stats.rank}` : '--'}
                  </div>
                  <div className="font-mono text-xs text-text-secondary uppercase tracking-wider mt-1">
                    Rank
                  </div>
                </div>

                <div className="text-center">
                  <div className="font-display text-3xl sm:text-4xl text-text-primary tabular-nums">
                    {stats?.flags.length || 0}
                  </div>
                  <div className="font-mono text-xs text-text-secondary uppercase tracking-wider mt-1">
                    Flags
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Captured Flags List */}
          <div className="panel p-6">
            <h3 className="font-display text-lg text-accent-blue uppercase tracking-wider mb-4">
              Captured Flags
            </h3>

            {stats?.flags.length === 0 ? (
              <div className="font-mono text-sm text-text-dim py-4 text-center">
                No flags captured yet. Start solving challenges!
              </div>
            ) : (
              <div className="space-y-2">
                {stats?.flags.map((flag, idx) => (
                  <motion.div
                    key={flag.flag_name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className={`flex items-center justify-between px-3 py-2 rounded border ${
                      flag.is_grand
                        ? 'border-accent-gold/40 bg-accent-gold/5 grand-flag-row'
                        : 'border-border-glow/30 bg-bg-panel/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-sm text-text-primary truncate">
                        {flag.flag_name}
                      </span>
                      {flag.is_grand && <GrandFlagBadge />}
                    </div>
                    <div className="flex items-center gap-4 flex-shrink-0">
                      <span className="font-mono text-xs text-text-secondary">
                        {flag.domain}
                      </span>
                      <span className="font-display text-sm text-accent-cyan tabular-nums">
                        +{flag.points}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Right: Flag Submit + Timer */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="lg:col-span-2 space-y-6"
        >
          <FlagSubmitForm onFlagSubmitted={fetchStats} />
          <CountdownTimer />
        </motion.div>
      </div>
    </div>
  );
}
