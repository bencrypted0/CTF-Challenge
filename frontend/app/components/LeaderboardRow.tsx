'use client';

import { motion } from 'framer-motion';

export interface LeaderboardEntry {
  rank: number;
  username: string;
  flags_captured: number;
  total_points: number;
  has_grand_flag: boolean;
}

interface LeaderboardRowProps extends LeaderboardEntry {
  index: number;
}

export default function LeaderboardRow({
  rank,
  username,
  flags_captured,
  total_points,
  has_grand_flag,
  index,
}: LeaderboardRowProps) {
  const getRankColor = () => {
    switch (rank) {
      case 1:
        return 'text-accent-green glow-green';
      case 2:
        return 'text-accent-blue';
      case 3:
        return 'text-accent-cyan';
      default:
        return 'text-text-secondary';
    }
  };

  const getRankDisplay = () => {
    switch (rank) {
      case 1:
        return '①';
      case 2:
        return '②';
      case 3:
        return '③';
      default:
        return `#${rank}`;
    }
  };

  const glowColor = has_grand_flag ? '#ffd700' : '#00e5ff';

  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: -30 }}
      animate={{
        opacity: 1,
        x: 0,
        filter: [
          'drop-shadow(0 0 0px rgba(0, 229, 255, 0))',
          `drop-shadow(0 0 8px ${glowColor})`,
          'drop-shadow(0 0 0px rgba(0, 229, 255, 0))',
        ],
      }}
      exit={{
        opacity: 0,
        x: -50,
        transition: { duration: 0.35, delay: 0, ease: 'easeIn' },
      }}
      transition={{
        x: { type: 'spring', stiffness: 100, damping: 15, delay: index * 0.1 },
        opacity: { duration: 0.3, delay: index * 0.1 },
        filter: { duration: 0.4, delay: index * 0.1 + 0.2, times: [0, 0.5, 1] },
        layout: { duration: 0.4 },
      }}
      className={`grid grid-cols-[3rem_1fr_4rem_5rem] sm:grid-cols-[4rem_1fr_5rem_6rem] items-center gap-2 px-3 sm:px-4 py-2.5 border-l-2 border-transparent transition-colors ${
        has_grand_flag ? 'grand-flag-row' : ''
      } ${index % 2 === 0 ? 'bg-bg-panel/50' : 'bg-bg-card/50'} ${
        has_grand_flag ? 'glow-gold' : ''
      }`}
    >
      {/* Rank */}
      <div className={`font-display text-lg ${getRankColor()}`}>
        {getRankDisplay()}
      </div>

      {/* Username */}
      <div className="font-mono text-sm sm:text-base text-text-primary truncate flex items-center gap-2">
        {has_grand_flag && <span className="text-sm">👑</span>}
        <span>{username}</span>
      </div>

      {/* Flags count */}
      <div className="font-mono text-xs sm:text-sm text-text-secondary text-center">
        {flags_captured}
        <span className="hidden sm:inline"> flags</span>
      </div>

      {/* Score */}
      <div className="font-display text-base sm:text-lg text-accent-cyan text-right tabular-nums">
        {total_points.toLocaleString()}
      </div>
    </motion.li>
  );
}
