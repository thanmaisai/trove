import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';
import { env } from '@/lib/env';

const ADMIN_EMAIL = 'dev.thanmaisai@gmail.com';

export async function POST(request: Request) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient<Database>({ cookies: () => cookieStore });
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || (user.email || '').toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: 'Server not configured' }, { status: 500 });
    }

    const body = await request.json();

    // Whitelist and basic validation
    const {
      name,
      description,
      url,
      category,
      tags,
      pricing,
      image = null,
      features = null,
      favicon = null,
    } = body || {};

    if (!name || !description || !url || !category || !pricing || !Array.isArray(tags)) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const adminClient = createClient<Database>(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY
    );

    const insertPayload: Database['public']['Tables']['ai_tools']['Insert'] = {
      name,
      description,
      url,
      category,
      tags,
      pricing,
      image,
      features,
      favicon,
    };

    const { data, error } = await adminClient
      .from('ai_tools')
      .insert(insertPayload)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

