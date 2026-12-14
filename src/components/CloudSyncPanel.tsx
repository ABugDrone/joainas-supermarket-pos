import React, { useEffect, useMemo, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import { Cloud, RefreshCw, Smartphone, CheckCircle2, LockKeyhole } from 'lucide-react';
import { CLOUD_CONFIG } from '../config/cloudSync';
import {
  BUSINESS_LIMIT_MESSAGE,
  canAddBusiness,
  createCloudPairing,
  isCloudSyncEnabled,
  loadCloudDevices,
  loadCloudOutbox,
  registerCloudDevice,
  setCloudSyncEnabled,
  tierForBusinessCount,
  type CloudDevice,
  type CloudPairing,
} from '../utils/cloudSync';
import { EDITION } from '../config/edition';
import { useToast } from './Toast';

interface CloudSyncPanelProps {
  businesses: Array<{ id: string; name: string }>;
  activeBusinessId: string;
  onSync: () => void | Promise<void>;
  syncing?: boolean;
}

const EULA_KEY = 'dirms_cloud_eula_v2';

export const CloudSyncPanel: React.FC<CloudSyncPanelProps> = ({
  businesses,
  activeBusinessId,
  onSync,
  syncing = false,
}) => {
  const { showToast } = useToast();
  const barcodeRef = useRef<SVGSVGElement | null>(null);
  const [enabled, setEnabled] = useState(() => isCloudSyncEnabled());
  const [accepted, setAccepted] = useState(() => {
    try {
      return localStorage.getItem(EULA_KEY) === EDITION.version;
    } catch {
      return false;
    }
  });
  const [devices, setDevices] = useState<CloudDevice[]>(() => loadCloudDevices());
  const [pairing, setPairing] = useState<CloudPairing | null>(null);
  const [pending, setPending] = useState(() => loadCloudOutbox().length);

  const businessName = useMemo(() => {
    const active = businesses.find((b) => b.id === activeBusinessId);
    return active?.name || EDITION.shortName;
  }, [businesses, activeBusinessId]);

  const tier = useMemo(() => tierForBusinessCount(businesses.length), [businesses.length]);
  const canAdd = canAddBusiness(businesses.length);

  useEffect(() => {
    setPending(loadCloudOutbox().length);
  }, [enabled, syncing]);

  useEffect(() => {
    if (!pairing || !barcodeRef.current) return;
    try {
      JsBarcode(barcodeRef.current, `${CLOUD_CONFIG.pairingHome}?pair=${pairing.token}`, {
        format: 'CODE128',
        displayValue: false,
        height: 58,
        width: 2,
        margin: 0,
        lineColor: '#0f172a',
        background: '#ffffff',
      });
    } catch {
      showToast('The connection code could not be drawn. Please try again.', 'error');
    }
  }, [pairing, showToast]);

  const handleEnable = () => {
    if (!accepted) {
      showToast('Please read and accept the yearly cloud agreement first.', 'warning');
      return;
    }
    setCloudSyncEnabled(true);
    const result = registerCloudDevice({
      id: 'this-computer',
      label: 'This computer',
      kind: 'computer',
    });
    setDevices(result.devices);
    setEnabled(true);
    showToast('Cloud Sync is on. This computer is connected.', 'success');
  };

  const handlePair = () => {
    const next = createCloudPairing(businessName, 'Phone');
    setPairing(next);
    showToast('Point the phone camera at the code to connect it.', 'success');
  };

  const handleConfirmPair = () => {
    if (!pairing) return;
    const result = registerCloudDevice({
      id: `paired-${pairing.token}`,
      label: `Phone for ${pairing.businessName}`,
      kind: 'paired',
    });
    setDevices(result.devices);
    if (!result.ok) showToast(result.message, 'warning');
    else showToast('Phone connected.', 'success');
  };

  const handleAccept = (checked: boolean) => {
    setAccepted(checked);
    try {
      if (checked) localStorage.setItem(EULA_KEY, EDITION.version);
      else localStorage.removeItem(EULA_KEY);
    } catch {
      // Acceptance still applies to this session if storage is unavailable.
    }
  };

  return (
    <div className="space-y-5 text-[var(--text-primary)]">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Cloud className="w-4 h-4" /> Cloud Sync
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                enabled
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-amber-500/15 text-amber-500'
              }`}
            >
              {enabled ? 'On' : 'Off'}
            </span>
          </div>
          <p className="mt-3 text-xs text-[var(--text-secondary)]">
            {enabled
              ? 'Your records are kept on this device and shared with your connected phone.'
              : 'Turn this on to share records with your phone. The app still works without internet.'}
          </p>
          <label className="mt-4 flex items-start gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => handleAccept(e.target.checked)}
              className="mt-0.5 accent-[var(--accent-color)]"
            />
            <span>I accept the yearly cloud agreement.</span>
          </label>
          {!enabled && (
            <button
              onClick={handleEnable}
              className="mt-3 w-full rounded-lg bg-[var(--accent-color)] px-3 py-2 text-xs font-bold text-white"
            >
              Turn on Cloud Sync
            </button>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="text-sm font-bold">Your plan</div>
          <div className="mt-3 text-2xl font-black">{businesses.length}</div>
          <div className="text-xs text-[var(--text-secondary)]">
            business{businesses.length === 1 ? '' : 'es'} in this app
          </div>
          <div className="mt-3 rounded-lg bg-[var(--bg-app)] px-3 py-2 text-xs">
            {tier ? tier.label : 'Contact admin to upgrade your version.'}
          </div>
          {!canAdd && (
            <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
              {BUSINESS_LIMIT_MESSAGE}
            </div>
          )}
          <div className="mt-3 flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Waiting to send: {pending}</span>
            <button
              onClick={() => void onSync()}
              disabled={syncing}
              className="flex items-center gap-1 rounded-lg border border-[var(--border-color)] px-2.5 py-1.5 font-bold disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Updating…' : 'Update now'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Smartphone className="w-4 h-4" /> Connect your phone
          </div>
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            Point the phone camera at the code below. The code carries the name “{businessName}” to
            the phone app. On iPhone, add the app to your home screen when it opens.
          </p>
          <button
            onClick={handlePair}
            className="mt-3 w-full rounded-lg border border-[var(--border-color)] px-3 py-2 text-xs font-bold"
          >
            Create connection code
          </button>
          {pairing && (
            <div className="mt-4 flex flex-col items-center gap-3 rounded-lg bg-white p-3">
              <svg ref={barcodeRef} className="w-full max-w-xs" aria-label="Phone connection code" />
              <button
                onClick={handleConfirmPair}
                className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> I connected my phone
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-sm font-bold">
            <LockKeyhole className="w-4 h-4" /> Connected devices
          </div>
          <div className="mt-3 space-y-2">
            {devices.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)]">No device is connected yet.</p>
            )}
            {devices.map((device) => (
              <div
                key={device.id}
                className="flex items-center justify-between rounded-lg bg-[var(--bg-app)] px-3 py-2 text-xs"
              >
                <span>{device.label}</span>
                <span className="text-emerald-500">Connected</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-[var(--text-secondary)]">
            Only two devices can manage this business. If a phone is lost, contact admin to replace
            it.
          </p>
        </div>
      </div>
    </div>
  );
};
