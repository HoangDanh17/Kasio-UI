'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '@/api/client';
import type {
  NotificationResponse,
  PagedResponse,
  UnreadNotificationCount,
} from '@/api/types';
import { createRealtimeConnection } from '@/lib/realtime';
import { cn } from '@/lib/utils';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const loadCount = useCallback(async () => {
    try {
      const result = await api<UnreadNotificationCount>('/api/notifications/unread-count');
      setCount(result.count);
    } catch {
      // Bell không được làm hỏng layout khi API tạm lỗi.
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const result = await api<PagedResponse<NotificationResponse>>(
        '/api/notifications?page=1&pageSize=8',
      );
      setItems(result.items);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCount();
    const timer = window.setInterval(() => void loadCount(), 30_000);
    const onFocus = () => void loadCount();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadCount]);

  useEffect(() => {
    const connection = createRealtimeConnection('/hubs/notifications');

    connection.on('NotificationCreated', (notification: NotificationResponse) => {
      setItems((current) => {
        if (current.some((entry) => entry.id === notification.id)) {
          return current;
        }

        return [notification, ...current].slice(0, 8);
      });
      void loadCount();
    });

    connection.onreconnected(() => {
      void loadCount();
    });

    connection.start().catch(() => {
      // SignalR lỗi thì fallback polling 30s phía trên vẫn hoạt động.
    });

    return () => {
      connection.off('NotificationCreated');
      void connection.stop();
    };
  }, [loadCount]);

  useEffect(() => {
    if (!open) return;

    void loadItems();

    const onPointerDown = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open, loadItems]);

  async function markRead(item: NotificationResponse) {
    if (item.isRead) return;

    setItems((current) =>
      current.map((entry) => (entry.id === item.id ? { ...entry, isRead: true } : entry)),
    );
    setCount((current) => Math.max(0, current - 1));

    try {
      await api<NotificationResponse>(`/api/notifications/${item.id}/read`, {
        method: 'POST',
      });
    } catch {
      void loadCount();
    }
  }

  async function markAllRead() {
    setItems((current) => current.map((entry) => ({ ...entry, isRead: true })));
    setCount(0);

    try {
      await api<number>('/api/notifications/read-all', { method: 'POST' });
    } catch {
      void loadItems();
      void loadCount();
    }
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        aria-label="Thông báo"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="text-rail-muted hover:text-rail-ink relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-0 bg-white/5 transition-colors hover:bg-white/10 lg:h-9 lg:w-9"
      >
        <Bell className="h-[18px] w-[18px]" />
        {count > 0 ? (
          <span className="bg-danger absolute -top-1 -right-1 grid min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold text-white">
            {count > 99 ? '99+' : count}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="border-line-strong bg-surface text-ink fixed inset-x-3 top-16 z-[120] overflow-hidden rounded-xl border shadow-2xl lg:absolute lg:inset-x-auto lg:top-11 lg:left-0 lg:z-50 lg:w-[min(340px,calc(100vw-2rem))]">
          <div className="border-line flex items-center justify-between border-b px-3.5 py-2.5">
            <strong className="text-[13px]">Thông báo</strong>
            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={count === 0}
              className="text-brand inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[11.5px] font-semibold disabled:cursor-default disabled:opacity-40"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Đọc tất cả
            </button>
          </div>

          <div className="max-h-[min(60dvh,420px)] overflow-y-auto lg:max-h-[360px]">
            {loading && items.length === 0 ? (
              <p className="text-ink-muted px-3.5 py-5 text-[12.5px]">Đang tải…</p>
            ) : error ? (
              <button
                type="button"
                onClick={() => void loadItems()}
                className="text-danger w-full cursor-pointer border-0 bg-transparent px-3.5 py-5 text-left text-[12.5px]"
              >
                Không tải được thông báo. Bấm để thử lại.
              </button>
            ) : items.length === 0 ? (
              <p className="text-ink-muted px-3.5 py-5 text-[12.5px]">Chưa có thông báo nào.</p>
            ) : (
              <ul className="divide-line m-0 list-none divide-y p-0">
                {items.map((item) => {
                  const content = (
                    <>
                      <span
                        className={cn(
                          'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                          item.isRead ? 'bg-transparent' : 'bg-brand',
                        )}
                      />
                      <span className="min-w-0">
                        <span
                          className={cn(
                            'block truncate text-[12.5px]',
                            item.isRead ? 'font-medium' : 'font-bold',
                          )}
                        >
                          {item.title}
                        </span>
                        <span className="text-ink-muted mt-0.5 block line-clamp-2 text-[11.5px] leading-4">
                          {item.body}
                        </span>
                      </span>
                    </>
                  );

                  const safeLink =
                    item.link?.startsWith('/') && !item.link.startsWith('//')
                      ? item.link
                      : null;

                  return (
                    <li key={item.id}>
                      {safeLink ? (
                        <Link
                          href={safeLink}
                          onClick={() => {
                            void markRead(item);
                            setOpen(false);
                          }}
                          className="hover:bg-surface-alt flex gap-2.5 px-3.5 py-2.5 no-underline transition-colors"
                        >
                          {content}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void markRead(item)}
                          className="hover:bg-surface-alt flex w-full cursor-pointer gap-2.5 border-0 bg-transparent px-3.5 py-2.5 text-left transition-colors"
                        >
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
