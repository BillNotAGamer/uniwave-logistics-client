"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Loader2,
  MessageSquare,
  Send,
  X,
} from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import {
  LaboonChatResponseSchema,
  type LaboonAction,
  type LaboonCitation,
} from "@/lib/schemas/laboon";
import { useSceneStore } from "@/stores/useSceneStore";
import { cn, extractApiErrorMessage, isSafeRedirectPath } from "@/lib/utils";

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  actions?: LaboonAction[];
  citations?: LaboonCitation[];
  fallbackUsed?: boolean;
}

export function LaboonChatDrawer() {
  const locale = useLocale() as "en" | "vi";
  const isVi = locale === "vi";
  const pathname = usePathname();
  const router = useRouter();

  const laboonOpen = useSceneStore((s) => s.laboonOpen);
  const setLaboonOpen = useSceneStore((s) => s.setLaboonOpen);
  const toggleLaboon = useSceneStore((s) => s.toggleLaboon);
  const activeCorridor = useSceneStore((s) => s.activeCorridor);
  const setActiveCorridor = useSceneStore((s) => s.setActiveCorridor);
  const setPrefilledQuote = useSceneStore((s) => s.setPrefilledQuote);
  const contactHandoffDraft = useSceneStore((s) => s.contactHandoffDraft);
  const setContactHandoffDraft = useSceneStore((s) => s.setContactHandoffDraft);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    {
      id: "welcome",
      role: "assistant",
      content: isVi
        ? "Chào bạn! Mình là Laboon – trợ lý điều phối 3D của Uniwave Logistics. Hãy hỏi về tuyến Việt – Trung, ASEAN/EU/Mỹ/Úc, báo giá vận chuyển hoặc nhập mã đơn để tra cứu ngay."
        : "Hello! I'm Laboon — Uniwave Logistics' 3D Command Assistant. Ask about Vietnam–China LCL/FCL, global corridors, instant quotes, or paste an order code to track a shipment.",
    },
  ]);

  // Inline contact handoff form state
  const [handoffName, setHandoffName] = useState("");
  const [handoffPhone, setHandoffPhone] = useState("");
  const [handoffEmail, setHandoffEmail] = useState("");
  const [handoffMessage, setHandoffMessage] = useState("");
  const [handoffSending, setHandoffSending] = useState(false);
  const [handoffStatus, setHandoffStatus] = useState<"idle" | "sent" | "error">("idle");
  const [handoffErr, setHandoffErr] = useState<string | null>(null);

  const scrollBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, laboonOpen, contactHandoffDraft]);

  useEffect(() => {
    if (contactHandoffDraft?.prefillMessage) {
      setHandoffMessage(contactHandoffDraft.prefillMessage);
      setHandoffStatus("idle");
      setHandoffErr(null);
    }
  }, [contactHandoffDraft]);

  const quickPrompts = isVi
    ? [
        "Báo giá nhập 15 CBM từ Quảng Châu về TP.HCM",
        "Xem tuyến xuất khẩu sang Mỹ (VN-US)",
        "Tra cứu đơn VN-LOCAL-20251128-ABCD",
        "Hỗ trợ thanh toán 3 bên & hải quan",
      ]
    : [
        "Quote 15 CBM from Guangzhou to Ho Chi Minh City",
        "Focus Vietnam – USA export corridor",
        "Track order VN-LOCAL-20251128-ABCD",
        "Third-party payment & customs support",
      ];

  const dispatchValidatedActions = (actions: LaboonAction[]) => {
    for (const action of actions) {
      if (action.type === "FOCUS_CORRIDOR") {
        setActiveCorridor(action.payload.corridor);
        const heroEl = document.getElementById("hero-corridors-stage");
        if (heroEl) {
          heroEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      } else if (action.type === "PREFILL_QUOTE") {
        setPrefilledQuote(action.payload);
      } else if (action.type === "LOAD_TRACKING") {
        router.push(
          `/tracking?code=${encodeURIComponent(action.payload.orderCode)}`
        );
      } else if (action.type === "NAVIGATE") {
        const cleanPath = action.payload.path.replace(/^\/(en|vi)(?=\/|$)/, "") || "/";
        if (isSafeRedirectPath(cleanPath)) {
          router.push(cleanPath);
        }
      } else if (action.type === "OPEN_CONTACT_HANDOFF") {
        setContactHandoffDraft({
          prefillMessage: action.payload.prefillMessage ?? undefined,
          topic: action.payload.topic ?? undefined,
        });
      }
    }
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;

    const userItem: ChatMessageItem = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };
    const nextHistory = [...messages.slice(-6), userItem].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userItem]);
    if (!overrideText) setInput("");
    setSending(true);

    try {
      const response = await fetch("/api/laboon/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionId || undefined,
          locale,
          message: text,
          currentRoute: pathname,
          activeSceneContext: { activeCorridor },
          history: nextHistory,
        }),
      });

      const raw = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractApiErrorMessage(
            raw,
            isVi
              ? "Laboon tạm thời bận. Vui lòng thử lại sau."
              : "Laboon is temporarily unavailable. Please try again."
          )
        );
      }

      const parsed = LaboonChatResponseSchema.safeParse(raw);
      if (!parsed.success) {
        throw new Error("Received invalid structured response from Laboon.");
      }

      setSessionId(parsed.data.sessionId);
      const assistantItem: ChatMessageItem = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: parsed.data.reply,
        actions: parsed.data.actions,
        citations: parsed.data.citations,
        fallbackUsed: parsed.data.fallbackUsed,
      };
      setMessages((prev) => [...prev, assistantItem]);

      if (parsed.data.actions.length > 0) {
        dispatchValidatedActions(parsed.data.actions);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error
              ? err.message
              : isVi
                ? "Không thể kết nối Laboon lúc này."
                : "Could not reach Laboon right now.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleHandoffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHandoffErr(null);
    setHandoffSending(true);
    try {
      const res = await fetch("/api/proxy/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: handoffName.trim(),
          phone: handoffPhone.trim(),
          email: handoffEmail.trim(),
          message: handoffMessage.trim(),
          source: "laboon-3d-handoff",
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        setHandoffStatus("error");
        setHandoffErr(extractApiErrorMessage(payload, "Failed to submit inquiry."));
        return;
      }
      setHandoffStatus("sent");
      setHandoffName("");
      setHandoffPhone("");
      setHandoffEmail("");
      setHandoffMessage("");
    } catch {
      setHandoffStatus("error");
      setHandoffErr("Network error while sending inquiry.");
    } finally {
      setHandoffSending(false);
    }
  };

  return (
    <>
      {/* Single Restrained Obsidian Pill — ONE circular avatar + concise label + 6px Signal Orange live dot */}
      <button
        type="button"
        onClick={toggleLaboon}
        aria-label={laboonOpen ? "Close Laboon assistant" : "Open Laboon assistant"}
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0D1017]/95 py-1.5 pl-1.5 pr-4 text-left shadow-2xl backdrop-blur-xl transition-colors duration-200 hover:border-[#FF4D1C]/60"
      >
        <span className="relative block h-7 w-7 shrink-0 overflow-hidden rounded-full border border-white/20">
          <Image
            src="/images/general/img/social-block-img.jpg"
            alt="Laboon AI"
            fill
            sizes="28px"
            className="object-cover"
          />
        </span>
        <span className="font-display text-xs font-medium tracking-tight text-[#F5F7FA]">
          Laboon AI
        </span>
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse"
        />
      </button>

      {/* Obsidian Architectural Laboon Drawer */}
      {laboonOpen && (
        <aside
          role="dialog"
          aria-label="Laboon AI 3D Command Bridge"
          className="fixed bottom-16 right-4 z-50 flex max-h-[78vh] w-[calc(100vw-2rem)] max-w-[396px] flex-col overflow-hidden rounded-md border border-white/[0.12] bg-[#07090D]/98 shadow-2xl backdrop-blur-xl sm:right-5"
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0D1017] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="relative h-7 w-7 overflow-hidden rounded-full border border-white/20">
                <Image
                  src="/images/general/img/social-block-img.jpg"
                  alt="Laboon"
                  fill
                  sizes="28px"
                  className="object-cover"
                />
              </div>
              <div>
                <p className="flex items-center gap-1.5 font-display text-xs font-semibold text-[#F5F7FA]">
                  <span>Laboon Command Bridge</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C]" />
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#636B78]">
                  3D GLOBE · QUOTE · TRACKING
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLaboonOpen(false)}
              aria-label="Close Laboon"
              className="rounded p-1 text-[#949BA6] transition-colors hover:bg-white/[0.06] hover:text-[#F5F7FA]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "flex flex-col gap-2",
                  msg.role === "user" ? "items-end" : "items-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[88%] rounded-md px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px]",
                    msg.role === "user"
                      ? "bg-[#F5F7FA] font-medium text-[#07090D]"
                      : "border border-white/[0.08] bg-[#0D1017] text-[#F5F7FA]"
                  )}
                >
                  <p>{msg.content}</p>
                </div>

                {/* Structured Actions */}
                {msg.actions && msg.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {msg.actions.map((act, idx) => {
                      if (act.type === "FOCUS_CORRIDOR") {
                        return (
                          <button
                            key={`${msg.id}-act-${idx}`}
                            type="button"
                            onClick={() => {
                              setActiveCorridor(act.payload.corridor);
                              const heroEl =
                                document.getElementById("hero-corridors-stage");
                              if (heroEl) {
                                heroEl.scrollIntoView({ behavior: "smooth" });
                              } else {
                                router.push("/");
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded border border-[#FF4D1C]/50 bg-[#FF4D1C]/10 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-[#F5F7FA] transition-colors hover:bg-[#FF4D1C]/20"
                          >
                            <Compass className="h-3 w-3 text-[#FF4D1C]" />
                            <span>3D Focus: {act.payload.corridor}</span>
                          </button>
                        );
                      }
                      if (act.type === "PREFILL_QUOTE") {
                        return (
                          <button
                            key={`${msg.id}-act-${idx}`}
                            type="button"
                            onClick={() => {
                              setPrefilledQuote(act.payload);
                              setLaboonOpen(false);
                              router.push("/quote");
                            }}
                            className="inline-flex items-center gap-1.5 rounded border border-white/20 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-[#F5F7FA] transition-colors hover:border-white/40"
                          >
                            <span>
                              {isVi ? "Mở Báo giá đã điền sẵn" : "Open Prefilled Quote"}
                            </span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        );
                      }
                      if (act.type === "LOAD_TRACKING") {
                        return (
                          <button
                            key={`${msg.id}-act-${idx}`}
                            type="button"
                            onClick={() => {
                              setLaboonOpen(false);
                              router.push(
                                `/tracking?code=${encodeURIComponent(act.payload.orderCode)}`
                              );
                            }}
                            className="inline-flex items-center gap-1.5 rounded border border-white/20 bg-white/[0.05] px-2.5 py-1 font-mono text-[10px] font-medium text-[#F5F7FA] transition-colors hover:border-white/40"
                          >
                            <span>Track {act.payload.orderCode}</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        );
                      }
                      if (act.type === "OPEN_CONTACT_HANDOFF") {
                        return (
                          <button
                            key={`${msg.id}-act-${idx}`}
                            type="button"
                            onClick={() =>
                              setContactHandoffDraft({
                                prefillMessage:
                                  act.payload.prefillMessage ?? undefined,
                                topic: act.payload.topic ?? undefined,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded border border-white/20 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-[#F5F7FA] transition-colors hover:border-white/40"
                          >
                            <MessageSquare className="h-3 w-3" />
                            <span>
                              {isVi ? "Gửi yêu cầu tư vấn" : "Contact Operations"}
                            </span>
                          </button>
                        );
                      }
                      return null;
                    })}
                  </div>
                )}
              </div>
            ))}

            {/* Inline Contact Handoff Form */}
            {contactHandoffDraft && (
              <div className="rounded-md border border-white/[0.12] bg-[#0D1017] p-3.5">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#F5F7FA]">
                    {isVi ? "Gửi yêu cầu đến Uniwave" : "Send to Operations"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactHandoffDraft(null)}
                    className="text-[#949BA6] hover:text-[#F5F7FA]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {handoffStatus === "sent" ? (
                  <div className="mt-2 flex items-center gap-2 text-xs text-[#F5F7FA]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF4D1C]" />
                    <span>
                      {isVi
                        ? "Đã tiếp nhận! Chuyên viên sẽ liên hệ sớm nhất."
                        : "Inquiry submitted! Our operations desk will follow up shortly."}
                    </span>
                  </div>
                ) : (
                  <form onSubmit={handleHandoffSubmit} className="mt-2.5 space-y-2">
                    {handoffErr && (
                      <p className="flex items-center gap-1.5 text-[11px] text-[#FF4D1C]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {handoffErr}
                      </p>
                    )}
                    <input
                      type="text"
                      required
                      value={handoffName}
                      onChange={(e) => setHandoffName(e.target.value)}
                      placeholder={isVi ? "Họ và tên" : "Full Name"}
                      className="input-blueprint py-2 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="tel"
                        required
                        value={handoffPhone}
                        onChange={(e) => setHandoffPhone(e.target.value)}
                        placeholder={isVi ? "Số điện thoại" : "Phone"}
                        className="input-blueprint py-2 text-xs"
                      />
                      <input
                        type="email"
                        required
                        value={handoffEmail}
                        onChange={(e) => setHandoffEmail(e.target.value)}
                        placeholder="Email"
                        className="input-blueprint py-2 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={handoffMessage}
                      onChange={(e) => setHandoffMessage(e.target.value)}
                      placeholder={isVi ? "Nội dung cần tư vấn..." : "Shipment details..."}
                      className="input-blueprint py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={handoffSending}
                      className="btn-primary w-full py-2 text-xs"
                    >
                      {handoffSending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <span>{isVi ? "Gửi yêu cầu" : "Submit Inquiry"}</span>
                      )}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Quick Commands */}
            {messages.length <= 2 && (
              <div className="space-y-2 pt-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#636B78]">
                  {isVi ? "Gợi ý nhanh" : "Quick Commands"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {quickPrompts.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={sending}
                      onClick={() => void handleSend(chip)}
                      className="rounded border border-white/[0.1] bg-[#0D1017] px-2.5 py-1.5 text-left text-[11px] text-[#949BA6] transition-colors hover:border-white/25 hover:text-[#F5F7FA]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={scrollBottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="flex items-center gap-2 border-t border-white/[0.08] bg-[#0D1017] p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isVi
                  ? "Hỏi tuyến hàng, báo giá hoặc mã đơn..."
                  : "Ask corridors, quotes, or order codes..."
              }
              className="input-blueprint flex-1 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="btn-primary px-3 py-2"
            >
              {sending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
