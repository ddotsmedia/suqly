// Chat photos travel as an ordinary message "Photo: <url>" (see backend messages/photos.ts).
// The server refuses any photo URL it did not store, so the thread can show it as an image.
export const PHOTO_PREFIX = 'Photo: ';
const CHAT_NAME = /^https?:\/\/[^\s]+\/(?:chat|uploads)\/chat-[0-9a-f-]{36}\.webp$/;

export function parseChatPhoto(content: unknown): string | null {
  if (typeof content !== 'string' || !content.startsWith(PHOTO_PREFIX)) return null;
  const url = content.slice(PHOTO_PREFIX.length).trim();
  return CHAT_NAME.test(url) ? url : null;
}

// Short text for lists and previews ("📷 Photo" instead of a long link).
export function messagePreview(content: unknown): string {
  return parseChatPhoto(content) ? '📷 Photo' : typeof content === 'string' ? content : '';
}
