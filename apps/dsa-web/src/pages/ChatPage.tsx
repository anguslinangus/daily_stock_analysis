import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Markdown from 'react-markdown';
import { Check, Download, History, Send, SquarePen } from 'lucide-react';
import { ChatStrategyPicker } from '../components/chat/ChatStrategyPicker';
import { cn } from '../utils/cn';
import { agentApi } from '../api/agent';
import { systemConfigApi } from '../api/systemConfig';
import { ApiErrorAlert, Badge, Button, ConfirmDialog, Drawer, EmptyState, InlineAlert, ScrollArea, Tooltip } from '../components/common';
import { useShellSlot } from '../components/layout/ShellSlotContext';
import { DeskPanel, TemplateFigures } from '../components/report/DeskPanel';
import { MarkdownSpan } from '../components/report/ReportMarkdownBody';
import { REPORT_REMARK_PLUGINS } from '../utils/remarkReportMarks';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { createParsedApiError, getParsedApiError, localizeParsedApiError, type ParsedApiError } from '../api/error';
import type { AgentStatusResponse, SkillInfo } from '../api/agent';
import {
  useAgentChatStore,
  type Message,
  type ProgressStep,
} from '../stores/agentChatStore';
import { downloadSession, formatSessionAsMarkdown } from '../utils/chatExport';
import type { ChatFollowUpContext } from '../utils/chatFollowUp';
import {
  buildFollowUpPrompt,
  parseFollowUpRecordId,
  resolveChatFollowUpContext,
  sanitizeFollowUpStockCode,
  sanitizeFollowUpStockName,
} from '../utils/chatFollowUp';
import { isNearBottom } from '../utils/chatScroll';
import { getReportText, resolveReportTextLanguage } from '../utils/reportLanguage';
import {
  findMatchingStockCode,
  includesStockCode,
  resolveRegisteredIndexCanonical,
} from '../utils/stockCode';
import { useStockIndex } from '../hooks/useStockIndex';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import type { UiLanguage, UiTextKey } from '../i18n/uiText';
import { agentSkillLabel, CHAT_QUICK_QUESTION_TEXT, type ChatQuickQuestionId } from '../locales/featureText';

// Quick question examples shown on empty state
type ActiveStockContext = Pick<ChatFollowUpContext, 'stock_code' | 'stock_name'>;

type QuickQuestion = {
  label: string;
  skill: string;
  stockContext?: ActiveStockContext;
};

// Label and stock name come from CHAT_QUICK_QUESTION_TEXT in the current interface language.
const QUICK_QUESTION_DEFS: Array<{ id: ChatQuickQuestionId; skill: string; stockCode: string }> = [
  { id: 'chanMoutai', skill: 'chan_theory', stockCode: '600519' },
  { id: 'waveCatl', skill: 'wave_theory', stockCode: '300750' },
  { id: 'trendByd', skill: 'bull_trend', stockCode: '002594' },
  { id: 'boxSmic', skill: 'box_oscillation', stockCode: '688981' },
  { id: 'trendTencent', skill: 'bull_trend', stockCode: 'HK00700' },
  { id: 'emotionEastmoney', skill: 'emotion_cycle', stockCode: '300059' },
];

const getQuickQuestions = (language: UiLanguage): QuickQuestion[] => QUICK_QUESTION_DEFS.map(({ id, skill, stockCode }) => {
  const text = CHAT_QUICK_QUESTION_TEXT[language][id];
  return { label: text.label, skill, stockContext: { stock_code: stockCode, stock_name: text.stockName } };
});

const MAX_SELECTED_SKILLS = 3;
const CHAT_MARKDOWN_COMPONENTS = { span: MarkdownSpan };
// Top bar slot controls: 34px on desktop, 44px touch targets below 768px.
const SLOT_BUTTON = cn(
  'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-input bg-transparent px-3 text-sm text-secondary-text transition-colors md:h-[34px] md:min-w-[34px]',
  'hover:border-foreground/40 hover:bg-hover hover:text-foreground active:border-foreground/40 active:bg-pressed active:text-foreground disabled:cursor-not-allowed disabled:opacity-50',
);
const SESSION_DATE_LOCALES: Record<string, string> = { zh: 'zh-CN', 'zh-TW': 'zh-TW', en: 'en-US' };
const CONTEXT_COMPRESSION_CONFIG_KEY = 'AGENT_CONTEXT_COMPRESSION_ENABLED';
const getMessageSkillNames = (msg: Message): string[] => {
  if (msg.skillNames?.length) return msg.skillNames;
  if (msg.skillName) return [msg.skillName];
  if (msg.skills?.length) return msg.skills;
  if (msg.skill) return [msg.skill];
  return [];
};

const getMessageSkillLabel = (msg: Message, separator: string): string => getMessageSkillNames(msg).join(separator);

const isStageDoneSuccessful = (status?: string): boolean => {
  if (!status) return true;
  const normalized = status.trim().toLowerCase();
  return ['completed', 'success', 'succeeded', 'done'].includes(normalized);
};

const getStageDoneLabel = (step: ProgressStep): string => {
  const stage = step.stage || 'stage';
  if (step.message) return step.message;
  if (isStageDoneSuccessful(step.status)) return `${stage} completed`;
  return `${stage} ${step.status || 'finished'}`;
};

const getPipelineBudgetSkippedLabel = (step: ProgressStep): string => {
  if (step.message) return step.message;
  return `${step.stage || 'pipeline'} skipped: insufficient budget`;
};

