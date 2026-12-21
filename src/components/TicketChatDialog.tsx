'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquareIcon, RefreshCwIcon, SendIcon } from 'lucide-react';
import { api, assetUrl, messageOf } from '@/api/client';
import { notify } from '@/lib/toast';
import type { TicketMessage, TicketResponse } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { ImageLightbox } from '@/components/ImageLightbox';
import {
  Badge,
  Button,
  ErrorNote,
  Loading,
  Textarea,
} from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDateTime, formatRoomLabel } from '@/lib/format';
import { TICKET_PRIORITY, TICKET_STATUS } from '@/lib/status';
import { cn } from '@/lib/utils';

export function TicketChatDialog({
  ticket,
  open,
  onOpenChange,
}: {
  ticket: TicketResponse | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<TicketMessage[] | null>(null);
  const [body, setBody] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [sending, setSending] = useState(false);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    if (!ticket) return;

    setError(null);

    try {
      setMessages(await api<TicketMessage[]>(`/api/tickets/${ticket.id}/messages`));
    } catch (loadError) {
      setError(loadError);
    }
  }, [ticket]);

  useEffect(() => {
    if (open && ticket) {
      setMessages(null);
      setBody('');
      void load();
    }
  }, [load, open, ticket]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  async function send() {
    if (!ticket || !body.trim()) return;

    setSending(true);
    setError(null);

    try {
      const created = await api<TicketMessage>(`/api/tickets/${ticket.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: body.trim() }),
      });
      setMessages((current) => [...(current ?? []), created]);
      setBody('');
    } catch (sendError) {
      setError(sendError);
      notify.error(messageOf(sendError));
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[85dvh] max-h-[90dvh] flex-col overflow-hidden sm:h-[75dvh] sm:max-w-2xl">
        {ticket ? (
          <>
            <DialogHeader className="shrink-0">
              <DialogTitle className="flex items-center gap-2">
                <MessageSquareIcon className="text-brand size-5" />
                {ticket.title}
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{formatRoomLabel(ticket.roomCode)}</span>
                <Badge tone={TICKET_PRIORITY[ticket.priority].tone}>
                  {TICKET_PRIORITY[ticket.priority].label}
                </Badge>
                <Badge tone={TICKET_STATUS[ticket.status].tone}>
                  {TICKET_STATUS[ticket.status].label}
                </Badge>
              </DialogDescription>
            </DialogHeader>

            <p className="border-line bg-surface-alt/60 text-ink-soft max-h-24 shrink-0 overflow-y-auto rounded-xl border px-3.5 py-3 text-[13px] whitespace-pre-line">
              {ticket.description}
            </p>

            {ticket.photoUrls?.length > 0 ? (
              <div className="grid shrink-0 grid-cols-4 gap-1.5 sm:gap-2">
                {ticket.photoUrls.map((url, index) => (
                  <button
                    key={`${url}-${index}`}
                    type="button"
                    onClick={() => setPhotoIndex(index)}
                    className="border-line block aspect-[4/3] cursor-zoom-in overflow-hidden rounded-lg border"
                    aria-label={`Xem ảnh ticket ${index + 1}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={assetUrl(url)}
                      alt={`Ảnh ticket ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}

            <div className="flex shrink-0 items-center justify-between gap-2">
              <span className="text-ink-muted text-xs font-medium">Trao đổi</span>
              <button
                type="button"
                className="text-ink-muted hover:text-ink inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-xs"
                onClick={() => void load()}
              >
                <RefreshCwIcon className="size-3.5" />
                Làm mới
              </button>
            </div>

            {error ? <ErrorNote message={messageOf(error)} onRetry={() => void load()} /> : null}

            <div
              ref={listRef}
              className="border-line bg-surface-alt/35 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-xl border p-3"
            >
              {!messages ? <Loading label="Đang tải tin nhắn…" /> : null}

              {messages && messages.length === 0 ? (
                <p className="text-ink-muted py-8 text-center text-xs">
                  Chưa có tin nhắn. Gửi phản hồi đầu tiên bên dưới.
                </p>
              ) : null}

              {messages?.map((message) => {
                const mine = message.senderUserId === user?.id;

                return (
                  <div
                    key={message.id}
                    className={cn('flex shrink-0 flex-col gap-1', mine ? 'items-end' : 'items-start')}
                  >
                    <span className="text-ink-muted text-[11px]">
                      {mine ? 'Bạn' : message.senderName} · {formatDateTime(message.createdAt)}
                    </span>
                    <div
                      className={cn(
                        'max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] whitespace-pre-line',
                        mine
                          ? 'bg-brand text-white rounded-br-md'
                          : 'border-line bg-surface text-ink rounded-bl-md border',
                      )}
                    >
                      {message.body}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex shrink-0 items-end gap-2">
              <Textarea
                rows={2}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Nhập tin nhắn trao đổi…"
                disabled={sending}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void send();
                  }
                }}
              />
              <Button
                onClick={() => void send()}
                disabled={sending || !body.trim()}
                icon={<SendIcon className="size-4" />}
                className="shrink-0"
              >
                {sending ? 'Đang gửi…' : 'Gửi'}
              </Button>
            </div>
          </>
        ) : null}
      </DialogContent>

      <ImageLightbox
        images={ticket?.photoUrls ?? []}
        open={photoIndex !== null}
        index={photoIndex ?? 0}
        title={ticket ? `${formatRoomLabel(ticket.roomCode)} · ${ticket.title}` : 'Ảnh ticket'}
        onOpenChange={(open) => {
          if (!open) setPhotoIndex(null);
        }}
      />
    </Dialog>
  );
}
