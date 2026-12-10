/**
 * AssistantPage — voice-first AI assistant
 *
 * Voice flow:
 *   Idle → click mic → Recording (live waveform + interim transcript) →
 *   user stops OR silence timeout → Processing → AI responds → TTS speaks reply
 *
 * Text flow: type + Enter / click Send (always available as fallback).
 *
 * Permissions:
 *   - First mic click triggers the browser permission prompt.
 *   - Denied → banner with instructions; text input stays usable.
 *   - Unsupported browser → mic button hidden, no crash.
 *
 * TTS:
 *   - Every assistant reply is spoken automatically (can be cancelled mid-sentence).
 *   - Volume/mute toggle in the toolbar.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot, Cpu, History, Mic, MicOff, Send, Square, Trash2,
  User as UserIcon, Volume2, VolumeX, Wrench, AlertCircle,
} from "lucide-react";
import { aiApi, approvalsApi } from "../services/api";
import type { Approval, ChatResponse, Conversation } from "../types";
import { useToast } from "../context/ToastContext";
import { ApprovalCard } from "../components/ApprovalCard";
import { useVoice } from "../hooks/useVoice";

/* ── types ───────────────────────────────────────────────────────────── */
interface DisplayMessage {
  role: "user" | "assistant" | "tool";
  content: string;
  toolName?: string;
  toolResult?: unknown;
  mode?: string;
  intent?: string;
}

/* ── constants ───────────────────────────────────────────────────────── */
const SUGGESTIONS = [
  "Plan my day",
  "I have three assignments due this week — organise them",
  "Schedule 2 hrs Python practice tomorrow at 4 PM",
  "Show my pending tasks",
  "What should I complete first?",
  "Draft an internship application email",
  "Remind me to call my mentor tomorrow at 6 PM",
];

/* ── sub-components ──────────────────────────────────────────────────── */
function TypingIndicator() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 items-center justify-center rounded-full text-lg"
           style={{ background: "linear-gradient(135deg, #c2410c, #f97316)" }}>
        🤖
      </div>
      <div className="rounded-2xl rounded-tl-sm border border-border/40 bg-card px-4 py-3 shadow-sm">
        <div className="flex items-center gap-1 text-muted-foreground">
          <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
        </div>
      </div>
    </div>
  );
}

/** Animated microphone waveform shown while recording */
function WaveformBars() {
  return (
    <div className="flex items-center gap-[3px]">
      {[1, 1.6, 0.8, 1.4, 1, 1.8, 0.9, 1.5, 1.1].map((h, i) => (
        <div
          key={i}
          className="rounded-full bg-orange-400"
          style={{
            width: "3px",
            height: `${h * 10}px`,
            animation: `waveBar 0.6s ease-in-out ${i * 0.07}s infinite alternate`,
          }}
        />
      ))}
      <style>{`
        @keyframes waveBar {
          from { transform: scaleY(0.4); opacity: 0.6; }
          to   { transform: scaleY(1);   opacity: 1;   }
        }
      `}</style>
    </div>
  );
}

