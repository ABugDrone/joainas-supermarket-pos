import React from 'react';
import { Printer, X, BookOpen, Image as ImageIcon, FileDown } from 'lucide-react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { LedgerView } from '../utils/ledger';
import { LedgerPaper } from './LedgerPaper';
import { playPOSBeep, pickReceiptSavePath, writeBinaryFile } from '../utils/storage';
import { formatMoney } from '../utils/currency';
import { useToast } from './Toast';

interface LedgerModalProps {
  view: LedgerView;
  periodLabel: string;
  currency?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const LedgerModal: React.FC<LedgerModalProps> = ({
  view,
  periodLabel,
  currency,
  isOpen,
  onClose,
}) => {
  const { showToast } = useToast();
  if (!isOpen) return null;

  const safeLabel = periodLabel.replace(/[^\w-]+/g, '_');
  const fileName = `Sales_Journal_${view.mode}_${safeLabel}`;

  const handlePrint = () => {
    playPOSBeep();
    window.print();
  };

  const exportImage = async (kind: 'png' | 'pdf') => {
    const node = document.getElementById('printable-ledger');
    if (!node) return;
    try {
      const dataUrl = await toPng(node, { backgroundColor: '#ffffff', pixelRatio: 2 });
      if (kind === 'png') {
        const bytes = new Uint8Array(atob(dataUrl.split(',')[1]).split('').map((c) => c.charCodeAt(0)));
        const path = await pickReceiptSavePath(`${fileName}.png`, 'png');
        if (!path) return;
        await writeBinaryFile(path, bytes);
      } else {
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const imgWidth = 190;
        const imgHeight = (node.offsetHeight / node.offsetWidth) * imgWidth;
        pdf.addImage(dataUrl, 'PNG', 10, 10, imgWidth, imgHeight);
        const path = await pickReceiptSavePath(`${fileName}.pdf`, 'pdf');
        if (!path) return;
        await writeBinaryFile(path, new Uint8Array(pdf.output('arraybuffer')));
      }
      showToast(`Sales Journal saved as ${kind.toUpperCase()}.`, 'success');
    } catch (e) {
      console.error('Sales Journal export failed', e);
      showToast(`Failed to export sales journal as ${kind.toUpperCase()}.`, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden my-8 animate-fadeIn">
        <div className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[var(--accent-color)]/10 text-[var(--accent-color)]">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">Sales Journal Preview</h3>
              <p className="text-sm text-[var(--text-muted)]">{periodLabel}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-6 pb-0">
          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-color)] hover:bg-[var(--accent-hover)] py-3 px-4 text-sm font-semibold text-white shadow-sm transition"
          >
            <Printer className="w-4 h-4" />
            Print (A4)
          </button>
          <button
            onClick={() => void exportImage('png')}
            className="flex items-center justify-center gap-2 rounded-xl bg-[var(--bg-app)] hover:bg-[var(--bg-hover)] py-3 px-4 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border-color)] transition"
          >
            <ImageIcon className="w-4 h-4" />
            Save as PNG
          </button>
          <button
            onClick={() => void exportImage('pdf')}
            className="flex items-center justify-center gap-2 rounded-xl bg-[var(--bg-app)] hover:bg-[var(--bg-hover)] py-3 px-4 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border-color)] transition"
          >
            <FileDown className="w-4 h-4" />
            Save as PDF
          </button>
        </div>

        <div className="overflow-y-auto max-h-[60vh] bg-[var(--bg-app)] p-6 m-6 rounded-xl border border-[var(--border-color)] flex flex-col items-center shadow-inner">
          <div className="w-full flex items-center justify-between text-xs text-[var(--text-muted)] mb-3 px-1">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--success)]" />
              A4 Paper
            </span>
            <span>Closing balance: {formatMoney(view.closing, currency)}</span>
          </div>
          <div className="financial-statement-scale origin-top scale-[0.85]">
            <LedgerPaper
              id="printable-ledger"
              view={view}
              periodLabel={periodLabel}
              currency={currency}
            />
          </div>
        </div>

        <div className="flex items-center justify-between px-6 py-3 text-xs text-[var(--text-muted)] border-t border-[var(--border-color)]">
          <span>Paper: <strong className="text-[var(--text-secondary)]">A4 (210 × 297 mm)</strong></span>
          <span>Traditional four-column sales journal</span>
        </div>
      </div>
    </div>
  );
};
