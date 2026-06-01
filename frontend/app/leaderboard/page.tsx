'use client';

import LeaderboardBoard from '../components/LeaderboardBoard';
import GrandFlagAlert from '../components/GrandFlagAlert';
import { motion } from 'framer-motion';

export default function LeaderboardPage() {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] px-4 py-8 sm:py-12">
      {/* Grand Flag Alert overlay */}
      <GrandFlagAlert />

      {/* Title */}
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="font-display text-3xl sm:text-4xl md:text-5xl text-accent-blue glow-blue uppercase tracking-wider text-center mb-8 sm:mb-12"
      >
        Leaderboard
      </motion.h1>

      {/* Leaderboard Board */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <LeaderboardBoard />
      </motion.div>
    </div>
  );
}
