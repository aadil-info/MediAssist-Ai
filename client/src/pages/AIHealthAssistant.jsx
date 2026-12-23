import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bot,
  Globe,
  History,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { ChatHistorySidebar } from '@/components/dashboard'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { AI_CHAT_LIMITS, sendAiChatRequest } from '@/services/aiService'
import { extractApiError } from '@/services/apiClient'
import {
  createConversationRequest,
  deleteConversationRequest,
  getConversationRequest,
  listConversationsRequest,
  renameConversationRequest,
  sendConversationMessageRequest,
} from '@/services/conversationService'
import {
  ASSISTANT_COPY,
  ASSISTANT_LANGUAGES,
  SUGGESTED_QUESTIONS,
} from '@/utils/aiAssistantData'
import { cn } from '@/utils/cn'
import { getInitials } from '@/utils/dashboardData'

function createMessageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function formatMessageTime(isoString) {
  if (!isoString) return ''
  try {
    return new Date(isoString).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

function MessageBubble({ message, userInitials, copy }) {
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="flex items-end justify-end gap-2.5">
        <div className="max-w-[85%] space-y-1 sm:max-w-[75%]">
          <div className="flex items-center justify-end gap-2 text-[11px] text-slate-500">
            <span>{copy.userLabel}</span>
            <span>{formatMessageTime(message.createdAt)}</span>
          </div>
          <div className="rounded-2xl rounded-br-sm bg-brand-600 px-4 py-3 text-sm leading-relaxed text-white shadow-xs whitespace-pre-wrap break-words">
            {message.content}
          </div>
        </div>
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700"
          aria-hidden="true"
        >
          {userInitials}
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-start justify-start gap-2.5">
      <span
        className="mt-5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-500 text-white shadow-xs"
        aria-hidden="true"
      >
        <Bot className="h-4 w-4" />
      </span>

      <div className="max-w-[88%] space-y-2 sm:max-w-[78%]">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          <span className="font-semibold text-slate-700">{copy.aiLabel}</span>
          <Badge tone="teal" className="px-2 py-0 text-[10px]">
            {copy.aiRoleTag}
          </Badge>
          <span>{formatMessageTime(message.createdAt)}</span>
        </div>

        <div className="rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-4 py-3.5 text-sm leading-relaxed text-slate-800 shadow-xs">
          {message.isEmergencyGuidance && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">{copy.emergencyTitle}</p>
                <p className="mt-0.5 leading-relaxed">{copy.emergencyBody}</p>
              </div>
            </div>
          )}

          <p className="whitespace-pre-wrap break-words">{message.content}</p>

          {message.disclaimer && (
            <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] leading-relaxed text-slate-500">
              {message.disclaimer}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Interactive MediAssist AI Health Assistant with optional consented MongoDB chat history.
 * - When saveConsent is true: persists via /api/conversations & /api/conversations/:id/messages.
 * - When saveConsent is false: runs ephemerally via stateless POST /api/ai/chat.
 */
export function AIHealthAssistant() {
  const { user } = useAuth()
  const [language, setLanguage] = useState('en')
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [inputError, setInputError] = useState('')
  const [apiError, setApiError] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [lastFailedAction, setLastFailedAction] = useState(null)

  // Conversation history & privacy consent state
  const [conversations, setConversations] = useState([])
  const [activeConversationId, setActiveConversationId] = useState(null)
  const [activeTitle, setActiveTitle] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [isLoadingList, setIsLoadingList] = useState(false)
  const [isLoadingConversation, setIsLoadingConversation] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)

  // Explicit opt-in consent before persisting chats in MongoDB
  const [saveConsent, setSaveConsent] = useState(false)
  const [consentDismissed, setConsentDismissed] = useState(false)

  const bottomRef = useRef(null)
  const isRequestInFlightRef = useRef(false)
  const copy = ASSISTANT_COPY[language]
  const suggestedQuestions = SUGGESTED_QUESTIONS[language]
  const userInitials = getInitials(user?.name)

  const fetchHistory = useCallback(async ({ nextPage = 1, append = false, query = '' } = {}) => {
    setIsLoadingList(true)
    try {
      const response = await listConversationsRequest({
        page: nextPage,
        limit: 20,
        search: query,
      })
      const items = response?.data?.conversations || []
      const pagination = response?.data?.pagination

      setConversations((prev) => (append ? [...prev, ...items] : items))
      setPage(pagination?.page || nextPage)
      setHasNextPage(Boolean(pagination?.hasNextPage))
    } catch {
      // Silently ignore background list errors; active chat remains usable
    } finally {
      setIsLoadingList(false)
    }
  }, [])

  // Debounced history load/search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory({ nextPage: 1, append: false, query: searchQuery })
    }, searchQuery ? 300 : 0)

    return () => clearTimeout(timer)
  }, [searchQuery, fetchHistory])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isLoading])

  const upsertConversationSummary = (summary) => {
    if (!summary?.id) return
    setConversations((prev) => {
      const withoutCurrent = prev.filter((item) => item.id !== summary.id)
      return [summary, ...withoutCurrent]
    })
  }

  const handleNewChat = () => {
    setActiveConversationId(null)
    setActiveTitle('')
    setMessages([])
    setApiError(null)
    setInputError('')
    setLastFailedAction(null)
  }

  const handleSelectConversation = async (id) => {
    if (isLoading || isLoadingConversation || id === activeConversationId) return

    setApiError(null)
    setInputError('')
    setLastFailedAction(null)
    setIsLoadingConversation(true)

    try {
      const response = await getConversationRequest(id)
      const conv = response?.data?.conversation
      if (!conv) return

      setActiveConversationId(conv.id)
      setActiveTitle(conv.title || '')
      setSaveConsent(true)
      setConsentDismissed(true)
      setMessages(
        (conv.messages || []).map((msg, idx) => ({
          id: `${conv.id}-${idx}-${msg.timestamp || idx}`,
          role: msg.role,
          content: msg.content,
          createdAt: msg.timestamp,
          disclaimer: msg.role === 'assistant' ? copy.disclaimerBody : undefined,
        }))
      )
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to load conversation.'))
    } finally {
      setIsLoadingConversation(false)
    }
  }

  const handleRenameConversation = async (id, title) => {
    try {
      const response = await renameConversationRequest(id, title)
      const updated = response?.data?.conversation
      if (updated) {
        setConversations((prev) =>
          prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
        )
        if (activeConversationId === id) {
          setActiveTitle(updated.title)
        }
      }
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to rename conversation.'))
      throw error
    }
  }

  const handleDeleteConversation = async (id) => {
    try {
      await deleteConversationRequest(id)
      setConversations((prev) => prev.filter((item) => item.id !== id))
      if (activeConversationId === id) {
        handleNewChat()
      }
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to delete conversation.'))
      throw error
    }
  }

  const handleToggleConsent = (enabled) => {
    setSaveConsent(enabled)
    setConsentDismissed(true)
    if (!enabled && activeConversationId) {
      handleNewChat()
    }
  }

  const executeSend = async ({ text, conversationId, ephemeralMessages, appendUserMessage }) => {
    if (isRequestInFlightRef.current) return
    isRequestInFlightRef.current = true

    setApiError(null)
    setInputError('')
    setLastFailedAction(null)

    if (appendUserMessage) {
      setMessages((prev) => [...prev, appendUserMessage])
    }

    setIsLoading(true)

    try {
      const shouldPersist = Boolean(conversationId) || saveConsent

      if (shouldPersist) {
        let targetConversationId = conversationId
        if (!targetConversationId) {
          const created = await createConversationRequest({ consent: true })
          targetConversationId = created?.data?.conversation?.id
          if (!targetConversationId) {
            throw new Error('Could not initialize saved conversation.')
          }
          setActiveConversationId(targetConversationId)
        }

        const result = await sendConversationMessageRequest(targetConversationId, text)
        const data = result?.data
        if (!data?.assistantMessage?.content) {
          throw new Error('The assistant returned an unexpected response.')
        }

        upsertConversationSummary(data.conversation)
        setActiveTitle(data.conversation?.title || activeTitle)

        setMessages((prev) => [
          ...prev,
          {
            id: createMessageId(),
            role: 'assistant',
            content: data.assistantMessage.content,
            disclaimer: data.disclaimer || copy.disclaimerBody,
            isEmergencyGuidance: Boolean(data.isEmergencyGuidance),
            createdAt: data.assistantMessage.timestamp || new Date().toISOString(),
          },
        ])
      } else {
        const response = await sendAiChatRequest(ephemeralMessages)
        const data = response?.data

        if (!data?.reply) {
          throw new Error('The assistant returned an unexpected response.')
        }

        setMessages((prev) => [
          ...prev,
          {
            id: createMessageId(),
            role: 'assistant',
            content: data.reply,
            disclaimer: data.disclaimer || copy.disclaimerBody,
            isEmergencyGuidance: Boolean(data.isEmergencyGuidance),
            createdAt: data.generatedAt || new Date().toISOString(),
          },
        ])
      }
    } catch (error) {
      setApiError(extractApiError(error))
      setLastFailedAction({ text, conversationId, ephemeralMessages })
    } finally {
      isRequestInFlightRef.current = false
      setIsLoading(false)
    }
  }

  const handleSendText = async (rawText) => {
    if (isLoading || isRequestInFlightRef.current || isLoadingConversation) return

    const trimmed = rawText.trim()
    if (!trimmed) {
      setInputError(copy.validationEmpty)
      return
    }

    if (trimmed.length > AI_CHAT_LIMITS.MAX_MESSAGE_LENGTH) {
      setInputError(copy.validationTooLong)
      return
    }

    const userMessage = {
      id: createMessageId(),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    }

    const nextEphemeral = [...messages, userMessage]
    setInputValue('')

    await executeSend({
      text: trimmed,
      conversationId: activeConversationId,
      ephemeralMessages: nextEphemeral,
      appendUserMessage: userMessage,
    })
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    handleSendText(inputValue)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSendText(inputValue)
    }
  }

  const handleRetry = () => {
    if (!lastFailedAction || isLoading) return
    executeSend({ ...lastFailedAction, appendUserMessage: null })
  }

  const handleClearChat = () => {
    if (isLoading) return
    handleNewChat()
  }

  const isOverLimit = inputValue.length > AI_CHAT_LIMITS.MAX_MESSAGE_LENGTH
  const isPersistedMode = Boolean(activeConversationId) || saveConsent

  return (
    <div className="flex flex-col gap-4">
      {/* Persistent medical disclaimer banner */}
      <Alert variant="warning" title={copy.disclaimerTitle}>
        {copy.disclaimerBody}
      </Alert>

      {/* Main split workspace: Chat History sidebar + Chat thread */}
      <div className="flex h-[calc(100vh-17rem)] min-h-[540px] max-h-[820px] gap-4">
        <ChatHistorySidebar
          isOpen={historyOpen}
          onClose={() => setHistoryOpen(false)}
          conversations={conversations}
          activeConversationId={activeConversationId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onNewChat={handleNewChat}
          onSelectConversation={handleSelectConversation}
          onRenameConversation={handleRenameConversation}
          onDeleteConversation={handleDeleteConversation}
          hasNextPage={hasNextPage}
          isLoadingList={isLoadingList}
          onLoadMore={() =>
            fetchHistory({ nextPage: page + 1, append: true, query: searchQuery })
          }
          saveConsent={saveConsent}
          onToggleConsent={handleToggleConsent}
          copy={copy}
        />

        <Card className="flex min-w-0 flex-1 flex-col overflow-hidden p-0 shadow-[var(--shadow-card)]">
          {/* Chat Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-500 text-white shadow-xs">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                    {activeTitle || copy.title}
                  </h2>
                  <Badge tone={isPersistedMode ? 'blue' : 'neutral'} className="hidden sm:inline-flex">
                    {isPersistedMode ? copy.savedBadge : copy.temporaryBadge}
                  </Badge>
                </div>
                <p className="truncate text-xs text-slate-500">{copy.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setHistoryOpen(true)}
                className="xl:hidden"
                aria-label={copy.historyButton}
              >
                <History className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{copy.historyButton}</span>
              </Button>

              <div
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                role="group"
                aria-label="Conversation language"
              >
                <Globe className="ml-2 mr-1 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                {ASSISTANT_LANGUAGES.map((lang) => {
                  const isActive = language === lang.code
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setLanguage(lang.code)}
                      aria-pressed={isActive}
                      className={cn(
                        'cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                        isActive
                          ? 'bg-white text-brand-700 shadow-xs ring-1 ring-inset ring-slate-200/80'
                          : 'text-slate-600 hover:text-slate-900'
                      )}
                    >
                      {lang.label}
                    </button>
                  )
                })}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleClearChat}
                disabled={isLoading || (messages.length === 0 && !apiError && !inputValue && !activeConversationId)}
                aria-label={copy.clearChat}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{copy.clearChat}</span>
              </Button>
            </div>
          </div>

          {/* Explicit opt-in consent prompt shown before saving chats */}
          {!saveConsent && !consentDismissed && !activeConversationId && (
            <div className="border-b border-teal-100 bg-teal-50/60 px-4 py-3 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                  <div className="text-xs text-teal-900">
                    <p className="font-semibold">{copy.consentBannerTitle}</p>
                    <p className="mt-0.5 leading-relaxed text-teal-800">
                      {copy.consentBannerBody}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="teal"
                    size="sm"
                    onClick={() => handleToggleConsent(true)}
                  >
                    {copy.enableSaving}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConsentDismissed(true)}
                  >
                    {copy.stayTemporary}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Messages Thread */}
          <div
            className="flex-1 space-y-5 overflow-y-auto bg-slate-50/60 px-4 py-5 sm:px-6"
            aria-live="polite"
          >
            {isLoadingConversation ? (
              <div className="flex h-full items-center justify-center gap-2.5 text-sm text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
                <span>{copy.loadingConversation}</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center py-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-teal-50 text-teal-600 ring-1 ring-inset ring-teal-200/70">
                  <Sparkles className="h-7 w-7" aria-hidden="true" />
                </div>

                <h3 className="mt-4 text-lg font-semibold text-slate-900 sm:text-xl">
                  {copy.emptyTitle}
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
                  {copy.emptySubtitle}
                </p>

                <div className="mt-7 w-full text-left">
                  <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {copy.suggestedHeading}
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {suggestedQuestions.map((question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => handleSendText(question)}
                        disabled={isLoading}
                        className="cursor-pointer rounded-xl border border-slate-200/90 bg-white px-4 py-3 text-left text-xs leading-relaxed text-slate-700 shadow-xs transition-all hover:border-teal-300 hover:bg-teal-50/40 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-60 sm:text-sm"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {messages.map((message) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    userInitials={userInitials}
                    copy={copy}
                  />
                ))}

                {isLoading && (
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-500 text-white shadow-xs"
                      aria-hidden="true"
                    >
                      <Bot className="h-4 w-4" />
                    </span>
                    <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-4 py-3 text-sm text-slate-600 shadow-xs">
                      <Loader2 className="h-4 w-4 animate-spin text-teal-600" aria-hidden="true" />
                      <span>{copy.thinking}</span>
                    </div>
                  </div>
                )}
              </>
            )}

            {apiError && (
              <div className="mx-auto max-w-2xl">
                <Alert variant="error" title={apiError.message} details={apiError.details}>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {lastFailedAction && apiError.code !== 'INSUFFICIENT_QUOTA' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRetry}
                        disabled={isLoading}
                        className="border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        {copy.retry}
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => setApiError(null)}
                      className="cursor-pointer text-xs font-medium text-rose-700 underline-offset-2 hover:underline"
                    >
                      {copy.dismiss}
                    </button>
                  </div>
                </Alert>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-200/80 bg-white p-3 sm:p-4"
          >
            <div className="flex items-end gap-2.5">
              <div className="min-w-0 flex-1">
                <label htmlFor="ai-chat-input" className="sr-only">
                  {copy.placeholder}
                </label>
                <textarea
                  id="ai-chat-input"
                  rows={2}
                  value={inputValue}
                  onChange={(event) => {
                    setInputValue(event.target.value)
                    if (inputError) setInputError('')
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={copy.placeholder}
                  disabled={isLoading || isLoadingConversation}
                  className={cn(
                    'block w-full resize-none rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900',
                    'placeholder:text-slate-400 shadow-xs transition-colors focus:outline-none focus:ring-2',
                    inputError || isOverLimit
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:border-brand-500 focus:ring-brand-500/20',
                    'disabled:cursor-not-allowed disabled:bg-slate-50'
                  )}
                />
              </div>

              <Button
                type="submit"
                variant="teal"
                size="md"
                disabled={isLoading || isLoadingConversation || !inputValue.trim() || isOverLimit}
                className="h-[46px] shrink-0 px-4 sm:px-5"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{copy.send}</span>
              </Button>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 text-slate-500">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden="true" />
                <span>
                  {inputError ||
                    (isPersistedMode ? copy.privacyNoteSaved : copy.privacyNoteUnsaved)}
                </span>
              </div>
              <span
                className={cn(
                  'font-medium tabular-nums',
                  isOverLimit ? 'text-rose-600' : 'text-slate-400'
                )}
              >
                {inputValue.length} / {AI_CHAT_LIMITS.MAX_MESSAGE_LENGTH}
              </span>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
