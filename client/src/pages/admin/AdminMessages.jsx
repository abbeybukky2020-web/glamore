import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Inbox,
  Mail,
  MailOpen,
  Reply,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { Skeleton } from '../../components/ui/Loading';
import { ConfirmDialog, PageIntro, TableWrap, Td, Th, useListParams } from '../../components/admin/AdminUI';
import { adminApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { cn, formatDate, formatDateTime, getErrorMessage, initials } from '../../lib/utils';

const PAGE_SIZE = 8;

const TABS = [
  { value: 'messages', label: 'Messages', icon: Inbox },
  { value: 'subscribers', label: 'Newsletter subscribers', icon: Users },
];

const STATUS_TABS = [
  { value: '', label: 'All messages' },
  { value: 'unread', label: 'Unread' },
];

function MessagesSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((item) => (
        <Skeleton key={item} className="h-44 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export default function AdminMessages() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [params, setParams] = useListParams({ tab: 'messages', status: '', page: 1 });
  const [deletingMessage, setDeletingMessage] = useState(null);
  const [deletingSubscriber, setDeletingSubscriber] = useState(null);
  const tab = params.tab === 'subscribers' ? 'subscribers' : 'messages';

  const messageParams = { status: params.status, page: params.page, limit: PAGE_SIZE };

  const messagesQuery = useQuery({
    queryKey: ['admin', 'messages', messageParams],
    queryFn: () => adminApi.messages(messageParams),
    placeholderData: keepPreviousData,
    enabled: tab === 'messages',
  });

  const subscribersQuery = useQuery({
    queryKey: ['admin', 'subscribers'],
    queryFn: adminApi.subscribers,
    enabled: tab === 'subscribers',
  });

  const invalidateMessages = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'messages'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  const readMutation = useMutation({
    mutationFn: ({ id, isRead }) => adminApi.updateMessage(id, isRead),
    onSuccess: (response) => {
      toast.success(response.message || 'Message updated.');
      invalidateMessages();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const deleteMessageMutation = useMutation({
    mutationFn: (id) => adminApi.deleteMessage(id),
    onSuccess: (response) => {
      toast.success(response.message || 'Message deleted.');
      setDeletingMessage(null);
      invalidateMessages();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      setDeletingMessage(null);
    },
  });

  const deleteSubscriberMutation = useMutation({
    mutationFn: (id) => adminApi.deleteSubscriber(id),
    onSuccess: (response) => {
      toast.success(response.message || 'Subscriber removed.');
      setDeletingSubscriber(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'subscribers'] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      setDeletingSubscriber(null);
    },
  });

  const messages = messagesQuery.data?.items || [];
  const messagesPagination = messagesQuery.data?.pagination || {
    page: params.page,
    pages: 1,
    total: 0,
    limit: PAGE_SIZE,
  };
  const unreadCount = messagesQuery.data?.unreadCount;

  const subscribers = subscribersQuery.data?.items || [];
  const subscriberTotal = subscribersQuery.data?.total ?? subscribers.length;

  const activeReadId = readMutation.isPending ? readMutation.variables?.id : null;

  return (
    <div>
      <PageIntro
        title="Messages"
        description="Enquiries from your contact form and everyone who has subscribed to your newsletter."
      />

      {/* Main tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-line/80 pb-4">
        {TABS.map(({ value, label, icon: Icon }) => {
          const active = tab === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => setParams({ tab: value === 'messages' ? '' : value, status: '', page: 1 }, { resetPage: false })}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition',
                active
                  ? 'border-ink bg-ink text-white'
                  : 'border-line bg-white text-ink-600 hover:border-ink-200 hover:text-ink'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              {value === 'messages' && unreadCount > 0 && (
                <span
                  className={cn(
                    'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none',
                    active ? 'bg-gold text-ink' : 'bg-gold-50 text-gold-700'
                  )}
                >
                  {unreadCount}
                </span>
              )}
              {value === 'subscribers' && active && subscriberTotal > 0 && (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-bold leading-none text-ink">
                  {subscriberTotal}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === 'messages' ? (
        <>
          {/* Status filter */}
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {STATUS_TABS.map((item) => (
              <button
                key={item.value || 'all'}
                type="button"
                onClick={() => setParams({ status: item.value })}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-bold transition',
                  params.status === item.value
                    ? 'bg-gold-50 text-gold-800 ring-1 ring-gold-200'
                    : 'text-muted hover:bg-cream hover:text-ink'
                )}
              >
                {item.label}
                {item.value === 'unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
              </button>
            ))}
          </div>

          {messagesQuery.isLoading ? (
            <MessagesSkeleton />
          ) : messagesQuery.isError ? (
            <div className="rounded-2xl border border-line bg-white p-10 text-center">
              <p className="text-sm font-medium text-ink">We couldn&rsquo;t load your messages right now.</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => messagesQuery.refetch()}>
                Try again
              </Button>
            </div>
          ) : messages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-white">
              <EmptyState
                icon={params.status === 'unread' ? Bell : Mail}
                title={params.status === 'unread' ? 'No unread messages' : 'No messages yet'}
                description={
                  params.status === 'unread'
                    ? 'You have read everything. New enquiries will appear here as they arrive.'
                    : 'When customers send you a message through the contact form, it will appear here.'
                }
                action={
                  params.status ? (
                    <Button variant="outline" onClick={() => setParams({ status: '' })}>
                      View all messages
                    </Button>
                  ) : null
                }
              />
            </div>
          ) : (
            <>
              <div className={cn('space-y-4 transition-opacity', messagesQuery.isFetching && 'opacity-70')}>
                {messages.map((message) => {
                  const busy = activeReadId === message.id;
                  const replySubject = encodeURIComponent(
                    message.subject?.toLowerCase().startsWith('re:') ? message.subject : `Re: ${message.subject || 'Your enquiry'}`
                  );
                  const replyHref = `mailto:${message.email}?subject=${replySubject}`;
                  return (
                    <article
                      key={message.id}
                      className={cn(
                        'card-lux p-5 transition',
                        !message.isRead ? 'border-l-4 border-l-gold' : 'border-l-4 border-l-transparent'
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={cn(
                              'flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold',
                              message.isRead ? 'bg-cream text-ink-600' : 'bg-ink text-gold'
                            )}
                          >
                            {initials(message.name)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold text-ink">{message.name}</p>
                              {!message.isRead ? (
                                <Badge tone="gold">New</Badge>
                              ) : (
                                <Badge tone="neutral">Read</Badge>
                              )}
                            </div>
                            <a
                              href={`mailto:${message.email}`}
                              className="block truncate text-xs text-muted transition hover:text-gold-700 hover:underline"
                            >
                              {message.email}
                            </a>
                          </div>
                        </div>
                        <time
                          dateTime={message.createdAt}
                          className="shrink-0 text-xs text-muted"
                          title={formatDateTime(message.createdAt)}
                        >
                          {formatDate(message.createdAt, { hour: 'numeric', minute: '2-digit' })}
                        </time>
                      </div>

                      <div className="mt-4 rounded-xl bg-cream/50 px-4 py-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold-700">
                          {message.subject || 'General enquiry'}
                        </p>
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-600">{message.message}</p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <a
                          href={replyHref}
                          className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-ink bg-ink px-4 text-xs font-bold text-white transition hover:border-gold hover:bg-gold hover:text-ink"
                        >
                          <Reply className="h-3.5 w-3.5" /> Reply by email
                        </a>
                        <Button
                          variant="outline"
                          size="sm"
                          loading={busy}
                          disabled={Boolean(activeReadId)}
                          onClick={() => readMutation.mutate({ id: message.id, isRead: !message.isRead })}
                        >
                          {message.isRead ? (
                            <>
                              <Mail className="h-3.5 w-3.5" /> Mark as unread
                            </>
                          ) : (
                            <>
                              <MailOpen className="h-3.5 w-3.5" /> Mark as read
                            </>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50"
                          disabled={busy}
                          onClick={() => setDeletingMessage(message)}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  Showing {(messagesPagination.page - 1) * messagesPagination.limit + 1}–
                  {Math.min(messagesPagination.page * messagesPagination.limit, messagesPagination.total)} of{' '}
                  {messagesPagination.total} messages
                </p>
                <Pagination page={params.page} pages={messagesPagination.pages} onChange={(page) => setParams({ page })} />
              </div>
            </>
          )}
        </>
      ) : subscribersQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : subscribersQuery.isError ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center">
          <p className="text-sm font-medium text-ink">We couldn&rsquo;t load your subscribers right now.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => subscribersQuery.refetch()}>
            Try again
          </Button>
        </div>
      ) : subscribers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <EmptyState
            icon={Users}
            title="No subscribers yet"
            description="When customers sign up for your newsletter from the storefront footer, their emails will be listed here."
          />
        </div>
      ) : (
        <>
          <p className="mb-3 text-xs text-muted">
            {subscriberTotal} {subscriberTotal === 1 ? 'subscriber' : 'subscribers'} · Export by copying the list below into
            your email tool.
          </p>
          <TableWrap>
            <thead>
              <tr>
                <Th>Email address</Th>
                <Th>Subscribed on</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((subscriber, index) => (
                <tr key={subscriber.id} className="transition hover:bg-cream/40">
                  <Td>
                    <div className="flex items-center gap-3">
                      <span className="w-5 shrink-0 text-right text-[11px] font-bold text-ink-300">{index + 1}</span>
                      <a
                        href={`mailto:${subscriber.email}`}
                        className="inline-flex items-center gap-2 font-semibold text-ink transition hover:text-gold-700"
                      >
                        <Mail className="h-3.5 w-3.5 text-gold-600" /> {subscriber.email}
                      </a>
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap text-xs">{formatDate(subscriber.createdAt)}</Td>
                  <Td className="text-right">
                    <button
                      type="button"
                      onClick={() => setDeletingSubscriber(subscriber)}
                      title="Remove subscriber"
                      className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold text-red-600 transition hover:bg-red-50"
                    >
                      <UserMinus className="h-3.5 w-3.5" /> Remove
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Up to 500 most recent active subscribers are shown. Removing a subscriber deletes their email from your list; if
            they sign up again later, they will reappear here.
          </p>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deletingMessage)}
        onClose={() => setDeletingMessage(null)}
        onConfirm={() => deleteMessageMutation.mutate(deletingMessage.id)}
        loading={deleteMessageMutation.isPending}
        title="Delete this message?"
        description="This action cannot be undone."
        confirmLabel="Delete message"
      >
        {deletingMessage && (
          <p className="text-sm leading-relaxed text-ink-600">
            The message from <span className="font-bold text-ink">{deletingMessage.name}</span> (
            {deletingMessage.email}) about &ldquo;{deletingMessage.subject || 'General enquiry'}&rdquo; will be permanently
            removed.
          </p>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(deletingSubscriber)}
        onClose={() => setDeletingSubscriber(null)}
        onConfirm={() => deleteSubscriberMutation.mutate(deletingSubscriber.id)}
        loading={deleteSubscriberMutation.isPending}
        title="Remove this subscriber?"
        description="They will no longer be on your newsletter list."
        confirmLabel="Remove subscriber"
      >
        {deletingSubscriber && (
          <p className="text-sm leading-relaxed text-ink-600">
            <span className="font-bold text-ink">{deletingSubscriber.email}</span> will be removed from your subscriber list.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
