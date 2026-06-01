'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import CountdownTimer from './components/CountdownTimer';
import { useEffect, useState } from 'react';

export default function HomePage() {
  const [isAuthed, setIsAuthed] = useState(false);

  useEffect(() => {
    const user = localStorage.getItem('ctf_user');
    setIsAuthed(!!user);
  }, []);

  return (
    <div className="relative min-h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center px-4 overflow-hidden">
      {/* Grid background */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(0,170,255,0.3) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,170,255,0.3) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
        }}
      />

      {/* Radial vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#010409_80%)]" />

      {/* Content */}
      <div className="relative z-10 text-center max-w-3xl mx-auto">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          <h1 className="font-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-accent-blue glow-blue uppercase tracking-wider leading-tight">
            Capture
            <br />
            The Flag
          </h1>
        </motion.div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="font-mono text-lg sm:text-xl text-accent-cyan glow-cyan tracking-[0.3em] uppercase mt-4 mb-6"
        >
          Hack. Solve. Conquer.
        </motion.p>

        {/* Description */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="font-mono text-sm sm:text-base text-text-secondary max-w-xl mx-auto mb-10 leading-relaxed"
        >
          Enter the arena. Solve challenges across multiple domains, capture
          flags, climb the leaderboard, and prove your mastery. The clock is
          ticking — every second counts.
        </motion.p>

        {/* Countdown Timer */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.7 }}
          className="mb-10 max-w-md mx-auto"
        >
          <CountdownTimer />
        </motion.div>

        {/* CTA Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.9 }}
        >
          <Link
            href={isAuthed ? '/dashboard' : '/login'}
            className="inline-block btn-primary text-lg sm:text-xl px-8 sm:px-12 py-4 tracking-[0.2em] font-display"
          >
            [ Enter Competition ]
          </Link>
        </motion.div>

        {/* Decorative line */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.2, delay: 1.1 }}
          className="mt-16 h-px bg-gradient-to-r from-transparent via-accent-blue/40 to-transparent max-w-lg mx-auto"
        />

        {/* Stats hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1.3 }}
          className="mt-6 flex justify-center gap-8 sm:gap-12"
        >
          {[
            { label: 'Flags', icon: '🚩' },
            { label: 'Players', icon: '⚔️' },
            { label: 'Domains', icon: '🔒' },
          ].map((item) => (
            <div key={item.label} className="text-center">
              <div className="text-2xl mb-1">{item.icon}</div>
              <div className="font-display text-xs uppercase tracking-widest text-text-dim">
                {item.label}
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
