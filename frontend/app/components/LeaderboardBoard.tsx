'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import LeaderboardRow, { LeaderboardEntry } from './LeaderboardRow';
import { playScoreSound, playGrandFanfare } from '../utils/audio';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const WS_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace('http', 'ws') ||
  'ws://localhost:8000';

type AnimationPhase = 'IDLE' | 'WIPE_OUT';

export default function LeaderboardBoard() {
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [displayData, setDisplayData] = useState<LeaderboardEntry[]>([]);
  const [animationPhase, setAnimationPhase] = useState<AnimationPhase>('IDLE');
  const [version, setVersion] = useState(0);
  const [containerHeight, setContainerHeight] = useState<number | string>('auto');
  const containerRef = useRef<HTMLDivElement>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [grandFlash, setGrandFlash] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const updateQueueRef = useRef<LeaderboardEntry[][]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const reconnectAttemptRef = useRef(0);
  const animatingRef = useRef(false);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval>>();
  const playSoundTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  // Fetch initial leaderboard data
  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/leaderboard`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        const entries: LeaderboardEntry[] = (data.leaderboard || data || []).map(
          (entry: Record<string, unknown>, idx: number) => ({
            rank: (entry.rank as number) || idx + 1,
            username: entry.username as string,
            flags_captured: (entry.flags_captured as number) || 0,
            total_points: (entry.total_points as number) || (entry.score as number) || 0,
            has_grand_flag: (entry.has_grand_flag as boolean) || false,
          })
        );
        setLeaderboardData(entries);
        setDisplayData(entries);
        setIsLoading(false);
      }
    } catch {
      setIsLoading(false);
    }
  }, []);

  // Animation sequence
  const runAnimationSequence = useCallback(
    (newData: LeaderboardEntry[]) => {
      if (animatingRef.current) {
        updateQueueRef.current.push(newData);
        return;
      }

      animatingRef.current = true;
      setAnimationPhase('WIPE_OUT');

      // Lock the height of the leaderboard container to avoid collapsing/stretching during transition
      if (containerRef.current) {
        setContainerHeight(containerRef.current.offsetHeight);
      }

      // Increment version to unmount/exit the old list and trigger the entrance animation for the new list
      setVersion((v) => v + 1);
      setDisplayData(newData);
      setLeaderboardData(newData);

      // Animation duration calculation:
      // Swipe-out takes 350ms.
      // Sequential entries take (length * 100ms) stagger delay.
      // Settle time for entrance / glow pulse animation is 700ms.
      const totalDuration = 350 + (newData.length * 100) + 700;

      setTimeout(() => {
        setAnimationPhase('IDLE');
        setContainerHeight('auto'); // Unlock height
        animatingRef.current = false;

        // Process queued updates
        if (updateQueueRef.current.length > 0) {
          const next = updateQueueRef.current.shift()!;
          runAnimationSequence(next);
        }
      }, totalDuration);
    },
    []
  );

  // WebSocket connection with reconnect
  const connectWebSocket = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    try {
      const ws = new WebSocket(`${WS_URL}/ws/leaderboard`);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        reconnectAttemptRef.current = 0;
        // Clear fallback polling when connected
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = undefined;
        }
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          const eventType = message.type || message.event;

          if (eventType === 'leaderboard_update') {
            const entries: LeaderboardEntry[] = (
              message.data ||
              message.leaderboard ||
              []
            ).map((entry: Record<string, unknown>, idx: number) => ({
              rank: (entry.rank as number) || idx + 1,
              username: entry.username as string,
              flags_captured: (entry.flags_captured as number) || 0,
              total_points: (entry.total_points as number) || (entry.score as number) || 0,
              has_grand_flag: (entry.has_grand_flag as boolean) || false,
            }));

            runAnimationSequence(entries);

            // Debounce normal flag sound to see if a grand flag event immediately follows
            if (playSoundTimeoutRef.current) clearTimeout(playSoundTimeoutRef.current);
            playSoundTimeoutRef.current = setTimeout(() => {
              playScoreSound();
            }, 100);
          }

          if (
            eventType === 'grand_flag_captured'
          ) {
            // Cancel normal flag capture sound in favor of the grand fanfare
            if (playSoundTimeoutRef.current) {
              clearTimeout(playSoundTimeoutRef.current);
              playSoundTimeoutRef.current = undefined;
            }
            playGrandFanfare();
            setGrandFlash(true);
            setTimeout(() => setGrandFlash(false), 3600);
          }
        } catch {
          // ignore parse errors
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        wsRef.current = null;

        // Exponential backoff reconnect
        const delay = Math.min(
          1000 * Math.pow(2, reconnectAttemptRef.current),
          30000
        );
        reconnectAttemptRef.current++;

        reconnectTimeoutRef.current = setTimeout(connectWebSocket, delay);

        // Start fallback polling
        if (!pollIntervalRef.current) {
          pollIntervalRef.current = setInterval(fetchLeaderboard, 30000);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch {
      // Start fallback polling if WS creation fails
      if (!pollIntervalRef.current) {
        pollIntervalRef.current = setInterval(fetchLeaderboard, 30000);
      }
    }
  }, [fetchLeaderboard, runAnimationSequence]);

  // Mount: fetch initial + connect WS
  useEffect(() => {
    fetchLeaderboard();
    connectWebSocket();

    return () => {
      wsRef.current?.close();
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [fetchLeaderboard, connectWebSocket]);

  return (
    <div
      className={`panel p-0 overflow-hidden w-full max-w-3xl mx-auto ${
        grandFlash ? 'gold-flash' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 sm:px-5 pt-4 pb-3">
        <div className="grid grid-cols-[3rem_1fr_4rem_5rem] sm:grid-cols-[4rem_1fr_5rem_6rem] gap-2 w-full items-center">
          <span className="font-display text-xs uppercase tracking-[0.2em] text-accent-cyan">
            Rank
          </span>
          <span className="font-display text-xs uppercase tracking-[0.2em] text-accent-cyan">
            Player
          </span>
          <span className="font-display text-xs uppercase tracking-[0.2em] text-accent-cyan text-center">
            Flags
          </span>
          <span className="font-display text-xs uppercase tracking-[0.2em] text-accent-cyan text-right">
            Score
          </span>
        </div>

        {/* Connection status */}
        <div className="flex items-center gap-1.5 ml-4 flex-shrink-0">
          <span
            className={isConnected ? 'live-dot' : 'reconnecting-dot'}
          />
          <span
            className={`font-mono text-[10px] uppercase tracking-wider ${
              isConnected ? 'text-accent-green' : 'text-accent-red'
            }`}
          >
            {isConnected ? 'LIVE' : 'RECONNECTING'}
          </span>
        </div>
      </div>

      {/* Separator */}
      <div className="h-px bg-gradient-to-r from-transparent via-border-glow to-transparent" />

      {/* Leaderboard Rows */}
      <div 
        ref={containerRef}
        style={{ height: containerHeight }}
        className="min-h-[200px] transition-[height] duration-300"
      >
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <span className="font-mono text-text-dim text-sm animate-pulse">
              LOADING LEADERBOARD...
            </span>
          </div>
        ) : displayData.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <span className="font-mono text-text-dim text-sm">
              NO ENTRIES YET — BE THE FIRST TO SCORE
            </span>
          </div>
        ) : (
          <ul className="divide-y divide-border-glow/30">
            <AnimatePresence mode="wait">
              {displayData.map((entry, idx) => (
                <LeaderboardRow
                  key={`${version}-${entry.username}`}
                  rank={entry.rank}
                  username={entry.username}
                  flags_captured={entry.flags_captured}
                  total_points={entry.total_points}
                  has_grand_flag={entry.has_grand_flag}
                  index={idx}
                />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
}