/* ── main component ──────────────────────────────────────────────────── */
export default function AssistantPage() {
  const { toast } = useToast();

  /* chat state */
  const [messages,        setMessages]        = useState<DisplayMessage[]>([]);
  const [input,           setInput]           = useState("");
  const [busy,            setBusy]            = useState(false);
  const [conversationId,  setConversationId]  = useState<number | null>(null);
  const [conversations,   setConversations]   = useState<Conversation[]>([]);
  const [showHistory,     setShowHistory]     = useState(false);
  const [pendingApprovals,setPendingApprovals] = useState<Approval[]>([]);

  /* voice state */
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  /* ── voice hook ── */
  const voice = useVoice({
    lang: "en-US",
    onTranscript: useCallback((text: string) => {
      /* transcript is final — submit it as a chat message */
      sendMessage(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
    onInterim: useCallback((text: string) => {
      setInput(text);   // show live transcript in the input box
    }, []),
    onError: useCallback((err: string) => {
      toast("error", `Microphone error: ${err}. Try typing instead.`);
    }, [toast]),
  });

  /* Scroll to bottom on new messages */
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);

  /* Load pending approvals once */
  const refreshApprovals = useCallback(() => {
    approvalsApi.list("pending").then(setPendingApprovals).catch(() => undefined);
  }, []);
  useEffect(refreshApprovals, [refreshApprovals]);

  /* Reload conversation list whenever a new message arrives */
  useEffect(() => {
    aiApi.conversations().then(setConversations).catch(() => undefined);
  }, [messages.length]);

  /* ── send a message (text or transcript) ── */
  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setInput("");
    setMessages((m) => [...m, { role: "user", content: trimmed }]);
    try {
      const res: ChatResponse = await aiApi.chat(trimmed, conversationId);
      setConversationId(res.conversation_id);
      for (const call of res.tool_calls) {
        setMessages((m) => [
          ...m,
          { role: "tool", content: `Tool: ${call.tool}`, toolName: call.tool, toolResult: call.result },
        ]);
      }
      const reply = res.reply;
      setMessages((m) => [...m, { role: "assistant", content: reply, mode: res.mode, intent: res.intent }]);
      if (res.approval) refreshApprovals();
      /* Speak the reply */
      if (ttsEnabled && reply) voice.speak(reply);
    } catch (err) {
      const msg = "Sorry, something went wrong. Please try again.";
      toast("error", err instanceof Error ? err.message : "Chat failed");
      setMessages((m) => [...m, { role: "assistant", content: msg }]);
    } finally {
      setBusy(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, conversationId, ttsEnabled]);

  /* ── mic button press ── */
  const handleMicClick = useCallback(() => {
    if (voice.state === "recording") {
      voice.stopListening();
    } else if (voice.state !== "unsupported") {
      voice.cancelSpeak();   // stop any TTS before recording
      voice.startListening();
    }
  }, [voice]);

  /* ── conversation management ── */
  const openConversation = async (id: number) => {
    try {
      const msgs = await aiApi.messages(id);
      setConversationId(id);
      setShowHistory(false);
      setMessages(msgs.map((m) => ({
        role: m.role === "user" ? "user" : m.role === "assistant" ? "assistant" : "tool",
        content: m.content,
        toolName: m.tool_name ?? undefined,
        toolResult: m.tool_payload,
      })));
    } catch { toast("error", "Could not load conversation"); }
  };

  const newConversation = () => { setMessages([]); setConversationId(null); voice.cancelSpeak(); };

  const deleteConversation = async (id: number) => {
    await aiApi.deleteConversation(id).catch(() => undefined);
    if (id === conversationId) newConversation();
    setConversations((cs) => cs.filter((c) => c.id !== id));
  };

  /* ── mic button appearance ── */
  const isRecording = voice.state === "recording";
  const isSpeaking  = voice.state === "speaking";

  const micLabel =
    voice.permissionDenied ? "Mic permission denied"
    : isRecording          ? "Stop recording"
    : voice.state === "processing" ? "Processing…"
    : "Start voice input";

  /* ── render ── */
  return (
    <div className="flex h-[calc(100vh-7rem)] flex-col gap-3 md:flex-row">

      {/* ── History sidebar ── */}
      <aside className={`${showHistory ? "flex" : "hidden"} w-full shrink-0 flex-col md:flex md:w-56`}>
        <div className="card flex flex-1 flex-col overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-border/40 px-4 py-3">
            <p className="text-sm font-semibold">History</p>
            <button onClick={() => setShowHistory(false)} className="text-muted-foreground md:hidden">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {conversations.length === 0 ? (
              <p className="px-2 py-4 text-xs text-muted-foreground">No conversations yet.</p>
            ) : conversations.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs ${
                  c.id === conversationId ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-accent"
                }`}
              >
                <button className="flex-1 truncate text-left" onClick={() => openConversation(c.id)} title={c.title}>
                  {c.title || `Conversation #${c.id}`}
                </button>
                <button className="opacity-0 transition-opacity group-hover:opacity-100" onClick={() => deleteConversation(c.id)}>
                  <Trash2 className="h-3.5 w-3.5 hover:text-destructive" />
                </button>
              </div>
            ))}
          </div>
          <button className="btn-secondary m-2 text-xs" onClick={newConversation}>New conversation</button>
        </div>
      </aside>

      {/* ── Chat area ── */}
      <div className="card flex min-w-0 flex-1 flex-col overflow-hidden p-0">

        {/* Header */}
        <div className="flex items-center gap-3 border-b border-border/40 px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl text-lg"
               style={{ background: "linear-gradient(135deg, #c2410c, #f97316)" }}>
            🤖
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold">AI Assistant</p>
            <p className="text-xs text-muted-foreground">
              {isRecording ? "🔴 Listening…"
               : isSpeaking ? "🔊 Speaking…"
               : "Natural language · voice · tool calling"}
            </p>
          </div>

          {/* TTS toggle */}
          <button
            className="btn-secondary ml-auto p-2"
            onClick={() => { setTtsEnabled((v) => !v); if (isSpeaking) voice.cancelSpeak(); }}
            title={ttsEnabled ? "Mute voice replies" : "Unmute voice replies"}
          >
            {ttsEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button className="btn-secondary p-2 md:hidden" onClick={() => setShowHistory(true)}>
            <History className="h-4 w-4" />
          </button>
        </div>

        {/* Permission denied banner */}
        {voice.permissionDenied && (
          <div className="flex items-start gap-3 border-b border-orange-500/30 bg-orange-500/10 px-4 py-3 text-sm text-orange-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <strong>Microphone access denied.</strong> To use voice input, open your browser's
              site settings and allow the microphone for this page, then reload.
              You can still type messages below.
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-5">
              <div className="text-center">
                <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl text-4xl"
                     style={{ background: "linear-gradient(135deg, #c2410c, #f97316)" }}>
                  🤖
                </div>
                <h3 className="text-lg font-semibold">How can I help you today?</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {voice.supported
                    ? "Speak naturally or type — I'll understand tasks, events, reminders and more."
                    : "Type a message — I'll understand tasks, events, reminders and more."}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    className="rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary/80 transition-all hover:bg-primary/20 hover:text-primary"
                    onClick={() => sendMessage(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i}>
              {m.role === "user" ? (
                <div className="flex justify-end">
                  <div className="flex max-w-[80%] items-end gap-2.5">
                    <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm text-white shadow-sm"
                         style={{ background: "linear-gradient(135deg, #c2410c, #f97316)" }}>
                      {m.content}
                    </div>
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <UserIcon className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </div>
              ) : m.role === "tool" ? (
                <details className="rounded-xl border border-border/40 bg-muted/40 px-3.5 py-2 text-xs">
                  <summary className="flex cursor-pointer items-center gap-2 font-medium text-muted-foreground">
                    <Wrench className="h-3.5 w-3.5 text-orange-400" />
                    {m.toolName} executed
                  </summary>
                  <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-all text-muted-foreground">
                    {JSON.stringify(m.toolResult, null, 2)}
                  </pre>
                </details>
              ) : (
                <div className="flex justify-start">
                  <div className="flex max-w-[85%] items-end gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base"
                         style={{ background: "linear-gradient(135deg, #c2410c, #f97316)" }}>
                      🤖
                    </div>
                    <div>
                      <div className="rounded-2xl rounded-tl-sm border border-border/40 bg-card px-4 py-2.5 text-sm shadow-sm">
                        {m.content.split("\n").map((line, j) => (
                          <p key={j} className="mb-0.5 leading-relaxed" style={{ whiteSpace: "pre-wrap" }}>
                            {line || <br />}
                          </p>
                        ))}
                      </div>
                      {(m.mode || m.intent) && (
                        <p className="mt-1 flex items-center gap-1 pl-1 text-[11px] text-muted-foreground">
                          <Cpu className="h-3 w-3" />
                          {m.intent && `intent: ${m.intent}`}
                          {m.intent && m.mode && " · "}
                          {m.mode && `mode: ${m.mode}`}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}

          {busy && <TypingIndicator />}
          <div ref={endRef} />
        </div>

        {/* Input bar */}
        <form
          className="flex items-center gap-2 border-t border-border/40 p-3"
          onSubmit={(e) => { e.preventDefault(); sendMessage(input); }}
        >
          {/* Microphone button — only shown when STT is supported */}
          {voice.supported && (
            <button
              type="button"
              onClick={handleMicClick}
              disabled={busy || voice.state === "processing" || voice.permissionDenied}
              title={micLabel}
              className={`relative shrink-0 flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200 ${
                isRecording
                  ? "bg-red-500 shadow-[0_0_0_4px_rgba(239,68,68,0.25)] hover:bg-red-600"
                  : "btn-secondary"
              }`}
            >
              {isRecording
                ? <Square className="h-4 w-4 text-white" />
                : voice.permissionDenied
                ? <MicOff className="h-4 w-4 text-muted-foreground" />
                : <Mic className="h-4 w-4" />
              }
            </button>
          )}

          {/* Live waveform / recording status */}
          {isRecording ? (
            <div className="flex flex-1 items-center gap-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2">
              <WaveformBars />
              <span className="flex-1 text-xs text-red-300">
                {voice.interimText || "Listening… speak now"}
              </span>
              <span className="text-[10px] text-red-400 uppercase tracking-wider">Recording</span>
            </div>
          ) : (
            <input
              className="input flex-1"
              placeholder={
                voice.supported && !voice.permissionDenied
                  ? "Type or click 🎤 to speak…"
                  : "Type a message…"
              }
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={busy}
            />
          )}

          {/* Send button — hidden while recording */}
          {!isRecording && (
            <button
              type="submit"
              className="btn-primary shrink-0 px-3.5"
              disabled={busy || !input.trim()}
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </form>
      </div>

      {/* ── Approvals panel ── */}
      <aside className="w-full shrink-0 space-y-3 overflow-y-auto md:w-72">
        <p className="text-sm font-semibold">
          Pending approvals
          {pendingApprovals.length > 0 && (
            <span className="ml-2 rounded-full bg-amber-500/20 px-2 text-xs text-amber-500">
              {pendingApprovals.length}
            </span>
          )}
        </p>
        {pendingApprovals.length === 0 ? (
          <div className="card p-4 text-xs text-muted-foreground">
            No actions awaiting approval. The agent will show proposed calendar
            changes, deletions and email sends here.
          </div>
        ) : (
          pendingApprovals.map((a) => (
            <ApprovalCard
              key={a.id}
              approval={a}
              onResolved={(resolved, ok) => {
                setPendingApprovals((list) => list.filter((x) => x.id !== resolved.id));
                setMessages((m) => [
                  ...m,
                  {
                    role: "assistant",
                    content: ok
                      ? `✅ "${resolved.description}" — applied.`
                      : `❌ "${resolved.description}" — rejected.`,
                  },
                ]);
              }}
            />
          ))
        )}
      </aside>
    </div>
  );
}
