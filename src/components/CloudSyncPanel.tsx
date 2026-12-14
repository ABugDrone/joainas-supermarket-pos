import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Cloud,
  RefreshCw,
  Smartphone,
  CheckCircle2,
  LockKeyhole,
  Link2,
  LifeBuoy,
  QrCode,
} from 'lucide-react';
import { CLOUD_CONFIG } from '../config/cloudSync';
import { openHiddenAddress } from '../config/hiddenLinks';
import {
  BUSINESS_LIMIT_MESSAGE,
  canAddBusiness,
  canShowPairing,
  completeDeviceChange,
  createCloudPairing,
  currentBundleTier,
  hasPairedDevice,
  isCloudSyncEnabled,
  isCloudSyncVerified,
  isDeviceChangeRequested,
  loadCloudDevices,
  loadCloudOutbox,
  registerCloudDevice,
  setCloudSyncEnabled,
  tierBusinessLimit,
  tierById,
  type CloudDevice,
  type CloudPairing,
} from '../utils/cloudSync';
import { EDITION } from '../config/edition';
import { useToast } from './Toast';

interface CloudSyncPanelProps {
  businesses: Array<{ id: string; name: string }>;
  activeBusinessId: string;
  onSync: () => void | Promise<void>;
  onOpenSupport: () => void;
  syncing?: boolean;
}

const EULA_KEY = 'dirms_cloud_eula_v2';
type InstallTarget = 'android' | 'pwa';

const withPairToken = (base: string, token: string): string => {
  if (!base) return '';
  return `${base}${base.includes('?') ? '&' : '?'}pair=${encodeURIComponent(token)}`;
};

