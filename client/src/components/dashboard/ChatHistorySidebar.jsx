import { useState } from 'react'
import {
  Check,
  Loader2,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/utils/cn'

function formatRelativeDate(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function SidebarBody({
  conversations,
  activeConversationId,
  searchQuery,
  onSearchChange,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  hasNextPage,
  isLoadingList,
  onLoadMore,
  saveConsent,
  onToggleConsent,
  copy,
  onClose,
}) {
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const startRename = (conversation) => {
    setConfirmDeleteId(null)
    setEditingId(conversation.id)
    setEditingTitle(conversation.title)
  }

  const cancelRename = () => {
    setEditingId(null)
    setEditingTitle('')
  }

  const submitRename = async (event, id) => {
    event.preventDefault()
    const trimmed = editingTitle.trim()
    if (!trimmed || trimmed.length > 120) return

    setBusyId(id)
    try {
      await onRenameConversation(id, trimmed)
      cancelRename()
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async (id) => {
    setBusyId(id)
    try {
      await onDeleteConversation(id)
      setConfirmDeleteId(null)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Header + New Chat */}
      <div className="border-b border-slate-200/80 p-3.5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            {copy.historyTitle}
          </h3>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 xl:hidden"
              aria-label="Close chat history"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => {
            onNewChat()
            onClose?.()
          }}
          className="w-full"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {copy.newChat}
        </Button>

        {/* Search input */}
        <div className="relative mt-3">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            className="block w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/15"
          />
        </div>
      </div>

      {/* Conversation list */}
      <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
        {isLoadingList && conversations.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-teal-600" aria-hidden="true" />
            <span>{copy.loadingHistory}</span>
          </div>
        ) : conversations.length === 0 ? (
          <p className="px-3 py-8 text-center text-xs leading-relaxed text-slate-500">
            {searchQuery.trim() ? copy.noMatches : copy.noHistory}
          </p>
        ) : (
          <>
            {conversations.map((conversation) => {
              const isActive = conversation.id === activeConversationId
              const isEditing = editingId === conversation.id
              const isDeleting = confirmDeleteId === conversation.id
              const isBusy = busyId === conversation.id

              return (
                <div
                  key={conversation.id}
                  className={cn(
                    'group rounded-xl border p-2 transition-colors',
                    isActive
                      ? 'border-brand-200 bg-gradient-to-r from-brand-50/90 to-teal-50/70'
                      : 'border-transparent hover:border-slate-200/80 hover:bg-slate-50'
                  )}
                >
                  {isEditing ? (
                    <form
                      onSubmit={(event) => submitRename(event, conversation.id)}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(event) => setEditingTitle(event.target.value)}
                        maxLength={120}
                        autoFocus
                        aria-label={copy.rename}
                        className="min-w-0 flex-1 rounded-md border border-brand-300 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                      <button
                        type="submit"
                        disabled={isBusy || !editingTitle.trim()}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-teal-700 hover:bg-teal-100 disabled:opacity-50"
                        aria-label={copy.save}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={cancelRename}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-slate-200"
                        aria-label={copy.cancel}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  ) : isDeleting ? (
                    <div className="space-y-2 p-1">
                      <p className="text-xs font-medium text-rose-700">
                        {copy.confirmDelete}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => confirmDelete(conversation.id)}
                          className="cursor-pointer rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          {isBusy ? '…' : copy.delete}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                        >
                          {copy.cancel}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectConversation(conversation.id)
                          onClose?.()
                        }}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-2">
                          <MessageSquare
                            className={cn(
                              'h-3.5 w-3.5 shrink-0',
                              isActive ? 'text-teal-600' : 'text-slate-400'
                            )}
                            aria-hidden="true"
                          />
                          <span className="truncate text-xs font-medium text-slate-800">
                            {conversation.title}
                          </span>
                        </div>
                        <p className="mt-1 pl-5 text-[10px] text-slate-400">
                          {formatRelativeDate(conversation.updatedAt)} ·{' '}
                          {conversation.messageCount || 0} msgs
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => startRename(conversation)}
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-white hover:text-brand-600"
                          title={copy.rename}
                          aria-label={copy.rename}
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            cancelRename()
                            setConfirmDeleteId(conversation.id)
                          }}
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-white hover:text-rose-600"
                          title={copy.delete}
                          aria-label={copy.delete}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}

            {hasNextPage && (
              <div className="pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onLoadMore}
                  disabled={isLoadingList}
                  className="w-full text-xs"
                >
                  {isLoadingList ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    copy.loadMore
                  )}
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Consent toggle footer */}
      <div className="border-t border-slate-200/80 bg-slate-50/70 p-3">
        <label className="flex cursor-pointer items-start justify-between gap-2.5">
          <div className="flex items-start gap-2">
            <ShieldCheck
              className={cn(
                'mt-0.5 h-4 w-4 shrink-0',
                saveConsent ? 'text-teal-600' : 'text-slate-400'
              )}
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-medium text-slate-800">
                {copy.saveHistoryLabel}
              </p>
              <p className="text-[10px] text-slate-500">
                {saveConsent ? copy.saveHistoryOn : copy.saveHistoryOff}
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={saveConsent}
            onChange={(event) => onToggleConsent(event.target.checked)}
            className="mt-0.5 h-4 w-4 cursor-pointer accent-teal-600"
          />
        </label>
      </div>
    </div>
  )
}

/**
 * Reusable Chat History sidebar for the AI Health Assistant.
 * Renders as a docked side panel on large screens and a slide-over drawer on mobile/tablet.
 */
export function ChatHistorySidebar({ isOpen = false, onClose, ...props }) {
  return (
    <>
      <div className="hidden h-full w-72 shrink-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs xl:block">
        <SidebarBody {...props} />
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Chat history"
        >
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 right-0 w-80 max-w-[90vw] border-l border-slate-200 bg-white shadow-xl">
            <SidebarBody {...props} onClose={onClose} />
          </div>
        </div>
      )}
    </>
  )
}
