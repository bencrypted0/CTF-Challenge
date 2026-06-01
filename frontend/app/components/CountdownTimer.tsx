'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function CountdownTimer() {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [isExpired, setIsExpired] = useState(false);
  const [error, setError] = useState(false);

  const fetchResetTime = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/timer/next-reset`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        // Expect { seconds_until_reset: number } or { next_reset: ISO string }
        if (data.seconds_until_reset !== undefined) {
          setSecondsLeft(Math.max(0, Math.floor(data.seconds_until_reset)));
        } else if (data.next_reset) {
          const diff = Math.floor(
            (new Date(data.next_reset).getTime() - Date.now()) / 1000
          );
          setSecondsLeft(Math.max(0, diff));
        }
        setIsExpired(false);
        setError(false);
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    fetchResetTime();
  }, [fetchResetTime]);

  useEffect(() => {
    if (secondsLeft === null) return;

    if (secondsLeft <= 0) {
      setIsExpired(true);
      // Re-fetch after 30 seconds when timer hits 0
      const refetchTimeout = setTimeout(() => {
        fetchResetTime();
      }, 30000);
      return () => clearTimeout(refetchTimeout);
    }

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev === null || prev <= 0) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsLeft, fetchResetTime]);

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="panel p-6 text-center">
      <div className="font-display text-xs uppercase tracking-[0.3em] text-text-secondary mb-3">
        Next Machine Reset
      </div>

      {error ? (
        <div className="font-mono text-accent-red text-sm">
          UNABLE TO FETCH TIMER
        </div>
      ) : secondsLeft === null ? (
        <div className="font-mono text-text-dim text-lg">LOADING...</div>
      ) : isExpired ? (
        <motion.div
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
          className="font-display text-3xl sm:text-4xl text-accent-red tracking-wider"
        >
          RESETTING SOON...
        </motion.div>
      ) : (
        <motion.div
          key={secondsLeft}
          initial={{ scale: 1.02 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.15 }}
          className="font-display text-4xl sm:text-5xl text-accent-cyan glow-cyan tracking-[0.15em] tabular-nums"
        >
          {formatTime(secondsLeft)}
        </motion.div>
      )}
    </div>
  );
}
