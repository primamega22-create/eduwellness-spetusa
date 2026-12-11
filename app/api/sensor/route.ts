import { NextResponse } from 'next/server';
import { globalLiveState, updateGlobalLiveState } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// GET: Live Dashboard reads latest sensor data + Wi-Fi status
export async function GET() {
  const lastUpdatedTime = new Date(globalLiveState.updatedAt).getTime();
  const isInitialState = lastUpdatedTime === 0;
  const secondsAgo = isInitialState ? 0 : Math.floor((Date.now() - lastUpdatedTime) / 1000);
  
  // Device is connected if data received within 30 seconds
  const isWifiConnected = !isInitialState && secondsAgo < 30;

  return NextResponse.json({
    ...globalLiveState,
    isWifiConnected,
    secondsAgo,
    isInitialState,
  });
}

// POST: Wemos D1 Wi-Fi sends JSON sensor data
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const suhu = body.suhuObjek;
    const bpm = body.bpm;

    // Reject readings outside what the sensors can physically produce
    if (typeof suhu !== 'number' || !Number.isFinite(suhu) || suhu < 0 || suhu > 60) {
      return NextResponse.json({ success: false, message: 'Format data tidak valid' }, { status: 400 });
    }

    updateGlobalLiveState({
      suhuObjek: suhu,
      suhuAmbient:
        typeof body.suhuAmbient === 'number' && Number.isFinite(body.suhuAmbient) ? body.suhuAmbient : 30.0,
      bpm: typeof bpm === 'number' && Number.isFinite(bpm) && bpm >= 0 && bpm <= 255 ? Math.trunc(bpm) : 0,
      deviceId: body.deviceId || 'WEMOS-D1-SMPN1SEYEGAN',
      wifiSsid: body.wifiSsid || 'Eduwellness',
    });

    return NextResponse.json({ success: true, message: 'Data sensor diperbarui' });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error parsing JSON' }, { status: 400 });
  }
}
