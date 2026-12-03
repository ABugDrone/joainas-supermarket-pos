import React from 'react';
import { Lock, X } from 'lucide-react';

interface AccessLockedModalProps {
  feature: string;
  onClose: () => void;
}

/** Plain-language gate shown when a staff account opens a page it cannot use. */
export const AccessLockedModal: React.FC<AccessLockedModalProps> = ({ feature, onClose }) => {
  if (!feature) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-8 text-center shadow-2xl">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto mb-5 flex h-28 w-28 items-center justify-center rounded-full bg-[var(--warning-bg)] text-[var(--warning)]">
          <Lock className="h-16 w-16" strokeWidth={1.6} />
        </div>

        <h2 className="text-xl font-black uppercase tracking-wide text-[var(--text-primary)]">
          Only Admin can access this feature
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {feature} is locked for this account.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          Ask the Administrator to give your account access if you need it.
        </p>

        <button
          onClick={onClose}
          className="mt-7 w-full rounded-xl bg-[var(--accent-color)] py-3 text-sm font-bold text-white transition hover:bg-[var(--accent-hover)]"
        >
          Close
        </button>
      </div>
    </div>
  );
};
