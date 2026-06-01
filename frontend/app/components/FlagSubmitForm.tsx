'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface SubmitResult {
  type: 'success' | 'error';
  message: string;
  flagName?: string;
  points?: number;
  domain?: string;
}

export default function FlagSubmitForm({
  onFlagSubmitted,
}: {
  onFlagSubmitted?: () => void;
}) {
  const [flag, setFlag] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);

  // Auto-dismiss messages after 5 seconds
  useEffect(() => {
    if (result) {
      const timer = setTimeout(() => setResult(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [result]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flag.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setResult(null);

    try {
      const res = await fetch(`${API_URL}/api/flags/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ flag_string: flag.trim() }),
      });

      const data = await res.json();

      if (res.ok) {
        setResult({
          type: 'success',
          message: data.message || 'Flag captured!',
          flagName: data.flag_name || data.name,
          points: data.points,
          domain: data.domain,
        });
        setFlag('');
        onFlagSubmitted?.();
      } else {
        let errorMsg = 'Incorrect flag';
        if (typeof data.detail === 'string') {
          errorMsg = data.detail;
        } else if (Array.isArray(data.detail)) {
          errorMsg = data.detail.map((err: any) => `${err.loc[err.loc.length - 1]}: ${err.msg}`).join(', ');
        } else if (data.message) {
          errorMsg = data.message;
        }
        setResult({
          type: 'error',
          message: errorMsg,
        });
      }
    } catch {
      setResult({
        type: 'error',
        message: 'Network error. Check your connection.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="panel p-6">
      <h3 className="font-display text-lg text-accent-blue glow-blue uppercase tracking-wider mb-4">
        Submit Flag
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type="text"
            value={flag}
            onChange={(e) => setFlag(e.target.value)}
            placeholder="CTF{enter_flag_here}"
            className="input-field flag-input"
            disabled={isSubmitting}
            autoComplete="off"
            spellCheck={false}
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !flag.trim()}
          className={`btn-primary w-full font-display text-base tracking-wider ${
            isSubmitting ? 'opacity-50 cursor-wait' : ''
          } ${!flag.trim() ? 'opacity-30 cursor-not-allowed' : ''}`}
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center gap-2">
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="inline-block w-4 h-4 border-2 border-accent-blue border-t-transparent rounded-full"
              />
              SUBMITTING...
            </span>
          ) : (
            'SUBMIT FLAG'
          )}
        </button>
      </form>

      {/* Result message */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`mt-4 p-4 rounded border ${
              result.type === 'success'
                ? 'border-accent-green/40 bg-accent-green/5'
                : 'border-accent-red/40 bg-accent-red/5'
            }`}
          >
            {result.type === 'success' ? (
              <div className="space-y-1">
                <div className="font-display text-accent-green glow-green text-sm uppercase">
                  ✓ Flag Captured!
                </div>
                {result.flagName && (
                  <div className="font-mono text-text-primary text-sm">
                    {result.flagName}
                  </div>
                )}
                <div className="flex gap-4 text-xs font-mono">
                  {result.points !== undefined && (
                    <span className="text-accent-cyan">
                      +{result.points} pts
                    </span>
                  )}
                  {result.domain && (
                    <span className="text-text-secondary">{result.domain}</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="font-display text-accent-red text-sm uppercase">
                ✗ {result.message}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
