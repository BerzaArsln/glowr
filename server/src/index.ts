import Anthropic from '@anthropic-ai/sdk';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { analyzeImage } from './analyze.js';
import { authRequired, deleteUser, isPro, proCheckEnabled, verifyUser } from './auth.js';
import { CoachRequest, coachReply } from './coach.js';
import { allow } from './limits.js';
import { Profile } from './schema.js';

const PORT = Number(process.env.PORT ?? 8787);
const MAX_BODY = 10 * 1024 * 1024; // ~10 MB (iki adet 768px JPEG base64 çok daha küçüktür)
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? '*';

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': CORS_ORIGIN,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  });
  res.end(status === 204 ? undefined : JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<any> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new Error('too_large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

/** İsteği yapanı belirler: giriş yapmışsa kullanıcı kimliği, değilse IP. */
async function caller(req: IncomingMessage): Promise<{ who: string; userId: string | null; tier?: 'free' | 'pro' } | null> {
  const userId = await verifyUser(req.headers.authorization);
  if (!userId && authRequired) return null;
  if (!userId) return { who: `ip:${req.socket.remoteAddress ?? 'unknown'}`, userId: null };
  const tier = proCheckEnabled ? ((await isPro(userId)) ? 'pro' : 'free') : undefined;
  return { who: `user:${userId}`, userId, tier };
}

function apiError(res: ServerResponse, err: unknown) {
  if (err instanceof Anthropic.RateLimitError) {
    console.error('Claude API hız sınırı:', err.message);
    return send(res, 503, { error: 'server' });
  }
  if (err instanceof Anthropic.APIError) {
    console.error('Claude API hatası:', err.status, err.message);
    return send(res, 502, { error: 'server' });
  }
  console.error(err);
  return send(res, 500, { error: 'server' });
}

async function handleAnalyze(req: IncomingMessage, res: ServerResponse) {
  const who = await caller(req);
  if (!who) return send(res, 401, { error: 'server', message: 'Giriş yapman gerekiyor.' });
  if (!allow('analyze', who.who, { daily: who.tier })) {
    return send(res, 429, { error: 'server', message: 'Tarama sınırına ulaştın. Biraz sonra tekrar dene.' });
  }

  let body: any;
  try {
    body = await readJson(req);
  } catch {
    return send(res, 400, { error: 'bad_photo' });
  }
  const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64 : '';
  if (imageBase64.length < 1000) return send(res, 400, { error: 'bad_photo' });
  const sideImageBase64 =
    typeof body?.sideImageBase64 === 'string' && body.sideImageBase64.length >= 1000 ? body.sideImageBase64 : undefined;
  const parsedProfile = Profile.safeParse(body?.profile);
  const profile = parsedProfile.success ? parsedProfile.data : undefined;

  try {
    const result = await analyzeImage({ imageBase64, sideImageBase64, profile });
    if (!result.ok) return send(res, result.status, { error: result.error, message: result.message });
    return send(res, 200, { analysis: result.analysis });
  } catch (err) {
    return apiError(res, err);
  }
}

async function handleCoach(req: IncomingMessage, res: ServerResponse) {
  const who = await caller(req);
  if (!who) return send(res, 401, { error: 'unauthorized' });
  if (!allow('coach', who.who, { daily: who.tier })) return send(res, 429, { error: 'rate_limited' });

  let parsed;
  try {
    parsed = CoachRequest.safeParse(await readJson(req));
  } catch {
    return send(res, 400, { error: 'bad_request' });
  }
  if (!parsed.success) return send(res, 400, { error: 'bad_request' });

  try {
    const result = await coachReply(parsed.data);
    if (!result.ok) return send(res, result.status, { error: result.error });
    return send(res, 200, { reply: result.reply });
  } catch (err) {
    return apiError(res, err);
  }
}

async function handleDeleteAccount(req: IncomingMessage, res: ServerResponse) {
  const userId = await verifyUser(req.headers.authorization);
  if (!userId) return send(res, 401, { error: 'unauthorized' });
  try {
    return (await deleteUser(userId)) ? send(res, 200, { ok: true }) : send(res, 500, { error: 'server' });
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: 'server' });
  }
}

const server = createServer(async (req, res) => {
  const path = (req.url ?? '').split('?')[0];
  if (req.method === 'OPTIONS') return send(res, 204, null);
  if (req.method === 'GET' && path === '/health') return send(res, 200, { ok: true });
  if (req.method === 'POST' && path === '/analyze') return handleAnalyze(req, res);
  if (req.method === 'POST' && path === '/coach') return handleCoach(req, res);
  if (req.method === 'DELETE' && path === '/account') return handleDeleteAccount(req, res);
  return send(res, 404, { error: 'not_found' });
});

server.listen(PORT, () => console.log(`Glowr sunucusu: http://localhost:${PORT}`));
