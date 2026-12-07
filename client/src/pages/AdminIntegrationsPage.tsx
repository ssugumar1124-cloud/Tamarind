import {
  Check,
  Copy,
  Database,
  ExternalLink,
  Instagram,
  Link2,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Navbar } from '../components/Navbar';
import { api } from '../lib/api';
import type { IntegrationStatus } from '../types';

export function AdminIntegrationsPage() {
  const [status, setStatus] = useState<IntegrationStatus | null>(null);
  const [utmSummary, setUtmSummary] = useState<{
    total_events: number;
    channels: Record<string, number>;
    recent: Array<{
      utm_source: string | null;
      utm_medium: string | null;
      utm_campaign: string | null;
      landing_path: string;
      created_at: string;
    }>;
  } | null>(null);

  const [utmSource, setUtmSource] = useState('instagram');
  const [utmMedium, setUtmMedium] = useState('reels');
  const [utmCampaign, setUtmCampaign] = useState('tamarind_launch');
  const [utmPath, setUtmPath] = useState('/links');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    api.getIntegrationStatus().then(setStatus).catch(() => {});
    api.getUtmSummary().then(setUtmSummary).catch(() => {});
  }, []);

  const generatedUtmUrl = useMemo(() => {
    const qs = new URLSearchParams({
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
    });
    const sep = utmPath.includes('?') ? '&' : '?';
    return `${window.location.origin}${utmPath}${sep}${qs.toString()}`;
  }, [utmSource, utmMedium, utmCampaign, utmPath]);

  const copyValue = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cardamom">
            Multi-Platform Commerce Command Center
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-tamarind sm:text-4xl">
            Instagram, Supabase &amp; Feed Integrations
          </h1>
          <p className="mt-1 text-sm text-tamarind/70">
            Connect your Meta Commerce Catalog, Google Merchant Center, Supabase PostgreSQL, and
            track traffic across Instagram Reels, YouTube Shorts, Facebook, and WhatsApp.
          </p>
        </div>

        {/* System Status Grid */}
        {status && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-sand bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <Database className="h-5 w-5 text-cardamom" />
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    status.database.connected
                      ? 'bg-cardamom/15 text-cardamom'
                      : 'bg-turmeric/20 text-tamarind'
                  }`}
                >
                  {status.database.connected ? 'Supabase Live' : 'Fallback Catalog'}
                </span>
              </div>
              <p className="font-display text-lg font-bold text-tamarind">Supabase DB</p>
              <p className="text-xs text-tamarind/65">
                {status.database.connected
                  ? 'Connected to live PostgreSQL tables.'
                  : 'Running built-in Tamarind catalog until .env keys are added.'}
              </p>
            </div>

            <div className="rounded-2xl border border-sand bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <ShieldCheck className="h-5 w-5 text-terracotta" />
                <span className="rounded-full bg-tamarind/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-tamarind">
                  Prepaid Only
                </span>
              </div>
              <p className="font-display text-lg font-bold text-tamarind">Online Payments</p>
              <p className="text-xs text-tamarind/65">
                COD disabled. Razorpay ({status.payments.razorpay_configured ? 'Live' : 'Sandbox'}) •
                Stripe ({status.payments.stripe_configured ? 'Live' : 'Sandbox'})
              </p>
            </div>

            <div className="rounded-2xl border border-sand bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <Instagram className="h-5 w-5 text-terracotta" />
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    status.channels.meta_pixel_configured
                      ? 'bg-cardamom/15 text-cardamom'
                      : 'bg-sand text-tamarind'
                  }`}
                >
                  {status.channels.meta_pixel_configured ? 'Pixel Active' : 'Pixel Ready'}
                </span>
              </div>
              <p className="font-display text-lg font-bold text-tamarind">Meta Pixel &amp; CAPI</p>
              <p className="text-xs text-tamarind/65">
                @{status.channels.instagram_handle} • Server CAPI{' '}
                {status.channels.meta_capi_configured ? 'Enabled' : 'Waiting Token'}
              </p>
            </div>

            <div className="rounded-2xl border border-sand bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <TrendingUp className="h-5 w-5 text-turmeric" />
                <span className="rounded-full bg-turmeric/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-tamarind">
                  {utmSummary?.total_events ?? 0} Visits
                </span>
              </div>
              <p className="font-display text-lg font-bold text-tamarind">UTM Attribution</p>
              <p className="text-xs text-tamarind/65">
                Auto-tracks Instagram, YouTube, WhatsApp &amp; Google clicks.
              </p>
            </div>
          </div>
        )}

        {/* Live Product Feeds */}
        {status && (
          <section className="rounded-3xl border border-sand bg-white p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-tamarind">
              Automated Shoppable Product Feeds
            </h2>
            <p className="text-sm text-tamarind/70">
              Paste these live feed URLs into Meta Commerce Manager (for Instagram &amp; Facebook
              Shop) and Google Merchant Center for automatic product sync.
            </p>

            <div className="grid gap-3 md:grid-cols-2">
              {[
                {
                  key: 'meta_csv',
                  label: 'Instagram & Facebook Meta Catalog (CSV)',
                  url: status.feeds.meta_catalog_csv,
                },
                {
                  key: 'google_xml',
                  label: 'Google Merchant Center Feed (XML)',
                  url: status.feeds.google_merchant_xml,
                },
              ].map((feed) => (
                <div
                  key={feed.key}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-sand bg-cream/60 p-4"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-tamarind">
                    {feed.label}
                  </p>
                  <code className="break-all rounded-lg bg-white px-3 py-2 text-xs text-tamarind border border-sand">
                    {feed.url}
                  </code>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => copyValue(feed.key, feed.url)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-tamarind px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-terracotta cursor-pointer"
                    >
                      {copiedKey === feed.key ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedKey === feed.key ? 'Copied' : 'Copy Feed URL'}
                    </button>
                    <a
                      href={feed.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-semibold text-tamarind hover:border-turmeric"
                    >
                      Preview <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Multi-Platform UTM Link Builder + Recent Events */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-6 rounded-3xl border border-sand bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-terracotta" />
              <h2 className="font-display text-xl font-bold text-tamarind">
                Campaign UTM Link Generator
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">Platform Source</label>
                <select
                  value={utmSource}
                  onChange={(e) => setUtmSource(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-sm"
                >
                  <option value="instagram">Instagram</option>
                  <option value="youtube">YouTube</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="facebook">Facebook</option>
                  <option value="pinterest">Pinterest</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">Placement / Medium</label>
                <select
                  value={utmMedium}
                  onChange={(e) => setUtmMedium(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-sm"
                >
                  <option value="reels">Reels</option>
                  <option value="bio_link">Bio Link</option>
                  <option value="story">Story Sticker</option>
                  <option value="shorts">YouTube Shorts</option>
                  <option value="broadcast">WhatsApp Broadcast</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">Campaign Name</label>
                <input
                  value={utmCampaign}
                  onChange={(e) => setUtmCampaign(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-tamarind">Landing Route</label>
                <select
                  value={utmPath}
                  onChange={(e) => setUtmPath(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-sm"
                >
                  <option value="/links">/links (Link-in-Bio Shop)</option>
                  <option value="/">/ (Main Storefront)</option>
                  <option value="/product/organic-seedless-tamarind?variant=TAM-250G">Tamarind 250g</option>
                  <option value="/product/organic-seedless-tamarind?variant=TAM-500G">Tamarind 500g</option>
                  <option value="/product/organic-seedless-tamarind?variant=TAM-1KG">Tamarind 1kg</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-sand bg-cream p-3 text-xs break-all text-tamarind">
              {generatedUtmUrl}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => copyValue('utm_gen', generatedUtmUrl)}
                className="inline-flex items-center gap-1.5 rounded-full bg-tamarind px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta cursor-pointer"
              >
                {copiedKey === 'utm_gen' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'utm_gen' ? 'Copied Link' : 'Copy Campaign URL'}
              </button>
              <a
                href={generatedUtmUrl}
                className="inline-flex items-center gap-1 rounded-full border border-sand px-4 py-2 text-xs font-semibold text-tamarind hover:border-turmeric"
              >
                Test Link Live <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </section>

          <section className="lg:col-span-6 rounded-3xl border border-sand bg-white p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-tamarind">
              Recent Multi-Platform Traffic
            </h2>

            {utmSummary && Object.keys(utmSummary.channels).length > 0 ? (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {Object.entries(utmSummary.channels).map(([channel, count]) => (
                    <span
                      key={channel}
                      className="rounded-full border border-sand bg-cream px-3 py-1 text-xs font-semibold text-tamarind"
                    >
                      {channel}: <strong>{count}</strong>
                    </span>
                  ))}
                </div>
                <div className="max-h-52 overflow-y-auto divide-y divide-sand text-xs">
                  {utmSummary.recent.map((ev, idx) => (
                    <div key={`${ev.created_at}-${idx}`} className="py-2 flex justify-between gap-2">
                      <span>
                        <strong className="uppercase text-terracotta">{ev.utm_source || 'direct'}</strong>
                        {ev.utm_medium ? ` / ${ev.utm_medium}` : ''} → {ev.landing_path}
                      </span>
                      <span className="text-tamarind/50 shrink-0">
                        {new Date(ev.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-tamarind/60">
                No UTM visits recorded yet in this session. Click &ldquo;Test Link Live&rdquo; on
                the left to see real-time multi-platform attribution in action!
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