export const CloudSyncPanel: React.FC<CloudSyncPanelProps> = ({
  businesses,
  activeBusinessId,
  onSync,
  onOpenSupport,
  syncing = false,
}) => {
  const { showToast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enabled, setEnabled] = useState(() => isCloudSyncEnabled());
  const [accepted, setAccepted] = useState(() => {
    try {
      return localStorage.getItem(EULA_KEY) === EDITION.version;
    } catch {
      return false;
    }
  });
  const [devices, setDevices] = useState<CloudDevice[]>(() => loadCloudDevices());
  const [verified, setVerified] = useState(() => isCloudSyncVerified());
  const [changeRequested, setChangeRequested] = useState(() => isDeviceChangeRequested());
  const [pairing, setPairing] = useState<CloudPairing | null>(null);
  const [installTarget, setInstallTarget] = useState<InstallTarget>('android');
  const [pending, setPending] = useState(() => loadCloudOutbox().length);

  const businessName = useMemo(() => {
    const active = businesses.find((b) => b.id === activeBusinessId);
    return active?.name || EDITION.shortName;
  }, [businesses, activeBusinessId]);

  const tierId = useMemo(() => currentBundleTier(), []);
  const tier = useMemo(() => tierById(tierId), [tierId]);
  const tierLimit = useMemo(() => tierBusinessLimit(tierId), [tierId]);
  const canAdd = canAddBusiness(businesses.length, tierId);
  const paired = hasPairedDevice(devices);
  const showPairing = canShowPairing(devices) || !verified;

  const installBase = installTarget === 'android' ? CLOUD_CONFIG.androidDownload : CLOUD_CONFIG.pwaInstall;
  const installValue = pairing ? withPairToken(installBase, pairing.token) : '';

  useEffect(() => {
    setPending(loadCloudOutbox().length);
    setDevices(loadCloudDevices());
    setVerified(isCloudSyncVerified());
    setChangeRequested(isDeviceChangeRequested());
  }, [enabled, syncing]);

  useEffect(() => {
    if (!pairing || !installValue || !canvasRef.current) return;
    void QRCode.toCanvas(canvasRef.current, installValue, {
      width: 184,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    }).catch(() => {
      showToast('The connection code could not be drawn. Use the link option below.', 'error');
    });
  }, [pairing, installValue, showToast]);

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
    showToast(
      installTarget === 'android'
        ? 'Scan this code to save the Android app.'
        : 'Scan this code to save the web app on the phone.',
      'success'
    );
  };

  const handleConfirmPair = async () => {
    if (!pairing) return;
    const result = registerCloudDevice({
      id: `paired-${pairing.token}`,
      label: `Phone for ${pairing.businessName}`,
      kind: 'paired',
    });
    if (!result.ok) {
      showToast(result.message, 'warning');
      return;
    }
    completeDeviceChange(result.devices);
    setDevices(loadCloudDevices());
    setChangeRequested(false);
    setVerified(false);
    await Promise.resolve(onSync());
    setDevices(loadCloudDevices());
    setVerified(isCloudSyncVerified());
    showToast('Phone connected.', 'success');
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

  const handleOpenLink = () => {
    if (!installValue) return;
    void openHiddenAddress(installValue);
  };

  const handleCopyLink = async () => {
    if (!installValue) return;
    try {
      await navigator.clipboard.writeText(installValue);
      showToast('Download link copied. Send it to the phone.', 'success');
    } catch {
      showToast('Copy is not available here. Use the open link option.', 'warning');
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
              ? `Records are saved here and shared with connected devices. This console opens in ${CLOUD_CONFIG.branchLabel}.`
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
          <div className="mt-3 text-2xl font-black">
            {businesses.length} / {tierLimit}
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            {tier.label} in this app
          </div>
          <div className="mt-3 rounded-lg bg-[var(--bg-app)] px-3 py-2 text-xs">
            Focus: {businessName}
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
          {showPairing ? (
            <>
              <p className="mt-2 text-xs text-[var(--text-secondary)]">
                Scan the code with the phone camera to save the app. The code carries “{businessName}”
                to the phone. If the camera cannot read it, use the link option.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  onClick={() => setInstallTarget('android')}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                    installTarget === 'android'
                      ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-white'
                      : 'border-[var(--border-color)]'
                  }`}
                >
                  Android app
                </button>
                <button
                  onClick={() => setInstallTarget('pwa')}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                    installTarget === 'pwa'
                      ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-white'
                      : 'border-[var(--border-color)]'
                  }`}
                >
                  Web app shortcut
                </button>
              </div>
              <button
                onClick={handlePair}
                className="mt-3 w-full rounded-lg border border-[var(--border-color)] px-3 py-2 text-xs font-bold"
              >
                <span className="inline-flex items-center gap-1">
                  <QrCode className="w-3.5 h-3.5" /> Create connection code
                </span>
              </button>
              {pairing && (
                <div className="mt-4 flex flex-col items-center gap-3 rounded-lg bg-white p-3">
                  <canvas ref={canvasRef} aria-label="Phone connection code" />
                  <div className="flex w-full flex-col gap-2 sm:flex-row">
                    <button
                      onClick={handleOpenLink}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 px-2 py-2 text-xs font-bold text-slate-700"
                    >
                      <Link2 className="w-3.5 h-3.5" /> Open link
                    </button>
                    <button
                      onClick={() => void handleCopyLink()}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 px-2 py-2 text-xs font-bold text-slate-700"
                    >
                      <Link2 className="w-3.5 h-3.5" /> Copy link
                    </button>
                  </div>
                  <button
                    onClick={() => void handleConfirmPair()}
                    disabled={syncing}
                    className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> I connected my phone
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-3 text-xs text-emerald-500">
                {paired
                  ? 'Your phone is connected. The connection code is hidden until a device change is requested.'
                  : 'Cloud Sync is ready. Connection codes appear here until a phone is connected.'}
              </div>
              <button
                onClick={onOpenSupport}
                className="flex items-center gap-1 text-xs font-bold text-[var(--accent-color)] hover:underline"
              >
                <LifeBuoy className="w-3.5 h-3.5" /> Got any issues? Get help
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
            Only two devices can manage this business. Once a phone is connected, no other phone can
            take its place unless an Admin requests a device change.
          </p>
          <button
            onClick={onOpenSupport}
            className="mt-3 flex items-center gap-1 text-xs font-bold text-[var(--accent-color)] hover:underline"
          >
            <LifeBuoy className="w-3.5 h-3.5" /> Got any issues? Get help
          </button>
        </div>
      </div>
    </div>
  );
};
