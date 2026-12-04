// Hesap sistemi (isteğe bağlı): Supabase ile e-postaya gelen 6 haneli kodla giriş ve bulut yedeği.
//
// Kurulum:
//  1. supabase.com'da proje aç; Authentication > Providers > Email açık olsun.
//     Authentication > Email Templates > "Magic Link" şablonuna {{ .Token }} ekle (kod e-postada görünsün).
//  2. SQL Editor'da supabase/schema.sql dosyasını çalıştır.
//  3. .env içine EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY yaz.
// Bu değerler yoksa hesap bölümü gizlenir ve uygulama yalnızca cihazda saklar.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const API_URL = process.env.EXPO_PUBLIC_API_URL;

export const authEnabled = !!(URL && ANON);

const supabase = authEnabled
  ? createClient(URL!, ANON!, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })
  : null;

if (supabase && Platform.OS !== 'web') {
  // Uygulama ön plandayken oturum yenilensin.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export function useSession(): Session | null {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}

export async function getToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

/** Hata mesajı döner; başarılıysa null. */
export async function sendCode(email: string): Promise<string | null> {
  if (!supabase) return 'Hesap sistemi kapalı.';
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
  return error ? 'Kod gönderilemedi. E-posta adresini kontrol edip tekrar dene.' : null;
}

export async function verifyCode(email: string, code: string): Promise<string | null> {
  if (!supabase) return 'Hesap sistemi kapalı.';
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
  return error ? 'Kod hatalı ya da süresi dolmuş.' : null;
}

export async function signOut(): Promise<void> {
  await supabase?.auth.signOut();
}

// ---------- Bulut yedeği ----------
// Not: fotoğraflar yedeğe girmez, cihazda kalır. Puanlar, rutin, alışkanlıklar ve sohbet yedeklenir.

async function userId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function backupNow(json: string): Promise<boolean> {
  const id = await userId();
  if (!supabase || !id) return false;
  const { error } = await supabase
    .from('user_state')
    .upsert({ user_id: id, data: JSON.parse(json), updated_at: new Date().toISOString() });
  return !error;
}

let timer: ReturnType<typeof setTimeout> | null = null;
/** Değişikliklerden 5 sn sonra sessizce yedekler (girişliyse). */
export function scheduleBackup(json: string) {
  if (!supabase) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    backupNow(json).catch(() => {});
  }, 5000);
}

export async function fetchBackup(): Promise<{ json: string; updatedAt: string } | null> {
  const id = await userId();
  if (!supabase || !id) return null;
  const { data, error } = await supabase.from('user_state').select('data, updated_at').eq('user_id', id).maybeSingle();
  if (error || !data) return null;
  return { json: JSON.stringify(data.data), updatedAt: data.updated_at };
}

/** Hesabı ve yedeği kalıcı olarak siler (sunucu gerekir: DELETE /account). */
export async function deleteAccount(): Promise<boolean> {
  const token = await getToken();
  if (!token || !API_URL) return false;
  try {
    const res = await fetch(`${API_URL}/account`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return false;
    await signOut();
    return true;
  } catch {
    return false;
  }
}
