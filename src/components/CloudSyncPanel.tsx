import React from 'react';
import {
  Building2,
  Check,
  Clock3,
  Cloud,
  LifeBuoy,
  Mail,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Store,
} from 'lucide-react';
import { EDITION, gmailComposeUrl, whatsappDmUrl } from '../config/edition';
import { openHiddenAddress } from '../config/hiddenLinks';

interface CloudSyncPanelProps {
  businesses?: Array<{ id: string; name: string }>;
  activeBusinessId?: string;
  onSync?: () => void | Promise<void>;
  onOpenSupport: () => void;
  syncing?: boolean;
}

type Plan = {
  id: string;
  name: string;
  price: string;
  period: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  features: string[];
};

const PLANS: Plan[] = [
  {
    id: 'professional',
    name: 'Professional',
    price: '₦50,000',
    period: 'per year',
    icon: Store,
    summary: 'One business with cloud sync and one phone for monitoring.',
    features: ['One business', 'Cloud sync', 'Monitor from one phone, anywhere'],
  },
  {
    id: 'ultimate',
    name: 'Ultimate',
    price: '₦75,000',
    period: 'per year',
    icon: Building2,
    summary: 'Two to five branches with cloud sync and one phone for monitoring.',
    features: [
      'Two to five business branches',
      'Cloud sync',
      'Monitor from one phone, anywhere',
    ],
  },
  {
    id: 'royal-elite',
    name: 'Royal Elite',
    price: '₦100,000',
    period: 'per year',
    icon: ShieldCheck,
    summary: 'Six to ten branches with cloud sync and one phone for monitoring.',
    features: [
      'Six to ten business branches',
      'Cloud sync',
      'Monitor from one phone, anywhere',
    ],
  },
];

export const CloudSyncPanel: React.FC<CloudSyncPanelProps> = ({ onOpenSupport }) => {
  const requestMessage = (plan: Plan) =>
    `Hello, I would like to pre-order ${EDITION.shortName} ${plan.name} at ${plan.price}. Please send me the next steps.`;

  const openWhatsApp = (plan: Plan) => {
    void openHiddenAddress(whatsappDmUrl(requestMessage(plan)));
  };

  const openGmail = (plan: Plan) => {
    const subject = `${EDITION.shortName} ${plan.name} pre-order`;
    const body = `${requestMessage(plan)}\n\nThank you.`;
    void openHiddenAddress(gmailComposeUrl(subject, body));
  };

  return (
    <div className="space-y-5 text-[var(--text-primary)]">
      <section className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)]">
        <div className="grid gap-4 p-5 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 text-lg font-black">
                <Cloud className="w-5 h-5" /> Cloud Sync
              </div>
              <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-500">
                Coming soon
              </span>
            </div>
            <h2 className="mt-3 text-xl font-black leading-tight md:text-2xl">
              Pre-order the connected setup for your business
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)] md:text-sm">
              Your app works fully offline today. Cloud Sync is being prepared to keep your records
              available on your phone and computer. Choose a plan below and send a pre-order request.
              No payment is taken here.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-[11px] font-bold text-[var(--text-secondary)]">
              <span className="flex items-center gap-1">
                <Clock3 className="w-3.5 h-3.5" /> Limited first release
              </span>
              <span className="flex items-center gap-1">
                <Smartphone className="w-3.5 h-3.5" /> Phone monitoring planned
              </span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Your records stay yours
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-app)] p-3">
            <img
              src="/senior-citizen-banner.jpg"
              alt="Senior Citizen"
              className="mx-auto max-h-40 w-full rounded-lg object-contain"
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {PLANS.map((plan) => {
          const Icon = plan.icon;
          return (
            <article
              key={plan.id}
              className="flex flex-col rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-black">
                  <Icon className="w-4 h-4 text-[var(--accent-color)]" /> {plan.name}
                </div>
                <span className="rounded-full bg-[var(--bg-app)] px-2 py-1 text-[10px] font-bold text-[var(--text-secondary)]">
                  {plan.period}
                </span>
              </div>
              <div className="mt-4 text-2xl font-black text-[var(--accent-color)]">{plan.price}</div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{plan.summary}</p>
              <ul className="mt-4 flex-1 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-xs">
                    <Check className="mt-0.5 w-3.5 h-3.5 shrink-0 text-emerald-500" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  onClick={() => openWhatsApp(plan)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-color)] px-3 py-2 text-xs font-bold text-white"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Pre-order on WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => openGmail(plan)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-color)] px-3 py-2 text-xs font-bold"
                >
                  <Mail className="w-3.5 h-3.5" /> Request by Gmail
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-sm font-bold">Need help choosing a plan?</div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Tell us how many branches you run and we will guide you.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSupport}
          className="flex items-center justify-center gap-2 rounded-lg border border-[var(--border-color)] px-3 py-2 text-xs font-bold"
        >
          <LifeBuoy className="w-3.5 h-3.5" /> Got any issues? Get help
        </button>
      </section>
    </div>
  );
};
