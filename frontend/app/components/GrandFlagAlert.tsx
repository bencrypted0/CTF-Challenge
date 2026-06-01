'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const WS_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace('http', 'ws') ||
  'ws://localhost:8000';

export default function GrandFlagAlert() {
  const [winner, setWinner] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  const connectWs = useCallback(() => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(`${WS_URL}/ws/leaderboard`);
    } catch {
      return;
    }

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        const eventType = message.type || message.event;
        if (eventType === 'grand_flag_captured') {
          const payload = message.data || {};
          setWinner(payload.username || payload.user || 'Unknown');
          setVisible(true);
        }
      } catch {
        // ignore parse errors
      }
    };

    ws.onclose = () => {
      // Reconnect after 5 seconds
      setTimeout(connectWs, 5000);
    };

    return () => {
      ws.close();
    };
  }, []);

  useEffect(() => {
    const cleanup = connectWs();
    return cleanup;
  }, [connectWs]);

  // Auto-dismiss after 5 seconds
  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => setVisible(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setVisible(false)}
        >
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', damping: 15, stiffness: 200 }}
            className="panel border-accent-gold p-10 sm:p-16 text-center max-w-lg mx-4"
            style={{
              boxShadow:
                '0 0 60px rgba(255,215,0,0.3), 0 0 120px rgba(255,215,0,0.15), inset 0 0 40px rgba(255,215,0,0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-5xl sm:text-6xl mb-6"
            >
              🏆
            </motion.div>

            <h2 className="font-display text-2xl sm:text-3xl text-accent-gold glow-gold uppercase tracking-wider mb-4">
              Grand Flag Captured!
            </h2>

            <div className="font-mono text-xl text-text-primary mb-2">
              {winner}
            </div>

            <div className="font-mono text-sm text-text-secondary">
              has claimed the ultimate prize
            </div>

            <motion.div
              className="mt-6 h-0.5 bg-gradient-to-r from-transparent via-accent-gold to-transparent"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