const ChatPage: React.FC = () => {
  const { language: uiLanguage, t } = useUiLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [input, setInput] = useState('');
  const [skills, setSkills] = useState<SkillInfo[]>([]);
  const [defaultSkillIds, setDefaultSkillIds] = useState<string[]>([]);
  const [mobileSkillPickerOpen, setMobileSkillPickerOpen] = useState(false);
  const [expandedThinking, setExpandedThinking] = useState<Set<string>>(new Set());
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [isFollowUpContextLoading, setIsFollowUpContextLoading] = useState(false);
  const [sendToast, setSendToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [contextCompressionEnabled, setContextCompressionEnabled] = useState(false);
  const [contextCompressionLoaded, setContextCompressionLoaded] = useState(false);
  const [contextCompressionSaving, setContextCompressionSaving] = useState(false);
  const [contextCompressionConfigVersion, setContextCompressionConfigVersion] = useState('');
  const [contextCompressionMaskToken, setContextCompressionMaskToken] = useState('******');
  // Backend message when present, otherwise a UI_TEXT fallback key rendered in the current language.
  const [contextCompressionError, setContextCompressionError] = useState<{ error: ParsedApiError; fallbackKey: UiTextKey } | null>(null);
  const [copiedMessages, setCopiedMessages] = useState<Set<string>>(new Set());
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);
  const [watchlistCodes, setWatchlistCodes] = useState<string[]>([]);
  const [isWatchlistActioning, setIsWatchlistActioning] = useState(false);
  const [watchlistMessage, setWatchlistMessage] = useState<string | null>(null);
  const [agentStatus, setAgentStatus] = useState<AgentStatusResponse | null>(null);
  const [agentStatusError, setAgentStatusError] = useState<ParsedApiError | null>(null);
  const [agentStatusChecking, setAgentStatusChecking] = useState(true);
  // The registry is used only to validate report hints, never to confirm Chat state.
  const { index: stockIndex, loading: stockIndexLoading } = useStockIndex();

  const watchlistMessageTimerRef = useRef<number | null>(null);
  const copyResetTimerRef = useRef<Partial<Record<string, number>>>({});
  const messagesViewportRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isMountedRef = useRef(true);
  const sendToastTimerRef = useRef<number | null>(null);
  const followUpHydrationTokenRef = useRef(0);
  const followUpContextRef = useRef<ChatFollowUpContext | null>(null);
  const shouldStickToBottomRef = useRef(true);
  const pendingScrollBehaviorRef = useRef<ScrollBehavior>('auto');
  const agentStatusRequestIdRef = useRef(0);

  // 複製按鈕沿用報告標籤（預設中文；zh-TW 介面顯示繁體）
  const text = getReportText(resolveReportTextLanguage(uiLanguage, 'zh'));

  // Cleanup timers on unmount
  useEffect(() => {
    const timers = copyResetTimerRef.current;
    return () => {
      if (sendToastTimerRef.current !== null) {
        window.clearTimeout(sendToastTimerRef.current);
      }
      Object.values(timers).forEach((timerId) => {
        if (timerId !== undefined) {
          window.clearTimeout(timerId);
        }
      });
    };
  }, []);

  // Set page title
  useEffect(() => {
    document.title = t('chat.pageTitle');
  }, [t]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadWatchlist = useCallback(async () => {
    try {
      const codes = await systemConfigApi.getWatchlist();
      if (isMountedRef.current) {
        setWatchlistCodes(codes);
      }
    } catch {
      // ignore error silently
    }
  }, []);

  useEffect(() => {
    void loadWatchlist();
  }, [loadWatchlist]);

  const stockInWatchlist = useCallback(
    (stockCode: string) => includesStockCode(watchlistCodes, stockCode),
    [watchlistCodes],
  );

  const handleToggleWatchlist = useCallback(
    async (stockCode: string) => {
      if (!stockCode || isWatchlistActioning) return;
      setIsWatchlistActioning(true);
      setWatchlistMessage(null);
      try {
        const existingStockCode = findMatchingStockCode(watchlistCodes, stockCode);
        if (existingStockCode) {
          const codes = await systemConfigApi.removeFromWatchlist(existingStockCode);
          if (isMountedRef.current) {
            setWatchlistCodes(codes);
            setWatchlistMessage(t('chat.watchlist.removed', { code: stockCode }));
          }
        } else {
          const codes = await systemConfigApi.addToWatchlist(stockCode);
          if (isMountedRef.current) {
            setWatchlistCodes(codes);
            setWatchlistMessage(t('chat.watchlist.added', { code: stockCode }));
          }
        }
      } catch {
        if (isMountedRef.current) {
          setWatchlistMessage(t('chat.watchlist.failed'));
        }
      } finally {
        if (isMountedRef.current) {
          setIsWatchlistActioning(false);
          if (watchlistMessageTimerRef.current !== null) {
            window.clearTimeout(watchlistMessageTimerRef.current);
          }
          watchlistMessageTimerRef.current = window.setTimeout(() => {
            if (isMountedRef.current) {
              setWatchlistMessage(null);
            }
          }, 3000);
        }
      }
    },
    [isWatchlistActioning, t, watchlistCodes],
  );

  const {
    messages,
    selectedSkillIds: sessionSelectedSkillIds,
    activeStockContext,
    stateContract,
    loading,
    progressSteps,
    sessionId,
    sessions,
    sessionsLoading,
    detailLoading,
    chatError,
    terminalStatus,
    setSelectedSkillIds,
    loadSessions,
    loadInitialSession,
    switchSession,
    refreshSession,
    startStream,
    clearCompletionBadge,
  } = useAgentChatStore();
  const selectedSkillIds = sessionSelectedSkillIds ?? defaultSkillIds;

  const activeStockCode = activeStockContext?.stock_code ?? null;

  const syncScrollState = useCallback(() => {
    const viewport = messagesViewportRef.current;
    if (!viewport) return;
    const nearBottom = isNearBottom({
      scrollTop: viewport.scrollTop,
      clientHeight: viewport.clientHeight,
      scrollHeight: viewport.scrollHeight,
    });
    shouldStickToBottomRef.current = nearBottom;
    setShowJumpToBottom((prev) => (nearBottom ? false : prev));
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  const requestScrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    shouldStickToBottomRef.current = true;
    pendingScrollBehaviorRef.current = behavior;
    setShowJumpToBottom(false);
  }, []);

  const handleMessagesScroll = useCallback(() => {
    syncScrollState();
  }, [syncScrollState]);

  useEffect(() => {
    syncScrollState();
  }, [syncScrollState, sessionId]);

  useEffect(() => {
    const behavior = pendingScrollBehaviorRef.current;
    const shouldAutoScroll = shouldStickToBottomRef.current;
    if (!shouldAutoScroll) {
      if (messages.length > 0 || progressSteps.length > 0 || loading) {
        setShowJumpToBottom(true);
      }
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      scrollToBottom(behavior);
      pendingScrollBehaviorRef.current = loading ? 'auto' : 'smooth';
    });

    return () => window.cancelAnimationFrame(frame);
  }, [messages, progressSteps, loading, sessionId, scrollToBottom]);

  useEffect(() => {
    if (!loading) {
      pendingScrollBehaviorRef.current = 'smooth';
    }
  }, [loading]);

  useEffect(() => {
    clearCompletionBadge();
  }, [clearCompletionBadge]);

  useEffect(() => {
    loadInitialSession(uiLanguage);
  }, [loadInitialSession, uiLanguage]);

  useEffect(() => {
    agentApi.getSkills()
      .then((res) => {
        setSkills(res.skills);
        const defaultId =
          res.default_skill_id ||
          res.skills[0]?.id ||
          '';
        setDefaultSkillIds(defaultId ? [defaultId] : []);
      })
      .catch((error) => {
        console.error('Failed to load chat skills:', error);
      });
  }, []);

  const loadAgentStatus = useCallback(async () => {
    const requestId = agentStatusRequestIdRef.current + 1;
    agentStatusRequestIdRef.current = requestId;
    setAgentStatusChecking(true);
    try {
      const status = await agentApi.getStatus();
      if (!isMountedRef.current || agentStatusRequestIdRef.current !== requestId) return;
      setAgentStatus(status);
      setAgentStatusError(null);
    } catch (error: unknown) {
      if (!isMountedRef.current || agentStatusRequestIdRef.current !== requestId) return;
      setAgentStatus(null);
      setAgentStatusError(getParsedApiError(error));
    } finally {
      if (isMountedRef.current && agentStatusRequestIdRef.current === requestId) {
        setAgentStatusChecking(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadAgentStatus();
  }, [loadAgentStatus]);

  useEffect(() => {
    let active = true;

    void systemConfigApi.getConfig(false)
      .then((config) => {
        if (!active) {
          return;
        }
        const enabledItem = config.items.find((item) => item.key === CONTEXT_COMPRESSION_CONFIG_KEY);
        setContextCompressionEnabled(String(enabledItem?.value ?? '').trim().toLowerCase() === 'true');
        setContextCompressionConfigVersion(config.configVersion);
        setContextCompressionMaskToken(config.maskToken || '******');
        setContextCompressionLoaded(true);
        setContextCompressionError(null);
      })
      .catch((error) => {
        if (!active) {
          return;
        }
        setContextCompressionLoaded(false);
        setContextCompressionError({ error: getParsedApiError(error), fallbackKey: 'chat.compression.loadFailed' });
        console.error('Failed to load context compression setting:', error);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateContextCompressionEnabled = useCallback(
    async (nextEnabled: boolean) => {
      if (!contextCompressionLoaded || contextCompressionSaving) {
        return;
      }

      const previousEnabled = contextCompressionEnabled;
      setContextCompressionEnabled(nextEnabled);
      setContextCompressionSaving(true);
      setContextCompressionError(null);

      try {
        const result = await systemConfigApi.update({
          configVersion: contextCompressionConfigVersion,
          maskToken: contextCompressionMaskToken,
          reloadNow: true,
          items: [
            {
              key: CONTEXT_COMPRESSION_CONFIG_KEY,
              value: nextEnabled ? 'true' : 'false',
            },
          ],
        });
        setContextCompressionConfigVersion(result.configVersion || contextCompressionConfigVersion);
      } catch (error) {
        setContextCompressionEnabled(previousEnabled);
        setContextCompressionError({ error: getParsedApiError(error), fallbackKey: 'chat.compression.saveFailed' });
      } finally {
        setContextCompressionSaving(false);
      }
    },
    [
      contextCompressionConfigVersion,
      contextCompressionEnabled,
      contextCompressionLoaded,
      contextCompressionMaskToken,
      contextCompressionSaving,
    ],
  );

  const availableSkillIds = new Set(skills.map((skill) => skill.id));
  const quickQuestions = getQuickQuestions(uiLanguage).filter((question) => availableSkillIds.size === 0 || availableSkillIds.has(question.skill));
  const agentConfirmedUnavailable = Boolean(agentStatus && !agentStatus.available);
  const agentAvailable = Boolean(agentStatus?.available) && !agentStatusChecking;
  const agentUnavailableMessage = agentStatus?.errorCode === 'backend_removed'
    ? t('settings.agentBackendRemoved')
    : agentStatus?.errorCode === 'agent_mode_disabled'
      ? t('chat.agentModeDisabled')
      : t('chat.defaultUnavailableMessage');
  const agentUnavailableError = agentConfirmedUnavailable
    ? createParsedApiError({
        title: t('chat.agentBackendUnavailableTitle'),
        message: agentUnavailableMessage,
        rawMessage: `${agentStatus?.errorCode || 'capability_unsupported'}: ${agentStatus?.message || ''}`,
        category: 'upstream_network',
      })
    : null;

  const getSkillNames = useCallback(
    (skillIds: string[]) => skillIds.map((id) => {
      const skill = skills.find((s) => s.id === id);
      return skill ? agentSkillLabel(uiLanguage, id, skill.name).name : id;
    }),
    [skills, uiLanguage],
  );

  const normalizeSelectedSkillIds = useCallback((skillIds: string[]) => {
    const normalized: string[] = [];
    for (const skillId of skillIds) {
      const cleaned = skillId.trim();
      if (cleaned && !normalized.includes(cleaned)) {
        normalized.push(cleaned);
      }
    }
    return normalized.slice(0, MAX_SELECTED_SKILLS);
  }, []);

  const handleStartNewChat = useCallback(() => {
    followUpContextRef.current = null;
    requestScrollToBottom('auto');
    useAgentChatStore.getState().startNewChat();
    setSidebarOpen(false);
  }, [requestScrollToBottom]);

  const handleSwitchSession = useCallback((targetSessionId: string) => {
    if (targetSessionId === sessionId) {
      setSidebarOpen(false);
      return;
    }
    followUpContextRef.current = null;
    requestScrollToBottom('auto');
    switchSession(targetSessionId, uiLanguage);
    setSidebarOpen(false);
  }, [requestScrollToBottom, sessionId, switchSession, uiLanguage]);

  const confirmDelete = useCallback(() => {
    if (!deleteConfirmId) return;
    agentApi.deleteChatSession(deleteConfirmId)
      .then(() => {
        loadSessions();
        if (deleteConfirmId === sessionId) {
          handleStartNewChat();
        }
      })
      .catch((error) => {
        console.error('Failed to delete chat session:', error);
      });
    setDeleteConfirmId(null);
  }, [deleteConfirmId, sessionId, loadSessions, handleStartNewChat]);

  // Handle follow-up from report page: ?stock=600519&name=贵州茅台&recordId=xxx
  useEffect(() => {
    const rawStockCode = searchParams.get('stock');
    if (!rawStockCode) {
      // Nothing to follow up — only clear when there actually ARE stale query
      // params. Skipping the empty case avoids redundant `replace: true`
      // navigations on every effect re-run (the gate below legitimately re-runs
      // as status/registry state settles), which would otherwise clobber
      // subsequent RouterProvider navigation state asserted by other tests.
      if (searchParams.size === 0) {
        return;
      }
      setSearchParams({}, { replace: true });
      return;
    }

    if (stockIndexLoading) {
      return;
    }
    if (agentStatusChecking) {
      return;
    }

    // Registry canonical first for explicit index follow-ups (sh000016 /
    // 000016.SH / 930955.CSI / csi930955) so the report-follow-up canonical is
    // preserved end-to-end; the sanitize contract is untouched and remains the
    // stock fail-open when the registry is unavailable or the code unregistered.
    const registryCanonical = resolveRegisteredIndexCanonical(stockIndex, rawStockCode);
    const stock = registryCanonical ?? sanitizeFollowUpStockCode(rawStockCode);
    const name = sanitizeFollowUpStockName(searchParams.get('name'));
    const recordId = parseFollowUpRecordId(searchParams.get('recordId'));

    if (!stock) {
      setSearchParams({}, { replace: true });
      return;
    }

    const hydrationToken = ++followUpHydrationTokenRef.current;
    setInput(buildFollowUpPrompt(stock, name, uiLanguage));
    followUpContextRef.current = {
      stock_code: stock,
      stock_name: name,
    };
    if (recordId !== undefined) {
      setIsFollowUpContextLoading(true);
    }
    void resolveChatFollowUpContext({
      stockCode: stock,
      stockName: name,
      recordId,
      index: stockIndex,
    }).then((context) => {
      if (!isMountedRef.current || followUpHydrationTokenRef.current !== hydrationToken) {
        return;
      }
      followUpContextRef.current = context;
    }).finally(() => {
      if (isMountedRef.current && followUpHydrationTokenRef.current === hydrationToken) {
        setIsFollowUpContextLoading(false);
      }
    });
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams, stockIndex, stockIndexLoading, agentStatusChecking, uiLanguage]);

  // The last message sent, so a failed send can be retried with the same text, skills and context.
  const [lastSend, setLastSend] = useState<{ message: string; skillIds?: string[]; stockContext?: ChatFollowUpContext } | null>(null);

  const handleSend = useCallback(
    async (
      overrideMessage?: string,
      overrideSkillIds?: string[],
      overrideStockContext?: ActiveStockContext,
    ) => {
      const msgText = (overrideMessage ?? input).trim();
      if (!msgText || loading || !agentAvailable || !agentStatus) return;
      if (overrideMessage !== undefined) {
        setInput(msgText);
      }
      const requestedSkillIds = overrideSkillIds ?? sessionSelectedSkillIds;
      const usedSkillIds = normalizeSelectedSkillIds(
        requestedSkillIds ?? selectedSkillIds,
      );
      const usedSkillNames = usedSkillIds.length > 0 ? getSkillNames(usedSkillIds) : [t('chat.generalSkill')];
      // Only report/shortcut hints accompany this request. Ordinary follow-ups
      // rely on the server's accepted state, not a replay or a client-selected fact.
      const contextForSend = overrideStockContext ?? followUpContextRef.current ?? undefined;
      setLastSend({
        message: msgText,
        skillIds: requestedSkillIds ?? undefined,
        stockContext: contextForSend ?? undefined,
      });

      const payload = {
        message: msgText,
        session_id: sessionId,
        ...(requestedSkillIds !== null
          ? { skills: normalizeSelectedSkillIds(requestedSkillIds) }
          : {}),
        context: contextForSend ?? undefined,
      };
      await startStream(payload, {
        skillNames: usedSkillNames,
        skillName: usedSkillNames.join(t('chat.skillSeparator')),
        language: uiLanguage,
        onAccepted: () => {
          followUpHydrationTokenRef.current += 1;
          followUpContextRef.current = null;
          setIsFollowUpContextLoading(false);
          setInput('');
          setMobileSkillPickerOpen(false);
          requestScrollToBottom('smooth');
        },
      });
    },
    [agentAvailable, agentStatus, getSkillNames, input, loading, normalizeSelectedSkillIds, requestScrollToBottom, selectedSkillIds, sessionId, sessionSelectedSkillIds, startStream, t, uiLanguage],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleQuickQuestion = (q: QuickQuestion) => {
    setSelectedSkillIds([q.skill]);
    handleSend(q.label, [q.skill], q.stockContext);
  };

  const showSendFeedback = useCallback((nextToast: { type: 'success' | 'error'; message: string }, durationMs: number) => {
    if (sendToastTimerRef.current !== null) {
      window.clearTimeout(sendToastTimerRef.current);
    }
    setSendToast(nextToast);
    sendToastTimerRef.current = window.setTimeout(() => {
      setSendToast(null);
      sendToastTimerRef.current = null;
    }, durationMs);
  }, []);

  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const handleExportSession = useCallback(() => downloadSession(messagesRef.current, uiLanguage), [uiLanguage]);
  const handleSendToNotification = useCallback(async () => {
    if (sending) return;
    setSending(true);
    setSendToast(null);
    try {
      const content = formatSessionAsMarkdown(messagesRef.current, uiLanguage);
      await agentApi.sendChat(content, uiLanguage);
      showSendFeedback({ type: 'success', message: t('chat.notify.sent') }, 3000);
    } catch (err) {
      const { message } = localizeParsedApiError(getParsedApiError(err), uiLanguage);
      showSendFeedback({
        type: 'error',
        message: message || t('chat.notify.failed'),
      }, 5000);
    } finally {
      setSending(false);
    }
  }, [sending, showSendFeedback, t, uiLanguage]);

  // The page actions (history on phones, export, notify, new chat) live in the shell top bar slot.
  const { setSlot } = useShellSlot();
  const isPhone = useMediaQuery('(max-width: 767px)');
  // The long example placeholder only fits the composer from 1024px; narrower widths use the short one.
  const isCompactComposer = useMediaQuery('(max-width: 1023px)');
  const historyButtonRef = useRef<HTMLButtonElement | null>(null);
  const hasMessages = messages.length > 0;
  useEffect(() => {
    setSlot(
      <div className="flex min-w-0 flex-1 items-center gap-2 md:flex-initial" data-testid="chat-slot-actions">
        <button
          ref={historyButtonRef}
          type="button"
          onClick={() => setSidebarOpen(true)}
          aria-label={t('chat.historyButton')}
          className={cn(SLOT_BUTTON, 'px-0 md:hidden')}
        >
          <History className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
        {hasMessages ? (
          <>
            <button type="button" onClick={handleExportSession} className={SLOT_BUTTON}>
              <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {t('chat.exportSession')}
            </button>
            <Tooltip content={t('chat.notify.button')}>
              <span className="inline-flex">
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSendToNotification()}
                  aria-label={t('chat.notify.button')}
                  className={cn(SLOT_BUTTON, 'px-0')}
                >
                  <Send className={cn('h-4 w-4', sending && 'animate-pulse')} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </span>
            </Tooltip>
          </>
        ) : null}
        <button type="button" onClick={handleStartNewChat} className={cn(SLOT_BUTTON, 'ml-auto md:ml-0')}>
          <SquarePen className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {t('chat.newChat')}
        </button>
      </div>,
    );
  }, [handleExportSession, handleSendToNotification, handleStartNewChat, hasMessages, sending, setSlot, t]);
  useEffect(() => () => setSlot(null), [setSlot]);

  const toggleThinking = (msgId: string) => {
    setExpandedThinking((prev) => {
      const next = new Set(prev);
      if (next.has(msgId)) next.delete(msgId);
      else next.add(msgId);
      return next;
    });
  };

  const copyMessageToClipboard = async (msgId: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessages((prev) => new Set(prev).add(msgId));
      const existingTimer = copyResetTimerRef.current[msgId];
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer);
      }
      copyResetTimerRef.current[msgId] = window.setTimeout(() => {
        setCopiedMessages((prev) => {
          const next = new Set(prev);
          next.delete(msgId);
          return next;
        });
        delete copyResetTimerRef.current[msgId];
      }, 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  const downloadMessageAsMarkdown = useCallback((msg: Message) => {
    const skillLabel = getMessageSkillLabel(msg, t('chat.skillSeparator'));
    const heading = msg.role === 'user'
      ? t('chat.messageExport.userHeading')
      : `${t('chat.messageExport.assistantHeading')}${skillLabel ? ` · ${skillLabel}` : ''}`;
    const content = [heading, '', msg.content].join('\n');
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${msg.role === 'user' ? 'user' : 'assistant'}-message-${msg.id}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, [t]);

  const getCurrentStage = (steps: ProgressStep[]): string => {
    if (steps.length === 0) return t('chat.stage.connecting');
    const last = steps[steps.length - 1];
    if (last.type === 'thinking') return last.message || t('chat.stage.thinking');
    if (last.type === 'tool_start')
      return `${last.display_name || last.tool}...`;
    if (last.type === 'tool_done')
      return t('chat.stage.toolDone', { tool: last.display_name || last.tool || '' });
    if (last.type === 'stage_start')
      return last.message || `Starting ${last.stage || 'stage'}...`;
    if (last.type === 'stage_done')
      return getStageDoneLabel(last);
    if (last.type === 'pipeline_timeout')
      return last.message || `${last.stage || 'pipeline'} timed out`;
    if (last.type === 'pipeline_budget_skipped')
      return getPipelineBudgetSkippedLabel(last);
    if (last.type === 'generating')
      return last.message || t('chat.stage.generating');
    return t('common.processing');
  };

  const renderThinkingBlock = (msg: Message) => {
    if (!msg.thinkingSteps || msg.thinkingSteps.length === 0) return null;
    const isExpanded = expandedThinking.has(msg.id);
    const toolSteps = msg.thinkingSteps.filter((s) => s.type === 'tool_done');
    const totalDuration = toolSteps.reduce(
      (sum, s) => sum + (s.duration || 0),
      0,
    );

    return (
      <button
        onClick={() => toggleThinking(msg.id)}
        className="flex items-center gap-2 text-xs text-muted-text hover:text-secondary-text transition-colors mb-2 w-full text-left"
      >
        <svg
          className={`w-3 h-3 transition-transform flex-shrink-0 ${isExpanded ? 'rotate-90' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
        <span className="flex items-center gap-1.5">
          <span>{t('chat.thinking.title')}</span>
          <span aria-hidden="true">·</span>
          <span>
            <TemplateFigures
              template={t('chat.thinking.summary')}
              params={{ count: toolSteps.length, duration: `${totalDuration.toFixed(1)}s` }}
            />
          </span>
        </span>
      </button>
    );
  };

  const renderThinkingDetails = (steps: ProgressStep[]) => (
    <ul className="mb-3 space-y-0.5 border-l border-border pl-3 animate-fade-in" data-testid="chat-thinking-details">
      {steps.map((step, idx) => {
        // Neutral rows: only the 6px dot carries state (running, done, failed, skipped).
        let state: 'running' | 'success' | 'danger' | 'muted' = 'muted';
        let text = '';
        let duration: string | null = null;
        if (step.type === 'thinking') {
          text = step.message || t('chat.thinking.step', { step: step.step ?? '' });
          state = 'running';
        } else if (step.type === 'tool_start') {
          text = `${step.display_name || step.tool}...`;
          state = 'running';
        } else if (step.type === 'tool_done') {
          text = `${step.display_name || step.tool}`;
          duration = step.duration !== undefined && step.duration !== null ? `${step.duration}s` : null;
          state = step.success ? 'success' : 'danger';
        } else if (step.type === 'stage_start') {
          text = step.message || `Starting ${step.stage || 'stage'}...`;
          state = 'running';
        } else if (step.type === 'stage_done') {
          text = getStageDoneLabel(step);
          state = isStageDoneSuccessful(step.status) ? 'success' : 'danger';
        } else if (step.type === 'pipeline_timeout') {
          text = step.message || `${step.stage || 'pipeline'} timed out`;
          state = 'danger';
        } else if (step.type === 'pipeline_budget_skipped') {
          text = getPipelineBudgetSkippedLabel(step);
          state = 'muted';
        } else if (step.type === 'generating') {
          text = step.message || t('chat.thinking.generating');
          state = 'running';
        } else {
          text = step.message || step.type;
        }
        return (
          <li
            key={idx}
            className={cn('chat-progress-item', `chat-progress-item-${state}`)}
            data-state={state}
          >
            <span className={cn('chat-progress-dot', `chat-progress-dot-${state}`)} aria-hidden="true" />
            <span className="min-w-0 flex-1 leading-relaxed">{text}</span>
            {duration ? <span className="shrink-0 font-mono text-muted-text" data-figure="">{duration}</span> : null}
          </li>
        );
      })}
    </ul>
  );

  const sessionDateFormat = new Intl.DateTimeFormat(SESSION_DATE_LOCALES[uiLanguage] ?? 'zh-TW', { month: '2-digit', day: '2-digit' });
  const sessionList = (
    <ScrollArea testId="chat-session-list-scroll" className="min-h-0 flex-1">
      {sessionsLoading && sessions.length === 0 ? (
        <div className="px-4 pb-4">
          <EmptyState title={t('chat.loadingSession')} className="border-0 bg-transparent px-0 py-0" />
        </div>
      ) : sessions.length === 0 ? (
        <div className="px-4 pb-4">
          <EmptyState
            title={t('chat.history.emptyTitle')}
            description={t('chat.history.emptyDescription')}
            className="border-0 bg-transparent px-0 py-0"
          />
        </div>
      ) : (
        <ul>
          {sessions.map((s) => (
            <li key={s.session_id} className="session-item-row">
              <button
                type="button"
                onClick={() => handleSwitchSession(s.session_id)}
                className={`session-item ${s.session_id === sessionId ? 'active' : ''}`}
                aria-label={t('chat.history.switchTo', { title: s.title })}
                aria-current={s.session_id === sessionId ? 'page' : undefined}
              >
                <span className="title">{s.title}</span>
                <span className="meta">
                  <TemplateFigures
                    template={t('chat.sessionMeta')}
                    params={{
                      count: s.message_count,
                      date: s.last_active ? sessionDateFormat.format(new Date(s.last_active)) : '—',
                    }}
                  />
                </span>
              </button>
              <button
                type="button"
                className="delete-btn"
                onClick={() => {
                  setDeleteConfirmId(s.session_id);
                }}
                aria-label={t('chat.history.delete', { title: s.title })}
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </ScrollArea>
  );

  const composerHintId = 'chat-composer-hint';

  return (
    <div
      data-testid="chat-workspace"
      className="flex h-[calc(100dvh-10.5rem-env(safe-area-inset-bottom))] w-full min-w-0 gap-3 overflow-hidden md:h-[calc(100dvh-5.25rem)]"
    >
      <h1 className="sr-only">{t('layout.route.chat.title')}</h1>

      {/* Session list: a 264px desk panel at 768px and up, the shared left drawer below. */}
      {isPhone ? (
        <Drawer
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          title={t('chat.historyButton')}
          side="left"
          width="max-w-[min(22rem,92vw)]"
          zIndex={60}
        >
          <div className="-mx-6 -my-6 flex h-full min-h-[60vh] flex-col">{sessionList}</div>
        </Drawer>
      ) : (
        <DeskPanel
          title={t('chat.historyButton')}
          className="flex h-full w-[264px] shrink-0 flex-col overflow-hidden"
          data-testid="chat-session-panel"
        >
          {sessionList}
        </DeskPanel>
      )}

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteConfirmId)}
        title={t('chat.history.deleteTitle')}
        message={t('chat.history.deleteMessage')}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        isDanger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirmId(null)}
      />

      {/* Main chat area */}
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        {sendToast ? (
          <InlineAlert
            variant={sendToast.type === 'success' ? 'success' : 'danger'}
            title={sendToast.type === 'success' ? t('chat.notify.successTitle') : t('chat.notify.failed')}
            message={sendToast.message}
            className="mb-3 max-w-md rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
          />
        ) : null}

        <section
          aria-label={t('layout.route.chat.title')}
          data-surface="card"
          className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[var(--radius)] border border-border bg-card"
        >
          {/* Messages */}
          <ScrollArea
            className="relative z-10 flex-1"
            viewportRef={messagesViewportRef}
            onScroll={handleMessagesScroll}
            viewportClassName="space-y-5 p-4 md:p-5"
            testId="chat-message-scroll"
          >
            {messages.length === 0 && !loading && detailLoading ? (
              <EmptyState title={t('chat.loadingSession')} className="max-w-2xl" data-testid="chat-session-loading" />
            ) : messages.length === 0 && !loading ? (
              <EmptyState
                title={t('chat.emptyTitle')}
                description={t('chat.emptyDescriptionDefault')}
                className="max-w-2xl"
              >
                {quickQuestions.length > 0 ? (
                  <ul className="mt-3 border-t border-border">
                    {quickQuestions.map((q, i) => (
                      <li key={i} className="border-b border-border last:border-b-0">
                        <button
                          type="button"
                          onClick={() => handleQuickQuestion(q)}
                          disabled={!agentAvailable}
                          className="quick-question-btn"
                        >
                          {q.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </EmptyState>
            ) : (
              messages.map((msg) => {
                const skillLabel = getMessageSkillLabel(msg, t('chat.skillSeparator'));
                return (
                <div
                  key={msg.id}
                  className={cn('flex flex-col gap-1', msg.role === 'user' ? 'items-end' : 'items-start')}
                >
                  <div className="flex flex-wrap items-center gap-x-1 gap-y-1 text-xs text-muted-text" data-testid="chat-role-line">
                    <span>{msg.role === 'user' ? t('chat.roleUser') : t('chat.roleAssistant')}</span>
                    {msg.role === 'assistant' && skillLabel ? (
                      <span>・{t('chat.strategy.label', { name: skillLabel })}</span>
                    ) : null}
                    {msg.role === 'assistant' && msg.backend ? (
                      <Badge variant={msg.backend === 'codex_app_server' ? 'warning' : 'history'} size="sm" className="ml-1">
                        {t(msg.backend === 'codex_app_server' ? 'chat.historicalCodexBackendBadge' : 'chat.defaultBackendBadge')}
                      </Badge>
                    ) : null}
                  </div>
                  <div
                    className={cn(
                      'group/message min-w-0 w-fit max-w-[min(100%,48rem)] overflow-hidden px-4 py-3 transition-colors',
                      msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'
                    )}
                  >
                    {msg.role === 'assistant' && renderThinkingBlock(msg)}
                    {msg.role === 'assistant' &&
                      expandedThinking.has(msg.id) &&
                      msg.thinkingSteps &&
                      renderThinkingDetails(msg.thinkingSteps)}
                    {msg.role === 'assistant' ? (
                      <div className="relative">
                        <div className="chat-message-actions">
                          <button
                            type="button"
                            onClick={() => copyMessageToClipboard(msg.id, msg.content)}
                            className="chat-copy-btn"
                            aria-label={copiedMessages.has(msg.id) ? text.copied : text.copy}
                          >
                            {copiedMessages.has(msg.id) ? text.copied : text.copy}
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadMessageAsMarkdown(msg)}
                            className="chat-copy-btn"
                            aria-label={t('chat.messageExport.aria')}
                          >
                            {t('chat.messageExport.button')}
                          </button>
                        </div>
                        <div className="chat-prose pr-20 sm:pr-24">
                          <Markdown remarkPlugins={REPORT_REMARK_PLUGINS} components={CHAT_MARKDOWN_COMPONENTS}>
                            {msg.content}
                          </Markdown>
                        </div>
                      </div>
                    ) : (
                      msg.content
                        .split('\n')
                        .map((line, i) => (
                          <p
                            key={i}
                            className="mb-1 last:mb-0 leading-relaxed"
                          >
                            {line || '\u00A0'}
                          </p>
                        ))
                    )}
                  </div>
                </div>
                );
              })
            )}

            {loading && (
              <div className="flex flex-col items-start gap-1">
                <div className="text-xs text-muted-text">{t('chat.roleAssistant')}</div>
                <div className="chat-bubble-ai min-w-[200px] max-w-[min(100%,48rem)] overflow-hidden px-4 py-3">
                  <div className="flex items-center gap-2.5 text-sm text-secondary-text" role="status">
                    <span className="chat-pending-dots" data-testid="chat-pending-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    <span className="text-secondary-text">
                      {getCurrentStage(progressSteps)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </ScrollArea>

          {showJumpToBottom && (
            <div className="pointer-events-none absolute bottom-[5.75rem] right-4 z-20 md:bottom-24 md:right-6">
              <button
                type="button"
                className="pointer-events-auto chat-jump-btn"
                onClick={() => {
                  requestScrollToBottom('smooth');
                  scrollToBottom('smooth');
                }}
                aria-label={t('chat.jumpToLatestAria')}
              >
                <svg
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 14l-7 7m0 0l-7-7m7 7V3"
                  />
                </svg>
                {t('chat.jumpToLatest')}
              </button>
            </div>
          )}

          {/* Input area */}
          <div className="relative z-20 border-t border-border bg-card p-3 md:p-4">
            <div className="space-y-3">
              {chatError ? (
                <ApiErrorAlert
                  error={chatError.code === 'backend_removed'
                    ? { ...chatError, title: t('settings.agentBackendRemovedLabel'), message: t('settings.agentBackendRemoved') }
                    : chatError}
                  // Settings and session conflicts carry their own action below; other failures resend the same message.
                  {...(chatError.code !== 'backend_removed' && chatError.code !== 'session_state_conflict' && lastSend
                    ? {
                        actionLabel: t('common.retry'),
                        onAction: () => void handleSend(lastSend.message, lastSend.skillIds, lastSend.stockContext),
                      }
                    : {})}
                />
              ) : null}
              {chatError?.code === 'backend_removed' && (
                <Button variant="secondary" size="sm" onClick={() => navigate('/settings?category=agent')}>
                  {t('chat.openAgentSettings')}
                </Button>
              )}
              {chatError?.code === 'session_state_conflict' && (
                <Button variant="secondary" size="xsm" onClick={() => void refreshSession(uiLanguage)}>
                  {t('chat.refreshSession')}
                </Button>
              )}
              {terminalStatus === 'timeout' ? (
                <div role="status" className="rounded-[var(--radius)] border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
                  {t('chat.analysisTimedOut')}
                </div>
              ) : null}
              {agentUnavailableError ? (
                <div className="space-y-2">
                  <ApiErrorAlert
                    error={agentUnavailableError}
                    actionLabel={t('chat.openAgentSettings')}
                    onAction={() => navigate('/settings?category=agent')}
                  />
                  <Button variant="secondary" size="sm" onClick={() => void loadAgentStatus()}>
                    {t('chat.recheckAgentStatus')}
                  </Button>
                </div>
              ) : null}
              {agentStatusError ? (
                <InlineAlert
                  variant="warning"
                  title={t('chat.statusUnavailableTitle')}
                  message={t('chat.statusUnavailableMessage')}
                  action={(
                    <Button variant="secondary" size="sm" onClick={() => void loadAgentStatus()}>
                      {t('chat.recheckAgentStatus')}
                    </Button>
                  )}
                  className="rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
                />
              ) : null}
              {agentStatusChecking ? (
                <InlineAlert
                  variant="info"
                  title={t('chat.statusCheckingTitle')}
                  message={t('chat.statusCheckingMessage')}
                  className="rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
                />
              ) : null}
              {isFollowUpContextLoading ? (
                <InlineAlert
                  variant="info"
                  title={t('chat.followUp.loadingTitle')}
                  message={t('chat.followUp.loadingMessage')}
                  className="rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
                />
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label
                  className={cn(
                    'inline-flex min-h-11 items-center gap-2 text-sm md:min-h-0',
                    contextCompressionLoaded && !contextCompressionSaving
                      ? 'cursor-pointer text-foreground'
                      : 'cursor-not-allowed text-muted-text',
                  )}
                >
                  <span className="relative inline-flex h-3.5 w-3.5 shrink-0">
                    <input
                      type="checkbox"
                      checked={contextCompressionEnabled}
                      disabled={!contextCompressionLoaded || contextCompressionSaving}
                      onChange={(event) => void updateContextCompressionEnabled(event.target.checked)}
                      className="chat-strategy-checkbox"
                    />
                    {contextCompressionEnabled ? (
                      <Check
                        aria-hidden="true"
                        strokeWidth={2}
                        className="pointer-events-none absolute inset-0 m-auto h-2.5 w-2.5 text-background"
                      />
                    ) : null}
                  </span>
                  <span className="font-medium">{t('chat.compression.label')}</span>
                  <span className="text-xs text-muted-text">{t('chat.compression.hint')}</span>
                </label>
                <span className="text-xs text-muted-text">
                  {contextCompressionSaving
                    ? t('chat.compression.saving')
                    : contextCompressionEnabled
                      ? t('common.enabled')
                      : t('common.disabled')}
                </span>
              </div>
              {contextCompressionError ? (
                <InlineAlert
                  variant="danger"
                  title={t('chat.compression.notSavedTitle')}
                  message={localizeParsedApiError(contextCompressionError.error, uiLanguage).message || t(contextCompressionError.fallbackKey)}
                  className="rounded-[var(--radius)] px-3 py-2 text-xs shadow-none"
                />
              ) : null}
              {skills.length > 0 && (
                <ChatStrategyPicker
                  skills={skills}
                  selectedIds={selectedSkillIds}
                  max={MAX_SELECTED_SKILLS}
                  onChange={setSelectedSkillIds}
                  expanded={mobileSkillPickerOpen}
                  onExpandedChange={setMobileSkillPickerOpen}
                />
              )}

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-text">
            {agentStatus ? (
              <Badge
                variant={agentStatus.errorCode === 'backend_removed' ? 'warning' : 'history'}
                size="sm"
              >
                {t(agentStatus.errorCode === 'backend_removed' ? 'settings.agentBackendRemovedLabel' : 'chat.defaultBackendBadge')}
              </Badge>
            ) : null}
            <div aria-label={t('chat.currentObjectLabel')}>
              {activeStockContext
                ? t('chat.currentObject', { object: `${activeStockContext.stock_name ? `${activeStockContext.stock_name} · ` : ''}${activeStockContext.stock_code}` })
                : t(stateContract === 'legacy' ? 'chat.objectUnconfirmedLegacy' : 'chat.objectUnconfirmed')}
            </div>
            </div>
            {activeStockCode && activeStockContext?.asset_type === 'stock' && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-text font-mono">{activeStockCode}</span>
                <Button
                  variant="secondary"
                  size="xsm"
                  isLoading={isWatchlistActioning}
                  onClick={() => void handleToggleWatchlist(activeStockCode)}
                  className="text-[11px]"
                >
                  {stockInWatchlist(activeStockCode) ? t('chat.watchlist.remove') : t('chat.watchlist.add')}
                </Button>
                {watchlistMessage && (
                  <span className="text-[11px] text-secondary-text animate-in fade-in">{watchlistMessage}</span>
                )}
              </div>
            )}

              <div className="flex items-end gap-2 md:gap-3">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={isCompactComposer ? t('chat.inputPlaceholderShort') : t('chat.inputPlaceholder')}
                  aria-label={t('chat.inputPlaceholderShort')}
                  aria-describedby={isPhone ? undefined : composerHintId}
                  disabled={loading || !agentAvailable}
                  rows={1}
                  className="input-surface input-focus min-h-[44px] max-h-[200px] min-w-0 flex-1 resize-none rounded-[var(--radius)] border bg-transparent px-3 py-2.5 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-60 md:px-4 md:text-sm"
                  style={{ height: 'auto' }}
                  onInput={(e) => {
                    const t = e.target as HTMLTextAreaElement;
                    t.style.height = 'auto';
                    t.style.height = `${Math.min(t.scrollHeight, 200)}px`;
                  }}
                />
                <Button
                  variant="primary"
                  onClick={() => handleSend()}
                  disabled={!input.trim() || loading || !agentAvailable}
                  isLoading={loading}
                  className="h-11 shrink-0 rounded-[var(--radius)] md:h-[44px]"
                >
                  {t('chat.send')}
                </Button>
              </div>
              {isPhone ? null : (
                <p id={composerHintId} className="text-xs text-muted-text">{t('chat.inputHint')}</p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default ChatPage;
