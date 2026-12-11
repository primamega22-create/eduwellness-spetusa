import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export type UserRole = 'user' | 'admin';

export interface UserSession {
  email: string;
  role: UserRole;
  name: string;
  school: string;
  grade: string;
}

interface ProfileRow {
  email: string;
  full_name: string;
  school: string;
  grade: string;
  role: UserRole;
}

const DEFAULT_SCHOOL = 'SMP N 1 SEYEGAN';
const DEFAULT_GRADE = 'Kelas VII';
const PROFILE_COLUMNS = 'email, full_name, school, grade, role';

function translateAuthError(message: string): string {
  const text = message.toLowerCase();
  if (text.includes('invalid login credentials')) return 'Email atau kata sandi salah.';
  if (text.includes('email not confirmed')) return 'Email belum dikonfirmasi. Cek kotak masuk email Anda.';
  if (text.includes('already registered') || text.includes('already exists')) return 'Email ini sudah terdaftar. Silakan masuk.';
  if (text.includes('password should be at least')) return 'Kata sandi minimal 6 karakter.';
  if (text.includes('redirect')) return 'Pendaftaran dari alamat situs ini belum diizinkan. Coba daftar lewat pratinjau aplikasi, atau hubungi pengelola aplikasi.';
  if (text.includes('signups not allowed') || text.includes('signup is disabled')) return 'Pendaftaran akun baru sedang dinonaktifkan. Hubungi pengelola aplikasi.';
  if (text.includes('for security purposes') || text.includes('rate limit')) return 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.';
  if (text.includes('invalid email')) return 'Format email tidak valid.';
  return 'Pendaftaran gagal. Periksa kembali data Anda lalu coba lagi.';
}

async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();
  return data as ProfileRow | null;
}

async function createProfile(user: User): Promise<void> {
  const meta = user.user_metadata as { full_name?: string; school?: string; grade?: string };
  const email = user.email ?? '';
  await supabase.from('profiles').insert({
    id: user.id,
    email,
    full_name: meta.full_name || email.split('@')[0],
    school: meta.school || DEFAULT_SCHOOL,
    grade: meta.grade || DEFAULT_GRADE,
  });
}

/**
 * Returns the signed-in user's session, or null. The role comes from the
 * profiles table (set on the server), never from the browser.
 */
export async function loadSession(): Promise<UserSession | null> {
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return null;

  let profile = await fetchProfile(user.id);
  if (!profile) {
    await createProfile(user);
    profile = await fetchProfile(user.id);
  }
  if (!profile) return null;

  return {
    email: profile.email,
    role: profile.role,
    name: profile.full_name || profile.email.split('@')[0],
    school: profile.school || DEFAULT_SCHOOL,
    grade: profile.grade || DEFAULT_GRADE,
  };
}

/** Returns an error message, or null when the sign-in worked. */
export async function signInWithPassword(email: string, password: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? translateAuthError(error.message) : null;
}

export async function signUpStudent(input: {
  email: string;
  password: string;
  fullName: string;
  school: string;
  grade: string;
}): Promise<{ error: string | null; needsConfirmation: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { full_name: input.fullName, school: input.school, grade: input.grade },
      emailRedirectTo: new URL('/login', window.location.origin).href,
    },
  });

  if (error) return { error: translateAuthError(error.message), needsConfirmation: false };
  if (data.user && data.user.identities?.length === 0) {
    return { error: 'Email ini sudah terdaftar. Silakan masuk.', needsConfirmation: false };
  }
  if (data.session && data.user) await createProfile(data.user);

  return { error: null, needsConfirmation: !data.session };
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

/** Saves the student's own profile fields. Returns an error message or null. */
export async function updateProfile(input: { fullName: string; school: string; grade: string }): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 'Sesi tidak ditemukan. Silakan masuk ulang.';

  const { error } = await supabase
    .from('profiles')
    .update({ full_name: input.fullName, school: input.school, grade: input.grade })
    .eq('id', user.id);

  return error ? 'Gagal menyimpan profil. Coba lagi.' : null;
}

/** Authorization header for the app's data routes. */
export async function authHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  return session ? { Authorization: `Bearer ${session.access_token}` } : {};
}

/** Calls back whenever the signed-in user changes. Returns an unsubscribe function. */
export function onAuthChange(callback: () => void): () => void {
  const { data } = supabase.auth.onAuthStateChange(() => callback());
  return () => data.subscription.unsubscribe();
}
