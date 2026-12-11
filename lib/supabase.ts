import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://91cfpvon8nqc1cpgmaj0.appdb.doable.ai.id';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJhdWQiOiJhcHBfOTFjZnB2b244bnFjMWNwZ21hajBfYW5vbiIsImV4cCI6MjExMjM0MTMwOCwiaWF0IjoxNzk2OTgxMzA4LCJpc3MiOiJwbGF0Zm9ybSIsInJlZiI6IjkxY2Zwdm9uOG5xYzFjcGdtYWowIiwicm9sZSI6ImFub24ifQ.5eKz4PsdOegOx8xmMM6QdTG2MPDFN7lCQES-33tzu0E';

export const supabase = createClient(supabaseUrl, supabaseKey);

/** Client that acts as the signed-in user (RLS applies), for API routes. */
export function supabaseForUser(accessToken: string) {
  return createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Interfaces
export interface HealthCheckRecord {
  id?: string;
  user_id?: string;
  user_email?: string;
  suhu_objek: number;
  suhu_ambient: number;
  bpm: number;
  status_kesehatan: string;
  created_at?: string;
}

export interface LiveSensorState {
  suhuObjek: number;
  suhuAmbient: number;
  bpm: number;
  updatedAt: string;
  deviceId?: string;
  wifiSsid?: string;
  isWifiConnected?: boolean;
}

// In-Memory Live State Fallback for real-time IoT polling
export let globalLiveState: LiveSensorState = {
  suhuObjek: 36.5,
  suhuAmbient: 29.8,
  bpm: 0,
  updatedAt: new Date(0).toISOString(),
  deviceId: 'WEMOS-D1-SMPN1SEYEGAN',
  wifiSsid: 'SMPN1SEYEGAN-Network',
  isWifiConnected: false,
};

export function updateGlobalLiveState(data: {
  suhuObjek: number;
  suhuAmbient: number;
  bpm: number;
  deviceId?: string;
  wifiSsid?: string;
}) {
  globalLiveState = {
    ...data,
    updatedAt: new Date().toISOString(),
    deviceId: data.deviceId || 'WEMOS-D1-SMPN1SEYEGAN',
    wifiSsid: data.wifiSsid || 'SMPN1SEYEGAN-Network',
    isWifiConnected: true,
  };
}
