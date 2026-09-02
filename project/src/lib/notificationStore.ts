import type { AppNotification } from './notifications';

const NOTIF_KEY = 'aether_notifications';

export function getNotifications(userId: string): AppNotification[] {
  try {
    const raw = localStorage.getItem(`${NOTIF_KEY}_${userId}`);
    if (!raw) return [];
    return JSON.parse(raw) as AppNotification[];
  } catch {
    return [];
  }
}

export function addNotification(userId: string, notif: Omit<AppNotification, 'id' | 'timestamp' | 'read'>): AppNotification {
  const full: AppNotification = {
    ...notif,
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    read: false,
  };
  const list = getNotifications(userId);
  list.unshift(full);
  try {
    localStorage.setItem(`${NOTIF_KEY}_${userId}`, JSON.stringify(list.slice(0, 50)));
  } catch {
    // ignore
  }
  return full;
}

export function markAllRead(userId: string): void {
  const list = getNotifications(userId);
  list.forEach((n) => { n.read = true; });
  try {
    localStorage.setItem(`${NOTIF_KEY}_${userId}`, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function clearNotifications(userId: string): void {
  try {
    localStorage.removeItem(`${NOTIF_KEY}_${userId}`);
  } catch {
    // ignore
  }
}

export function getUnreadCount(userId: string): number {
  return getNotifications(userId).filter((n) => !n.read).length;
}
