import { useCallback, useEffect, useMemo, useState } from 'react';
import { Archive, Inbox, Mail, MailOpen, RefreshCw, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState, ErrorState, LoadingState, StatusBanner } from '../../components/States';
import { useToast } from '../../context/ToastContext';
import { api, errorMessage } from '../../lib/api';
import { cx, formatDate } from '../../lib/format';
import type { ContactMessage, MessageStatus } from '../../lib/types';

type Filter = 'all' | 'new' | 'read' | 'archived';

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'read', label: 'Read' },
  { id: 'archived', label: 'Archived' },
];

const STATUS_STYLES: Record<MessageStatus, string> = {
  new: 'border-cyan-400/30 bg-cyan-400/10 text-cyan-200',
  read: 'border-white/10 bg-white/5 text-slate-300',
  archived: 'border-amber-400/25 bg-amber-400/10 text-amber-200',
};

export function MessagesPanel({ token }: { token: string }) {
  const toast = useToast();

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ContactMessage | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (mode === 'initial') setLoading(true);
      else setRefreshing(true);
      try {
        const { items } = await api.listMessages(token);
        setMessages(items);
        setError(null);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void load('initial');
  }, [load]);

  const counts = useMemo(() => {
    const result: Record<Filter, number> = { all: messages.length, new: 0, read: 0, archived: 0 };
    for (const message of messages) result[message.status] += 1;
    return result;
  }, [messages]);

  const visible = useMemo(
    () => (filter === 'all' ? messages : messages.filter((message) => message.status === filter)),
    [messages, filter],
  );

  const changeStatus = async (message: ContactMessage, status: MessageStatus) => {
    setBusyId(message.id);
    try {
      const { item } = await api.updateMessageStatus(token, message.id, status);
      setMessages((current) => current.map((existing) => (existing.id === item.id ? item : existing)));
      toast.success(
        status === 'read' ? 'Message marked as read.' : status === 'archived' ? 'Message archived.' : 'Message updated.',
      );
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.deleteMessage(token, deleting.id);
      setMessages((current) => current.filter((existing) => existing.id !== deleting.id));
      toast.success('Message deleted.');
      setDeleting(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Contact messages</h2>
          <p className="mt-1 text-sm text-slate-400">
            Messages submitted through the public contact form. Mark them as read or archive them once handled.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip-neutral">{counts.new} new</span>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => void load('refresh')}
            disabled={loading || refreshing}
          >
            <RefreshCw className={cx('h-3.5 w-3.5', refreshing && 'animate-spin')} aria-hidden="true" />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && messages.length > 0 && (
        <StatusBanner tone="error" title="Could not refresh messages" className="mt-4">
          {error}
        </StatusBanner>
      )}

      {!loading && !(error && messages.length === 0) && (
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter messages by status">
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={filter === id ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
            >
              {label} ({counts[id]})
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading messages…" />
      ) : error && messages.length === 0 ? (
        <ErrorState title="Could not load messages" message={error} onRetry={() => void load('initial')} />
      ) : visible.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
            title={messages.length === 0 ? 'No messages yet' : `No ${filter} messages`}
            description={
              messages.length === 0
                ? 'Messages submitted through the public contact form will appear here.'
                : 'Try a different filter to see other messages.'
            }
          />
        </div>
      ) : (
        <ul className="mt-5 space-y-4">
          {visible.map((message) => {
            const busy = busyId === message.id;
            return (
              <li key={message.id} className="glass-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-100">{message.name}</h3>
                      <span
                        className={cx(
                          'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider',
                          STATUS_STYLES[message.status],
                        )}
                      >
                        {message.status}
                      </span>
                    </div>
                    <a
                      href={`mailto:${message.email}`}
                      className="mt-1 inline-flex items-center gap-1.5 break-all text-sm text-cyan-300 hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      {message.email}
                    </a>
                  </div>
                  <p className="text-xs text-slate-500">{formatDate(message.createdAt)}</p>
                </div>

                <div className="mt-4 rounded-xl border border-white/5 bg-white/[0.02] p-4">
                  <p className="text-sm font-semibold text-slate-200">{message.subject || 'No subject'}</p>
                  <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-slate-300">
                    {message.message}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    {message.readAt ? `Read on ${formatDate(message.readAt)}` : 'Not read yet'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {message.status !== 'read' && (
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => void changeStatus(message, 'read')}
                        disabled={busy}
                      >
                        <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark as read
                      </button>
                    )}
                    {message.status !== 'archived' && (
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => void changeStatus(message, 'archived')}
                        disabled={busy}
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        Archive
                      </button>
                    )}
                    {message.status === 'archived' && (
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => void changeStatus(message, 'new')}
                        disabled={busy}
                      >
                        <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                        Restore
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-danger btn-sm"
                      onClick={() => setDeleting(message)}
                      disabled={busy}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete message?"
        message={
          <>
            This permanently deletes the message from{' '}
            <span className="font-semibold text-slate-100">{deleting?.name}</span>
            {deleting?.email ? ` (${deleting.email})` : ''} in the Supabase database. This action cannot be undone.
          </>
        }
        busy={deleteBusy}
        onCancel={() => {
          if (!deleteBusy) setDeleting(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
