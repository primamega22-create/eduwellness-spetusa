import { NextResponse } from 'next/server';
import { supabase, supabaseForUser, HealthCheckRecord } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function getToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function determineStatus(suhu: number, bpm: number): string {
  if (suhu >= 37.5) return 'Demam';
  if (suhu > 0 && suhu < 30.0) return 'Hipotermia';
  if (bpm > 100) return 'Takikardia (Denyut Tinggi)';
  return 'Normal';
}

export async function GET(request: Request) {
  const token = getToken(request);
  if (!token) {
    return NextResponse.json({ success: false, message: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
  }

  const { data: { user }, error: userError } = await supabase.auth.getUser(token);
  if (userError || !user) {
    return NextResponse.json({ success: false, message: 'Sesi tidak valid. Silakan masuk ulang.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const emailFilter = searchParams.get('email');

  let query = supabaseForUser(token)
    .from('health_checks')
    .select('*')
    .order('created_at', { ascending: false });

  if (emailFilter) {
    query = query.eq('user_email', emailFilter.trim().toLowerCase());
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, data: (data ?? []) as HealthCheckRecord[] });
}

export async function POST(request: Request) {
  const token = getToken(request);
  if (!token) {
    return NextResponse.json({ success: false, message: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
  }

  const { data: { user }, error: userError } = await supabase.auth.getUser(token);
  if (userError || !user || !user.email) {
    return NextResponse.json({ success: false, message: 'Sesi tidak valid. Silakan masuk ulang.' }, { status: 401 });
  }

  let body: { suhu_objek?: unknown; suhu_ambient?: unknown; bpm?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: 'Format data tidak valid.' }, { status: 400 });
  }

  const { suhu_objek, suhu_ambient, bpm } = body;

  if (typeof suhu_objek !== 'number' || !Number.isFinite(suhu_objek)) {
    return NextResponse.json({ success: false, message: 'suhu_objek wajib berupa angka' }, { status: 400 });
  }

  if (typeof bpm !== 'number' || !Number.isFinite(bpm)) {
    return NextResponse.json({ success: false, message: 'bpm wajib berupa angka' }, { status: 400 });
  }

  const ambient = typeof suhu_ambient === 'number' && Number.isFinite(suhu_ambient) ? suhu_ambient : 30.0;
  const bpmValue = Math.trunc(bpm);

  const { data, error } = await supabaseForUser(token)
    .from('health_checks')
    .insert({
      user_id: user.id,
      user_email: user.email.toLowerCase(),
      suhu_objek,
      suhu_ambient: ambient,
      bpm: bpmValue,
      status_kesehatan: determineStatus(suhu_objek, bpmValue),
    })
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json(
      { success: false, message: error?.message || 'Gagal menyimpan data' },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, message: 'Hasil tes tersimpan', data });
}
