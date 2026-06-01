'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

type Tab = 'users' | 'submissions' | 'flags' | 'timer';

interface UserRecord {
  id?: string;
  username: string;
  score?: number;
  total_points?: number;
  flags_captured?: number;
  created_at?: string;
  is_admin?: boolean;
}

interface SubmissionRecord {
  id?: string;
  username?: string;
  user?: string;
  flag_attempted?: string;
  flag_name?: string;
  correct: boolean;
  points?: number;
  submitted_at?: string;
  timestamp?: string;
}

interface FlagRecord {
  id?: string;
  name: string;
  domain: string;
  points: number;
  is_grand: boolean;
  flag_value?: string;
}

interface TimerInfo {
  next_reset?: string;
  seconds_until_reset?: number;
  interval_minutes?: number;
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [flags, setFlags] = useState<FlagRecord[]>([]);
  const [timerInfo, setTimerInfo] = useState<TimerInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New flag form
  const [newFlag, setNewFlag] = useState({
    name: '',
    flag_value: '',
    domain: '',
    points: 100,
    is_grand: false,
  });

  const router = useRouter();

  const checkAdmin = useCallback(async () => {
    const storedUser = localStorage.getItem('ctf_user');
    if (!storedUser) {
      router.push('/login');
      return false;
    }
    try {
      const user = JSON.parse(storedUser);
      if (!user.is_admin) {
        router.push('/dashboard');
        return false;
      }
    } catch {
      router.push('/login');
      return false;
    }
    return true;
  }, [router]);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/admin/users`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || data || []);
      } else if (res.status === 401 || res.status === 403) {
        router.push('/login');
      }
    } catch { /* ignore */ }
  }, [router]);

  const fetchSubmissions = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/admin/submissions`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data.submissions || data || []);
      }
    } catch { /* ignore */ }
  }, []);

  const fetchFlags = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/admin/flags`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setFlags(data.flags || data || []);
      }
    } catch { /* ignore */ }
  }, []);

  const fetchTimer = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/timer/next-reset`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setTimerInfo(data);
      }
    } catch { /* ignore */ }
  }, []);

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([fetchUsers(), fetchSubmissions(), fetchFlags(), fetchTimer()]);
    setIsLoading(false);
  }, [fetchUsers, fetchSubmissions, fetchFlags, fetchTimer]);

  useEffect(() => {
    (async () => {
      const isAdmin = await checkAdmin();
      if (isAdmin) fetchAll();
    })();
  }, [checkAdmin, fetchAll]);

  const handleAddFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        flag_name: newFlag.name,
        flag_string: newFlag.flag_value,
        points_value: newFlag.points,
        domain: newFlag.domain,
        is_grand_flag: newFlag.is_grand,
      };
      const res = await fetch(`${API_URL}/api/admin/flags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showMessage('success', 'Flag added successfully');
        setNewFlag({ name: '', flag_value: '', domain: '', points: 100, is_grand: false });
        fetchFlags();
      } else {
        const data = await res.json();
        let errorMsg = 'Failed to add flag';
        if (typeof data.detail === 'string') {
          errorMsg = data.detail;
        } else if (Array.isArray(data.detail)) {
          errorMsg = data.detail.map((err: any) => `${err.loc[err.loc.length - 1]}: ${err.msg}`).join(', ');
        } else if (data.message) {
          errorMsg = data.message;
        }
        showMessage('error', errorMsg);
      }
    } catch {
      showMessage('error', 'Network error');
    }
  };

  const handleDeleteFlag = async (flagId: string) => {
    if (!confirm('Are you sure you want to delete this flag?')) return;
    try {
      const res = await fetch(`${API_URL}/api/admin/flags/${flagId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        showMessage('success', 'Flag deleted');
        fetchFlags();
      } else {
        showMessage('error', 'Failed to delete flag');
      }
    } catch {
      showMessage('error', 'Network error');
    }
  };

  const handleResetTimer = async () => {
    try {
      const res = await fetch(`${API_URL}/api/admin/reset-timer`, {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        showMessage('success', 'Timer reset');
        fetchTimer();
      } else {
        showMessage('error', 'Failed to reset timer');
      }
    } catch {
      showMessage('error', 'Network error');
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'users', label: 'Users' },
    { key: 'submissions', label: 'Submissions' },
    { key: 'flags', label: 'Flags' },
    { key: 'timer', label: 'Timer' },
  ];

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center">
        <span className="font-mono text-text-dim animate-pulse">
          LOADING ADMIN PANEL...
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] px-4 py-8 sm:py-12 max-w-7xl mx-auto">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="font-display text-2xl sm:text-3xl text-accent-blue glow-blue uppercase tracking-wider mb-8"
      >
        Admin Panel
      </motion.h1>

      {/* Message */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`mb-4 p-3 rounded border font-mono text-sm ${
              message.type === 'success'
                ? 'border-accent-green/40 bg-accent-green/5 text-accent-green'
                : 'border-accent-red/40 bg-accent-red/5 text-accent-red'
            }`}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`font-display text-sm uppercase tracking-wider px-4 py-2 rounded transition-all whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-accent-blue/15 text-accent-cyan border border-accent-blue/40'
                : 'text-text-secondary border border-transparent hover:text-text-primary hover:border-border-glow'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="panel p-0 overflow-hidden">
        {/* USERS TAB */}
        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border-glow">
                  <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                    Username
                  </th>
                  <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                    Score
                  </th>
                  <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                    Flags
                  </th>
                  <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                    Created
                  </th>
                  <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                    Admin
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, idx) => (
                  <tr
                    key={user.username}
                    className={`border-b border-border-glow/30 ${
                      idx % 2 === 0 ? 'bg-bg-panel/50' : 'bg-bg-card/50'
                    }`}
                  >
                    <td className="font-mono text-sm text-text-primary px-4 py-2.5">
                      {user.username}
                    </td>
                    <td className="font-mono text-sm text-accent-cyan px-4 py-2.5 tabular-nums">
                      {(user.total_points || user.score || 0).toLocaleString()}
                    </td>
                    <td className="font-mono text-sm text-text-secondary px-4 py-2.5">
                      {user.flags_captured || 0}
                    </td>
                    <td className="font-mono text-xs text-text-dim px-4 py-2.5">
                      {user.created_at
                        ? new Date(user.created_at).toLocaleDateString()
                        : '--'}
                    </td>
                    <td className="font-mono text-xs px-4 py-2.5">
                      {user.is_admin ? (
                        <span className="text-accent-gold">YES</span>
                      ) : (
                        <span className="text-text-dim">no</span>
                      )}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center font-mono text-sm text-text-dim py-8">
                      No users found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* SUBMISSIONS TAB */}
        {activeTab === 'submissions' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border-glow">
                  <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                    User
                  </th>
                  <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                    Flag
                  </th>
                  <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                    Status
                  </th>
                  <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                    Points
                  </th>
                  <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((sub, idx) => (
                  <tr
                    key={`${sub.username || sub.user}-${sub.submitted_at || sub.timestamp}-${idx}`}
                    className={`border-b border-border-glow/30 ${
                      idx % 2 === 0 ? 'bg-bg-panel/50' : 'bg-bg-card/50'
                    }`}
                  >
                    <td className="font-mono text-sm text-text-primary px-4 py-2.5">
                      {sub.username || sub.user}
                    </td>
                    <td className="font-mono text-sm text-text-secondary px-4 py-2.5 max-w-[200px] truncate">
                      {sub.flag_name || sub.flag_attempted || '--'}
                    </td>
                    <td className="font-mono text-xs px-4 py-2.5">
                      {sub.correct ? (
                        <span className="text-accent-green">✓ CORRECT</span>
                      ) : (
                        <span className="text-accent-red">✗ WRONG</span>
                      )}
                    </td>
                    <td className="font-mono text-sm text-accent-cyan px-4 py-2.5 tabular-nums">
                      {sub.correct ? `+${sub.points || 0}` : '0'}
                    </td>
                    <td className="font-mono text-xs text-text-dim px-4 py-2.5">
                      {sub.submitted_at || sub.timestamp
                        ? new Date(
                            (sub.submitted_at || sub.timestamp)!
                          ).toLocaleString()
                        : '--'}
                    </td>
                  </tr>
                ))}
                {submissions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center font-mono text-sm text-text-dim py-8">
                      No submissions yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* FLAGS TAB */}
        {activeTab === 'flags' && (
          <div>
            {/* Add Flag Form */}
            <div className="p-4 border-b border-border-glow">
              <h3 className="font-display text-sm text-accent-blue uppercase tracking-wider mb-3">
                Add New Flag
              </h3>
              <form onSubmit={handleAddFlag} className="flex flex-wrap gap-3 items-end">
                <div className="flex-1 min-w-[150px]">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-text-secondary mb-1">
                    Name
                  </label>
                  <input
                    type="text"
                    value={newFlag.name}
                    onChange={(e) =>
                      setNewFlag({ ...newFlag, name: e.target.value })
                    }
                    className="input-field !py-1.5 !text-sm"
                    placeholder="Flag name"
                    required
                  />
                </div>
                <div className="flex-1 min-w-[200px]">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-text-secondary mb-1">
                    Flag Value
                  </label>
                  <input
                    type="text"
                    value={newFlag.flag_value}
                    onChange={(e) =>
                      setNewFlag({ ...newFlag, flag_value: e.target.value })
                    }
                    className="input-field !py-1.5 !text-sm"
                    placeholder="CTF{...}"
                    required
                  />
                </div>
                <div className="w-[120px]">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-text-secondary mb-1">
                    Domain
                  </label>
                  <input
                    type="text"
                    value={newFlag.domain}
                    onChange={(e) =>
                      setNewFlag({ ...newFlag, domain: e.target.value })
                    }
                    className="input-field !py-1.5 !text-sm"
                    placeholder="Web"
                    required
                  />
                </div>
                <div className="w-[80px]">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-text-secondary mb-1">
                    Points
                  </label>
                  <input
                    type="number"
                    value={newFlag.points}
                    onChange={(e) =>
                      setNewFlag({ ...newFlag, points: parseInt(e.target.value) || 0 })
                    }
                    className="input-field !py-1.5 !text-sm"
                    min={0}
                    required
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer pb-1">
                  <input
                    type="checkbox"
                    checked={newFlag.is_grand}
                    onChange={(e) =>
                      setNewFlag({ ...newFlag, is_grand: e.target.checked })
                    }
                    className="accent-accent-gold"
                  />
                  <span className="font-mono text-xs text-accent-gold">Grand</span>
                </label>
                <button type="submit" className="btn-primary !py-1.5 !px-4 text-xs">
                  Add Flag
                </button>
              </form>
            </div>

            {/* Flags Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border-glow">
                    <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                      Name
                    </th>
                    <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                      Flag String
                    </th>
                    <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                      Domain
                    </th>
                    <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                      Points
                    </th>
                    <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                      Grand
                    </th>
                    <th className="font-display text-xs uppercase tracking-wider text-accent-cyan px-4 py-3">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {flags.map((flag, idx) => (
                    <tr
                      key={flag.id || flag.name}
                      className={`border-b border-border-glow/30 ${
                        idx % 2 === 0 ? 'bg-bg-panel/50' : 'bg-bg-card/50'
                      } ${flag.is_grand ? 'grand-flag-row' : ''}`}
                    >
                      <td className="font-mono text-sm text-text-primary px-4 py-2.5">
                        {flag.name}
                      </td>
                      <td className="font-mono text-xs text-accent-cyan/95 px-4 py-2.5">
                        <code>{flag.flag_value || '--'}</code>
                      </td>
                      <td className="font-mono text-sm text-text-secondary px-4 py-2.5">
                        {flag.domain}
                      </td>
                      <td className="font-mono text-sm text-accent-cyan px-4 py-2.5 tabular-nums">
                        {flag.points}
                      </td>
                      <td className="font-mono text-xs px-4 py-2.5">
                        {flag.is_grand ? (
                          <span className="text-accent-gold">👑 YES</span>
                        ) : (
                          <span className="text-text-dim">no</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          onClick={() => flag.id && handleDeleteFlag(flag.id)}
                          className="btn-danger !py-1 !px-2 text-[10px]"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {flags.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center font-mono text-sm text-text-dim py-8">
                        No flags configured
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TIMER TAB */}
        {activeTab === 'timer' && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-bg-panel/50 rounded p-4 border border-border-glow/30">
                <div className="font-mono text-xs text-text-secondary uppercase tracking-wider mb-1">
                  Seconds Until Reset
                </div>
                <div className="font-display text-2xl text-accent-cyan tabular-nums">
                  {timerInfo?.seconds_until_reset !== undefined
                    ? timerInfo.seconds_until_reset
                    : '--'}
                </div>
              </div>
              <div className="bg-bg-panel/50 rounded p-4 border border-border-glow/30">
                <div className="font-mono text-xs text-text-secondary uppercase tracking-wider mb-1">
                  Next Reset
                </div>
                <div className="font-mono text-sm text-text-primary">
                  {timerInfo?.next_reset
                    ? new Date(timerInfo.next_reset).toLocaleString()
                    : '--'}
                </div>
              </div>
            </div>

            <button onClick={handleResetTimer} className="btn-danger">
              Reset Timer Now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
