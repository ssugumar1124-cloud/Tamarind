import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';

export const trackingRouter = Router();

interface UtmRecord {
  session_id: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  landing_path: string;
  referrer: string | null;
  created_at: string;
}

const recentUtmBuffer: UtmRecord[] = [
  {
    session_id: 'demo_sess_ig_01',
    utm_source: 'instagram',
    utm_medium: 'reels',
    utm_campaign: 'tamarind_harvest_reel',
    utm_content: '500g_pack',
    landing_path: '/links',
    referrer: 'https://www.instagram.com/',
    created_at: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
  },
  {
    session_id: 'demo_sess_yt_01',
    utm_source: 'youtube',
    utm_medium: 'shorts',
    utm_campaign: 'sambar_recipe_short',
    utm_content: '1kg_pack',
    landing_path: '/product/organic-seedless-tamarind',
    referrer: 'https://www.youtube.com/',
    created_at: new Date(Date.now() - 1000 * 60 * 9).toISOString(),
  },
  {
    session_id: 'demo_sess_wa_01',
    utm_source: 'whatsapp',
    utm_medium: 'broadcast',
    utm_campaign: 'weekend_fresh_batch',
    utm_content: '250g_pack',
    landing_path: '/',
    referrer: 'https://wa.me/',
    created_at: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
  },
];

const utmSchema = z.object({
  session_id: z.string().min(1).max(120),
  utm_source: z.string().max(100).optional().nullable(),
  utm_medium: z.string().max(100).optional().nullable(),
  utm_campaign: z.string().max(150).optional().nullable(),
  utm_content: z.string().max(150).optional().nullable(),
  landing_path: z.string().max(300).default('/'),
  referrer: z.string().max(500).optional().nullable(),
});

trackingRouter.post('/utm', async (req, res, next) => {
  try {
    const parsed = utmSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid UTM payload', details: parsed.error.flatten() });
      return;
    }

    const record: UtmRecord = {
      session_id: parsed.data.session_id,
      utm_source: parsed.data.utm_source ?? null,
      utm_medium: parsed.data.utm_medium ?? null,
      utm_campaign: parsed.data.utm_campaign ?? null,
      utm_content: parsed.data.utm_content ?? null,
      landing_path: parsed.data.landing_path,
      referrer: parsed.data.referrer ?? null,
      created_at: new Date().toISOString(),
    };

    recentUtmBuffer.unshift(record);
    if (recentUtmBuffer.length > 200) recentUtmBuffer.pop();

    if (supabaseAdmin) {
      await supabaseAdmin.from('utm_events').insert({
        session_id: record.session_id,
        utm_source: record.utm_source,
        utm_medium: record.utm_medium,
        utm_campaign: record.utm_campaign,
        utm_content: record.utm_content,
        landing_path: record.landing_path,
        referrer: record.referrer,
        user_agent: req.get('user-agent') ?? null,
      });
    }

    res.status(201).json({ recorded: true, source: supabaseAdmin ? 'supabase' : 'memory' });
  } catch (err) {
    next(err);
  }
});

trackingRouter.get('/utm/summary', async (_req, res, next) => {
  try {
    let events: UtmRecord[] = recentUtmBuffer;
    let source: 'supabase' | 'memory' = 'memory';

    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('utm_events')
        .select('session_id, utm_source, utm_medium, utm_campaign, utm_content, landing_path, referrer, created_at')
        .order('created_at', { ascending: false })
        .limit(100);

      if (!error && data) {
        events = data as UtmRecord[];
        source = 'supabase';
      }
    }

    const bySource: Record<string, number> = {};
    for (const ev of events) {
      const key = ev.utm_source || 'direct';
      bySource[key] = (bySource[key] ?? 0) + 1;
    }

    res.json({
      source,
      total_events: events.length,
      channels: bySource,
      recent: events.slice(0, 15),
    });
  } catch (err) {
    next(err);
  }
});

const capiSchema = z.object({
  event_name: z.enum(['ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase']),
  event_id: z.string().min(1),
  event_source_url: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  value_inr: z.number().nonnegative().optional(),
  content_ids: z.array(z.string()).optional(),
});

function sha256Normalized(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

/**
 * Server-side Meta Conversions API (CAPI) endpoint
 * Ensures Instagram/Facebook ad conversions are tracked reliably even when ad blockers block browser pixels.
 */
trackingRouter.post('/meta-capi', async (req, res, next) => {
  try {
    const parsed = capiSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid Meta CAPI event', details: parsed.error.flatten() });
      return;
    }

    const { event_name, event_id, event_source_url, email, phone, value_inr, content_ids } = parsed.data;

    if (!env.META_PIXEL_ID || !env.META_CONVERSIONS_API_TOKEN) {
      res.json({
        forwarded: false,
        mode: 'sandbox',
        message: 'Set META_PIXEL_ID and META_CONVERSIONS_API_TOKEN in server/.env to dispatch live CAPI events.',
        event_name,
        event_id,
      });
      return;
    }

    const userData: Record<string, unknown> = {
      client_ip_address: req.ip,
      client_user_agent: req.get('user-agent'),
    };
    if (email) userData.em = [sha256Normalized(email)];
    if (phone) userData.ph = [sha256Normalized(phone.replace(/\D/g, ''))];

    const payload = {
      data: [
        {
          event_name,
          event_time: Math.floor(Date.now() / 1000),
          event_id,
          action_source: 'website',
          event_source_url: event_source_url ?? env.STORE_URL,
          user_data: userData,
          custom_data: {
            currency: 'INR',
            value: value_inr ?? 0,
            content_ids: content_ids ?? [],
            content_type: 'product',
          },
        },
      ],
    };

    const fbResponse = await fetch(
      `https://graph.facebook.com/v21.0/${env.META_PIXEL_ID}/events?access_token=${encodeURIComponent(env.META_CONVERSIONS_API_TOKEN)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    );

    const fbJson = await fbResponse.json();
    res.status(fbResponse.ok ? 200 : 502).json({
      forwarded: fbResponse.ok,
      mode: 'live',
      meta_response: fbJson,
    });
  } catch (err) {
    next(err);
  }
});
