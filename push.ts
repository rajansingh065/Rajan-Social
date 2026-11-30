import { supabase } from './supabase';

export type SocialPushKind = 'like' | 'comment' | 'follow' | 'follow_request' | 'message';

export async function sendSocialPush(recipientId: string, kind: SocialPushKind, entityId: string) {
  if (!recipientId || !entityId) return;
  try {
    const { error } = await supabase.functions.invoke('send-social-push', {
      body: { recipient_id: recipientId, kind, entity_id: entityId },
    });
    if (error) console.warn('Push delivery request failed:', error.message);
  } catch (error) {
    console.warn('Push delivery request failed:', error);
  }
}
