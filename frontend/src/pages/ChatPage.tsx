import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AppLang, ReviewContext, User } from "../types";
import { api, type ApiConversation, type ApiDeal, type ApiMessage, type ApiOffer } from "../lib/api";
import { formatMoney } from "../lib/money";
import ReportModal from "../components/ReportModal";
import ReviewPromptModal from "../components/ReviewPromptModal";


interface Props {
  initialConversationId: number | null;
  lang: AppLang;
  currentUser: User | null;
  isAuthenticated: boolean;
  onSignIn: () => void;
  onLeaveReview: (context: ReviewContext) => void;
}


export default function ChatPage({ initialConversationId, lang, currentUser, isAuthenticated, onSignIn, onLeaveReview }: Props) {
  const copy = lang === "th" ? {
    title: "ข้อความ", empty: "ยังไม่มีการสนทนา", signIn: "เข้าสู่ระบบเพื่อดูข้อความ",
    type: "พิมพ์ข้อความ...", send: "ส่ง", offer: "เสนอราคา", accept: "ยอมรับ",
    decline: "ปฏิเสธ", complete: "ยืนยันว่าซื้อขายสำเร็จ", retry: "ลองอีกครั้ง",
    cancelDeal: "ยกเลิกดีล",
    reserve: "จองการ์ดให้ผู้ซื้อ",
    offerModalTitle: "เสนอราคา",
    offerModalBody: "ใส่ราคาที่คุณต้องการเสนอ ผู้ขายสามารถยอมรับ ปฏิเสธ หรือต่อรองได้",
    offerAmountLabel: "ราคาที่เสนอ",
    reserveModalTitle: "จองการ์ดให้ผู้ซื้อ?",
    reserveModalBody: "จองการ์ดนี้ให้",
    reserveModalFoot: "ในราคาประกาศ การ์ดจะไม่แสดงในหน้าค้นหาจนกว่าดีลจะสำเร็จหรือถูกยกเลิก",
    confirmReserve: "จองการ์ด",
    cancel: "ยกเลิก",
    submitOffer: "ส่งข้อเสนอ",
    unavailable: "การ์ดนี้ไม่เปิดรับข้อเสนอแล้ว",
    dealInProgress: "ดีลกำลังดำเนินการ",
    dealBothConfirmHint: "เมื่อชำระเงินและส่งมอบการ์ดแล้ว ทั้งผู้ซื้อและผู้ขายต้องกดยืนยัน",
    dealYourTurn: "อีกฝ่ายยืนยันแล้ว — กดยืนยันเมื่อคุณเสร็จขั้นตอนของคุณ",
    dealWaiting: "คุณยืนยันแล้ว — รอ",
    dealWaitingSuffix: "ยืนยันว่าซื้อขายสำเร็จ",
    dealCompleted: "ซื้อขายสำเร็จแล้ว",
    youConfirmed: "คุณยืนยันแล้ว",
    dealStaleHintBuyer: "หากผู้ขายไม่ยืนยันภายใน 7 วัน ระบบจะปิดดีลเป็นสำเร็จโดยอัตโนมัติ",
    dealStaleHintSeller: "รายการจะยังถูกจองไว้จนกว่าผู้ซื้อจะยืนยัน",
    dealContactSupport: "ติดต่อทีมงาน",
    dealSupportReportHint: "ทีมงานจะตรวจในแผงผู้ดูแล",
    reviewBanner: "ทิ้งรีวิวให้", leaveReview: "เขียนรีวิว",
  } : {
    title: "Messages", empty: "No conversations yet", signIn: "Sign in to view messages",
    type: "Type a message...", send: "Send", offer: "Make offer", accept: "Accept",
    decline: "Decline", complete: "Confirm completed trade", retry: "Try again",
    cancelDeal: "Cancel deal",
    reserve: "Reserve card for buyer",
    offerModalTitle: "Make an offer",
    offerModalBody: "Enter the price you would like to offer. The seller can accept, decline, or counter.",
    offerAmountLabel: "Your offer",
    reserveModalTitle: "Reserve this card?",
    reserveModalBody: "Reserve this card for",
    reserveModalFoot: "at the listed price. It will be hidden from Discover until the deal completes or is cancelled.",
    confirmReserve: "Reserve card",
    cancel: "Cancel",
    submitOffer: "Submit offer",
    unavailable: "This card is no longer accepting offers.",
    dealInProgress: "Deal in progress",
    dealBothConfirmHint: "After payment and handoff, both buyer and seller must confirm.",
    dealYourTurn: "The other party confirmed — confirm when you have finished on your side.",
    dealWaiting: "You confirmed — waiting for",
    dealWaitingSuffix: "to confirm the trade is complete.",
    dealCompleted: "Trade completed",
    youConfirmed: "You confirmed",
    dealStaleHintBuyer: "If the seller does not confirm within 7 days, the deal completes automatically.",
    dealStaleHintSeller: "The listing stays reserved until the buyer confirms.",
    dealContactSupport: "Contact support",
    dealSupportReportHint: "Staff review reports in the admin dashboard",
    reviewBanner: "Leave a review for", leaveReview: "Leave a Review",
  };
  const inbox = lang === "th" ? {
    search: "ค้นหาคนหรือการ์ด", all: "ทั้งหมด", buying: "กำลังซื้อ", selling: "กำลังขาย",
    back: "กลับไปกล่องข้อความ", select: "เลือกการสนทนา", hint: "พูดคุย ตกลงราคา และติดตามการซื้อขายของคุณ",
    noMatch: "ไม่พบการสนทนา", start: "เริ่มพูดคุยจากหน้าประกาศการ์ด", you: "คุณ", first: "เริ่มการสนทนา", loading: "กำลังโหลด…", earlier: "ดูข้อความก่อนหน้า",
  } : {
    search: "Search people or cards", all: "All", buying: "Buying", selling: "Selling",
    back: "Back to inbox", select: "Select a conversation", hint: "Chat, agree on a price, and keep your trades together.",
    noMatch: "No matching conversations", start: "Start a conversation from a card listing.", you: "You", first: "Start the conversation", loading: "Loading…", earlier: "Load earlier messages",
  };
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "buying" | "selling">("all");
  const [sending, setSending] = useState(false);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threads, setThreads] = useState<ApiConversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(initialConversationId);
  const active = threads.find(thread => thread.id === activeId) ?? null;
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const [messages, setMessages] = useState<ApiMessage[]>([]);
  const [offers, setOffers] = useState<ApiOffer[]>([]);
  const [hasEarlier, setHasEarlier] = useState(false);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [body, setBody] = useState("");
  const [offerAmount, setOfferAmount] = useState("");
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  // State updates land after a re-render, so a fast double Enter could submit twice; a ref blocks it at once.
  const offerSubmitting = useRef(false);
  // Where the message list should sit after the next change to `messages`: at the newest message, or
  // exactly where the reader was when older messages were added above.
  const messageListRef = useRef<HTMLDivElement>(null);
  const scrollAfterRender = useRef<"bottom" | { heightBefore: number } | null>(null);
  useLayoutEffect(() => {
    const list = messageListRef.current;
    const plan = scrollAfterRender.current;
    if (!list || !plan) return;
    scrollAfterRender.current = null;
    list.scrollTop = plan === "bottom" ? list.scrollHeight : list.scrollTop + list.scrollHeight - plan.heightBefore;
  }, [messages]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [reviewPrompt, setReviewPrompt] = useState<ReviewContext | null>(null);
  const [confirmingDeal, setConfirmingDeal] = useState(false);
  const [showDealSupportReport, setShowDealSupportReport] = useState(false);

  const maybePromptReview = (deal: ApiDeal) => {
    if (deal.status !== "completed" || deal.reviewer_has_reviewed === true || !deal.counterparty_id) return;
    setReviewPrompt({
      dealId: deal.id,
      revieweeId: String(deal.counterparty_id),
      revieweeName: deal.counterparty_name || "",
    });
  };

  const confirmCompletion = async () => {
    if (!active?.deal || confirmingDeal) return;
    setConfirmingDeal(true);
    try {
      const deal = await api.confirmDeal(active.deal.id);
      await loadThreads();
      maybePromptReview(deal);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally {
      setConfirmingDeal(false);
    }
  };

  const cancelDeal = async () => {
    if (!active?.deal) return;
    try {
      await api.cancelDeal(active.deal.id);
      await loadThreads();
      setOffers(await api.offers(active.id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    }
  };

  const loadThreads = async () => {
    if (!isAuthenticated) return;
    setLoading(true); setError("");
    try {
      const result = await api.conversations();
      setThreads(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    void loadThreads();
  }, [isAuthenticated]);
  useEffect(() => {
    setMessages([]); setOffers([]); setHasEarlier(false); setLoadingEarlier(false); setBody(""); setOfferAmount("");
    setShowOfferModal(false); setShowReserveModal(false); setError("");
    if (!active) return;
    // Ignore stale responses if the user switches chats or leaves the page.
    let ignore = false;
    setThreadLoading(true);
    Promise.all([api.messages(active.id), api.offers(active.id)])
      .then(async ([page, nextOffers]) => {
        if (ignore) return;
        const nextMessages = page.results;
        scrollAfterRender.current = "bottom";
        setMessages(nextMessages); setOffers(nextOffers); setHasEarlier(page.has_more);
        const latest = nextMessages.at(-1);
        if (latest) {
          const updated = await api.markConversationRead(active.id, latest.id);
          if (!ignore) setThreads(items => items.map(item => item.id === updated.id ? updated : item));
        }
      })
      .catch(caught => { if (!ignore) setError(caught instanceof Error ? caught.message : "Request failed"); })
      .finally(() => { if (!ignore) setThreadLoading(false); });
    return () => { ignore = true; };
  }, [active?.id]);

  const loadEarlier = async () => {
    const oldest = messages[0];
    if (!active || !oldest || loadingEarlier) return;
    const conversationId = active.id;
    setLoadingEarlier(true);
    try {
      const page = await api.messages(conversationId, oldest.id);
      // Drop the result if the user switched chats while it was loading.
      if (activeIdRef.current !== conversationId) return;
      scrollAfterRender.current = { heightBefore: messageListRef.current?.scrollHeight ?? 0 };
      setMessages(items => [...page.results, ...items]);
      setHasEarlier(page.has_more);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally {
      // Only for the chat that asked: after a switch, the new chat owns this flag.
      if (activeIdRef.current === conversationId) setLoadingEarlier(false);
    }
  };

  if (!isAuthenticated) return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-6 pixel-bg">
      <div className="text-5xl mb-4">💬</div><p className="text-muted-foreground mb-4">{copy.signIn}</p>
      <button onClick={onSignIn} className="btn-primary px-6 py-3 text-sm">{copy.signIn}</button>
    </div>
  );

  const sendMessage = async () => {
    if (!active || !body.trim() || sending) return;
    setSending(true);
    try {
      const message = await api.sendMessage(active.id, body.trim());
      scrollAfterRender.current = "bottom";
      setMessages(items => [...items, message]);
      setBody("");
      setThreads(items => items.map(item => item.id === active.id ? { ...item, latest_message: message } : item));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally { setSending(false); }
  };

  const makeOffer = async () => {
    if (!active || !offerAmount.trim() || offerSubmitting.current) return;
    offerSubmitting.current = true;
    setActionLoading(true);
    try {
      const offer = await api.createOffer(active.id, offerAmount.trim(), active.listing.currency);
      setOffers(items => [offer, ...items]);
      setOfferAmount("");
      setShowOfferModal(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally {
      offerSubmitting.current = false;
      setActionLoading(false);
    }
  };

  const reserveForBuyer = async () => {
    if (!active) return;
    setActionLoading(true);
    try {
      await api.reserveListing(active.id);
      setShowReserveModal(false);
      await loadThreads();
      setOffers(await api.offers(active.id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Request failed");
    } finally {
      setActionLoading(false);
    }
  };

  const actOnOffer = async (offer: ApiOffer, action: "accept" | "decline") => {
    try {
      const updated = action === "accept" ? await api.acceptOffer(offer.id) : await api.declineOffer(offer.id);
      setOffers(items => items.map(item => item.id === updated.id ? updated : item));
      await loadThreads();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Request failed"); }
  };

  const threadLabel = (thread: ApiConversation) =>
    thread.buyer.id === Number(currentUser?.id) ? thread.seller.display_name : thread.buyer.display_name;

  const visibleThreads = threads.filter(thread => {
    const buying = thread.buyer.id === Number(currentUser?.id);
    return (filter === "all" || (filter === "buying" ? buying : !buying))
      && `${threadLabel(thread)} ${thread.listing.product_name}`.toLowerCase().includes(search.toLowerCase());
  }).sort((a, b) => Date.parse(b.latest_message?.created_at || b.updated_at) - Date.parse(a.latest_message?.created_at || a.updated_at));
  const timeLabel = (date: string) => new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-US", { month: "short", day: "numeric" }).format(new Date(date));
  const isSeller = active != null && currentUser != null && active.seller.id === Number(currentUser.id);
  const isBuyer = active != null && currentUser != null && active.buyer.id === Number(currentUser.id);
  const listingOpen = active != null && !active.deal && active.listing.status === "active";
  const canReserve = isSeller && listingOpen;
  const canMakeOffer = isBuyer && listingOpen;
  const openDeal = active?.deal?.status === "accepted" ? active.deal : null;
  const userId = currentUser != null ? Number(currentUser.id) : null;
  const myDealConfirmed = openDeal != null && userId != null && (
    active!.buyer.id === userId ? openDeal.buyer_confirmed : openDeal.seller_confirmed
  );
  const theirDealConfirmed = openDeal != null && userId != null && (
    active!.buyer.id === userId ? openDeal.seller_confirmed : openDeal.buyer_confirmed
  );
  const canConfirmDeal = openDeal != null && !myDealConfirmed;
  const canCancelDeal = openDeal != null && !openDeal.buyer_confirmed && !openDeal.seller_confirmed;
  const counterpartyForDeal = active?.deal?.counterparty_name || (active ? threadLabel(active) : "");

  return (
    <div className="flex flex-col h-full min-h-0 pixel-bg">
      <header className="px-4 md:px-6 page-header pb-3 shrink-0 page-header-bar">
        <h1 className="font-display text-xl font-bold page-title">{copy.title}</h1>
        <p className="text-xs text-muted-foreground mt-2">{inbox.hint}</p>
      </header>
      {error && (
        <button onClick={() => void loadThreads()} className="m-3 p-2 text-xs btn-danger-outline" role="alert">
          {error} · {copy.retry}
        </button>
      )}
      <div className="flex flex-1 min-h-0">
        <aside aria-label={copy.title} className={`${active ? "hidden md:flex" : "flex"} flex-col w-full md:w-80 lg:w-96 shrink-0 border-r border-border bg-background min-h-0`}>
          <div className="p-4 space-y-3 border-b border-border">
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={inbox.search} aria-label={inbox.search} className="field-input w-full text-sm" />
            <div className="flex gap-2">
              {(["all", "buying", "selling"] as const).map(value => <button key={value} onClick={() => setFilter(value)} aria-pressed={filter === value} className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold ${filter === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{inbox[value]}</button>)}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading && (
              <p role="status" className="p-4 text-sm text-muted-foreground">{inbox.loading}</p>
            )}
            {!loading && visibleThreads.length === 0 && (
              <div className="p-8 text-center">
                <p className="font-bold text-sm">{threads.length ? inbox.noMatch : copy.empty}</p>
                <p className="mt-2 text-xs text-muted-foreground">{threads.length ? inbox.search : inbox.start}</p>
              </div>
            )}
            {visibleThreads.map(thread => {
              const person = thread.buyer.id === Number(currentUser?.id) ? thread.seller : thread.buyer;
              return <button key={thread.id} disabled={sending} onClick={() => setActiveId(thread.id)} aria-pressed={active?.id === thread.id}
                className={`flex w-full gap-3 px-4 py-4 text-left border-b border-border transition-colors hover:bg-muted ${active?.id === thread.id ? "bg-primary/10 border-l-2 border-l-primary" : ""}`}>
                <span className="flex items-center justify-center w-11 h-11 shrink-0 rounded-full bg-primary/10 text-primary font-bold overflow-hidden">
                  {person.avatar ? <img src={person.avatar} alt="" className="w-full h-full object-cover" /> : (person.display_name || person.username || "?").slice(0, 2).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><span className={`text-sm truncate ${thread.unread_count > 0 ? "font-bold" : "font-medium"}`}>{threadLabel(thread)}</span><time className="text-[10px] text-muted-foreground shrink-0" dateTime={thread.latest_message?.created_at || thread.updated_at}>{timeLabel(thread.latest_message?.created_at || thread.updated_at)}</time></span>
                  <span className="block text-xs text-primary truncate mt-1">{thread.listing.product_name}</span>
                  <span className={`block text-xs truncate mt-1 ${thread.unread_count > 0 ? "font-bold text-foreground" : "text-muted-foreground"}`}>{thread.latest_message ? `${thread.latest_message.author.id === Number(currentUser?.id) ? inbox.you + ": " : ""}${thread.latest_message.body}` : inbox.first}</span>
                </span>
                {thread.unread_count > 0 && (
                  <span aria-label={`${thread.unread_count} ${lang === "th" ? "ข้อความที่ยังไม่ได้อ่าน" : "unread messages"}`}
                    className="self-center shrink-0 min-w-5 h-5 px-1 rounded-full bg-primary text-primary-foreground text-xs font-bold text-center leading-5">
                    {thread.unread_count > 99 ? "99+" : thread.unread_count}
                  </span>
                )}
              </button>;
            })}
          </div>
        </aside>
        {!active && <div className="hidden md:flex flex-1 flex-col items-center justify-center text-center p-8"><div className="text-4xl mb-4">💬</div><h2 className="font-display font-bold">{inbox.select}</h2><p className="text-sm text-muted-foreground mt-2">{inbox.hint}</p></div>}
      {/* Active conversation */}
      {active && (
        <div className="flex flex-col min-h-0 min-w-0 flex-1 md:min-h-0 md:overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-3">
            <button disabled={sending} onClick={() => setActiveId(null)} aria-label={inbox.back} className="md:hidden p-2 text-primary">←</button>
            <span className="rounded-full bg-primary/10 text-primary w-10 h-10 flex items-center justify-center font-bold">{threadLabel(active).slice(0, 2).toUpperCase()}</span>
            <div className="min-w-0"><h2 className="text-sm font-bold truncate">{threadLabel(active)}</h2><p className="text-xs text-muted-foreground">{active.buyer.id === Number(currentUser?.id) ? inbox.buying : inbox.selling}</p></div>
          </div>
          <div className="px-4 py-2 flex justify-between gap-4 shrink-0 chat-toolbar">
            <span className="text-xs font-bold truncate text-foreground">{active.listing.product_name}</span>
            <span className="text-xs font-mono shrink-0 text-primary">
              {formatMoney(Number(active.listing.asking_price), active.listing.currency, lang)}
            </span>
          </div>
          <div ref={messageListRef} className={`flex-1 overflow-y-auto p-3 md:p-4 space-y-2 w-full ${(canReserve || canMakeOffer) ? "pb-24" : ""}`}>
            {threadLoading && <p role="status" className="text-xs text-muted-foreground">{inbox.loading}</p>}
            {hasEarlier && (
              <button type="button" disabled={loadingEarlier} onClick={() => void loadEarlier()}
                className="block mx-auto px-3 py-1 text-xs chip-btn">
                {loadingEarlier ? inbox.loading : inbox.earlier}
              </button>
            )}
            {messages.map(message => (
              <div key={message.id} className={`flex ${message.author.id === Number(currentUser?.id) ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] md:max-w-[65%] px-3 py-2 text-sm ${message.author.id === Number(currentUser?.id) ? "chat-bubble-out" : "chat-bubble-in"}`}>
                  <p className="whitespace-pre-wrap break-words">{message.body}</p>
                  <p className="text-[9px] text-muted-foreground mt-1">{message.author.display_name}</p>
                </div>
              </div>
            ))}
            {offers.map(offer => (
              <div key={offer.id} className="p-3 max-w-md offer-card">
                <div className="flex justify-between gap-2">
                  <span className="text-xs text-foreground">{copy.offer}</span>
                  <b className="text-primary">{formatMoney(Number(offer.amount), offer.currency, lang)}</b>
                </div>
                <p className="text-[10px] text-muted-foreground">{offer.proposer.display_name} · {offer.status}</p>
                {listingOpen && offer.status === "pending" && offer.proposer.id !== Number(currentUser?.id) && (
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => void actOnOffer(offer, "accept")} className="btn-primary px-3 py-1 text-xs">{copy.accept}</button>
                    <button onClick={() => void actOnOffer(offer, "decline")} className="px-3 py-1 text-xs btn-danger-outline">{copy.decline}</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="sticky bottom-0 z-10 shrink-0 w-full chat-toolbar relative">
            {(canReserve || canMakeOffer) && (
              <div className="absolute right-3 md:right-4 bottom-full mb-5 flex flex-col items-end gap-2 pointer-events-none">
                {canReserve && (
                  <button type="button" onClick={() => setShowReserveModal(true)}
                    className="pointer-events-auto py-2.5 px-4 text-xs font-bold btn-primary rounded-lg shadow-lg max-w-[min(100vw-2rem,16rem)] text-right leading-snug">
                    {copy.reserve}
                  </button>
                )}
                {canMakeOffer && (
                  <button type="button" onClick={() => setShowOfferModal(true)}
                    className="pointer-events-auto py-2.5 px-4 text-xs font-bold btn-primary rounded-lg shadow-lg">
                    {copy.offer}
                  </button>
                )}
              </div>
            )}
            <div className="p-3 md:p-4 space-y-2 max-w-3xl w-full">
            {!listingOpen && !active.deal && (
              <p className="text-xs text-muted-foreground">{copy.unavailable}</p>
            )}
            {openDeal && (
              <div className="p-3 space-y-2 offer-card" role="status">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-foreground">{copy.dealInProgress}</p>
                  <span className="text-xs font-mono text-primary shrink-0">
                    {formatMoney(Number(openDeal.final_price), openDeal.currency, lang)}
                  </span>
                </div>
                {myDealConfirmed && !theirDealConfirmed && (
                  <p className="text-xs text-muted-foreground">
                    {copy.dealWaiting}{" "}
                    <span className="font-semibold text-foreground">{counterpartyForDeal}</span>{" "}
                    {copy.dealWaitingSuffix}
                  </p>
                )}
                {!myDealConfirmed && theirDealConfirmed && (
                  <p className="text-xs text-muted-foreground">{copy.dealYourTurn}</p>
                )}
                {!myDealConfirmed && !theirDealConfirmed && (
                  <p className="text-xs text-muted-foreground">{copy.dealBothConfirmHint}</p>
                )}
                {canConfirmDeal && (
                  <button type="button" disabled={confirmingDeal} onClick={() => void confirmCompletion()}
                    className="w-full py-2 text-xs text-success font-bold"
                    style={{ border: "1px solid color-mix(in srgb, var(--color-success) 40%, transparent)" }}>
                    {copy.complete}
                  </button>
                )}
                {myDealConfirmed && !theirDealConfirmed && (
                  <>
                    <p className="text-[10px] text-muted-foreground font-mono">{copy.youConfirmed}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {isBuyer ? copy.dealStaleHintBuyer : copy.dealStaleHintSeller}{" "}
                      <button
                        type="button"
                        onClick={() => setShowDealSupportReport(true)}
                        title={copy.dealSupportReportHint}
                        className="text-primary font-semibold underline underline-offset-2 hover:opacity-80"
                      >
                        {copy.dealContactSupport}
                      </button>
                      .
                    </p>
                  </>
                )}
                {canCancelDeal && (
                  <button type="button" onClick={() => void cancelDeal()} className="w-full py-2 text-xs btn-danger-outline">
                    {copy.cancelDeal}
                  </button>
                )}
              </div>
            )}
            {active.deal?.status === "completed" && (
              <p className="text-xs font-bold text-success px-1" role="status">{copy.dealCompleted}</p>
            )}
            <div className="flex gap-2">
              <input value={body} onChange={event => setBody(event.target.value)}
                onKeyDown={event => event.key === "Enter" && !event.nativeEvent.isComposing && void sendMessage()}
                aria-label={copy.type} placeholder={copy.type}
                className="flex-1 min-w-0 field-input text-sm" />
              <button disabled={sending || !body.trim() || threadLoading} onClick={() => void sendMessage()} className="btn-primary px-3 text-xs shrink-0">{copy.send}</button>
            </div>
            {active.deal && active.deal.status === "completed" && active.deal.reviewer_has_reviewed !== true && active.deal.counterparty_id && (
              <button
                onClick={() => onLeaveReview({
                  dealId: active.deal!.id,
                  revieweeId: String(active.deal!.counterparty_id),
                  revieweeName: active.deal!.counterparty_name || threadLabel(active),
                })}
                className="w-full py-2 text-xs text-primary"
                style={{ border: "1px solid color-mix(in srgb, var(--color-primary) 40%, transparent)" }}>
                {copy.reviewBanner} {active.deal.counterparty_name || threadLabel(active)} · {copy.leaveReview}
              </button>
            )}
            </div>
          </div>
        </div>
      )}

      </div>
      {showDealSupportReport && active?.deal && (
        <ReportModal
          key={active.deal.id}
          lang={lang}
          isAuthenticated={isAuthenticated}
          onSignIn={onSignIn}
          onClose={() => setShowDealSupportReport(false)}
          defaultReason="other"
          initialDetails={
            lang === "th"
              ? `ดีล #${active.deal.id} — ขอความช่วยเหลือเรื่องดีลที่ยืนยันแล้วฝ่ายเดียว (คู่สนทนา: ${counterpartyForDeal})`
              : `Deal #${active.deal.id} — need help with a partially confirmed deal (counterparty: ${counterpartyForDeal})`
          }
          target={{
            category: "listing",
            listingId: String(active.listing.id),
            label: active.listing.product_name,
          }}
        />
      )}
      {reviewPrompt && (
        <ReviewPromptModal
          lang={lang}
          revieweeName={reviewPrompt.revieweeName}
          onLeaveReview={() => {
            onLeaveReview(reviewPrompt);
            setReviewPrompt(null);
          }}
          onDismiss={() => setReviewPrompt(null)}
        />
      )}
      {showOfferModal && active && (
        <div className="fixed inset-0 z-[90] flex items-end md:items-center justify-center p-0 md:p-4 modal-backdrop"
          onClick={() => !actionLoading && setShowOfferModal(false)}>
          <div className="w-full max-w-sm p-5 md:p-6 panel-card rounded-t-lg md:rounded-lg border-t md:border modal-panel"
            onClick={event => event.stopPropagation()} role="dialog" aria-labelledby="offer-modal-title">
            <h2 id="offer-modal-title" className="font-display text-lg font-bold text-foreground mb-2">{copy.offerModalTitle}</h2>
            <p className="text-sm text-muted-foreground mb-4">{copy.offerModalBody}</p>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5" htmlFor="offer-amount">
              {copy.offerAmountLabel} ({active.listing.currency})
            </label>
            <input id="offer-amount" type="number" min="0" step="0.01" autoFocus value={offerAmount}
              onChange={event => setOfferAmount(event.target.value)}
              onKeyDown={event => event.key === "Enter" && !event.nativeEvent.isComposing && void makeOffer()}
              className="w-full field-input text-sm mb-4" />
            <div className="flex gap-2">
              <button type="button" disabled={actionLoading} onClick={() => setShowOfferModal(false)}
                className="flex-1 py-3 text-sm font-bold chip-btn-outline">
                {copy.cancel}
              </button>
              <button type="button" disabled={actionLoading || !offerAmount.trim()} onClick={() => void makeOffer()}
                className="flex-1 py-3 text-sm font-bold btn-primary">
                {copy.submitOffer}
              </button>
            </div>
          </div>
        </div>
      )}
      {showReserveModal && active && (
        <div className="fixed inset-0 z-[90] flex items-end md:items-center justify-center p-0 md:p-4 modal-backdrop"
          onClick={() => !actionLoading && setShowReserveModal(false)}>
          <div className="w-full max-w-sm p-5 md:p-6 panel-card rounded-t-lg md:rounded-lg border-t md:border modal-panel"
            onClick={event => event.stopPropagation()} role="dialog" aria-labelledby="reserve-modal-title">
            <h2 id="reserve-modal-title" className="font-display text-lg font-bold text-foreground mb-2">{copy.reserveModalTitle}</h2>
            <p className="text-sm text-muted-foreground mb-1">
              {copy.reserveModalBody}{" "}
              <span className="font-semibold text-foreground">{active.buyer.display_name}</span>
            </p>
            <p className="text-sm font-mono text-primary mb-1">
              {formatMoney(Number(active.listing.asking_price), active.listing.currency, lang)}
            </p>
            <p className="text-xs text-muted-foreground mb-5">{copy.reserveModalFoot}</p>
            <div className="flex gap-2">
              <button type="button" disabled={actionLoading} onClick={() => setShowReserveModal(false)}
                className="flex-1 py-3 text-sm font-bold chip-btn-outline">
                {copy.cancel}
              </button>
              <button type="button" disabled={actionLoading} onClick={() => void reserveForBuyer()}
                className="flex-1 py-3 text-sm font-bold btn-primary">
                {copy.confirmReserve}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
