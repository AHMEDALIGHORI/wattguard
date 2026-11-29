import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ApplianceItem, MeterLogEntry } from './lesco';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export interface CloudMeterPayload {
  clerk_user_id: string;
  household_name: string;
  previous_reading: number;
  current_reading: number;
  days_elapsed: number;
  billing_cycle_days: number;
  target_slab_units: number;
  is_protected_eligible: boolean;
  roommate_count: number;
  appliances: ApplianceItem[];
  meter_log: MeterLogEntry[];
  six_month_history: number[];
}

export async function fetchCloudMeter(
  clerkUserId: string
): Promise<CloudMeterPayload | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('wattguard_meters')
    .select('*')
    .eq('clerk_user_id', clerkUserId)
    .maybeSingle();

  if (error || !data) return null;
  return data as CloudMeterPayload;
}

export async function upsertCloudMeter(
  payload: CloudMeterPayload
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase
    .from('wattguard_meters')
    .upsert(
      { ...payload, updated_at: new Date().toISOString() },
      { onConflict: 'clerk_user_id' }
    );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
