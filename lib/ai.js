import * as Device from 'expo-device';
import { supabase } from './supabase';

// All AI calls go through the Supabase Edge Function "hair-ai".
// The Claude API key lives only on the server; the app never sees it.
export async function callAI(action, payload) {
  const deviceId = Device.osBuildId ?? 'unknown-device';
  const { data, error } = await supabase.functions.invoke('hair-ai', {
    body: { action, deviceId, ...payload },
  });
  if (error) {
    let message = 'Something went wrong. Please try again.';
    try {
      const body = await error.context?.json?.();
      if (body?.error) message = body.error;
    } catch {}
    throw new Error(message);
  }
  return data;
}
