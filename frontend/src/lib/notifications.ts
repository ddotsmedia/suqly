// Notification rows store their text in `body` (backend Notification entity). Some
// alerts end with a site path such as "/listings/12"; it is shown as a link, not as text.
export interface NotificationRow {
  id: number;
  title: string;
  body?: string | null;
  message?: string | null;
  topic?: string | null;
  isRead: boolean;
  createdAt: string;
}

export function splitNotification(n: Pick<NotificationRow, 'body' | 'message'>): { text: string; href: string | null } {
  const raw = (n.body ?? n.message ?? '').trim();
  const m = raw.match(/(?:^|\s)(\/listings\/\d+)$/);
  return m ? { text: raw.slice(0, m.index).trim(), href: m[1] } : { text: raw, href: null };
}
