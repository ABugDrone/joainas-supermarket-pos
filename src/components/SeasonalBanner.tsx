import React from 'react';
import { getActiveSeasonalMessage } from '../utils/seasonalMessages';

interface SeasonalBannerProps {
  now?: Date;
}

/** A thin passing greeting, never a popup and never blocking the workspace. */
export const SeasonalBanner: React.FC<SeasonalBannerProps> = ({ now }) => {
  const message = React.useMemo(() => getActiveSeasonalMessage(now || new Date()), [now]);
  if (!message) return null;

  return (
    <div
      className="w-full overflow-hidden border-b border-emerald-500/30 bg-emerald-500/10"
      role="status"
      aria-live="polite"
    >
      <style>{`
        @keyframes senior-citizen-seasonal-pass {
          from { transform: translateX(100%); }
          to { transform: translateX(-100%); }
        }
        .senior-citizen-seasonal-pass {
          animation: senior-citizen-seasonal-pass 42s linear infinite;
          white-space: nowrap;
        }
        @media (prefers-reduced-motion: reduce) {
          .senior-citizen-seasonal-pass { animation: none; }
        }
      `}</style>
      <div className="senior-citizen-seasonal-pass py-1.5 text-center text-xs font-semibold text-emerald-700 dark:text-emerald-300">
        {message.lead} &nbsp;{message.message}&nbsp; {message.trail}
      </div>
    </div>
  );
};
