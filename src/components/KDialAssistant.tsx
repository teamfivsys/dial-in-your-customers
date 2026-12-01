import { useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Phone, MapPin, X, Send, Clock, ExternalLink, ShieldCheck } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useListings } from "@/hooks/use-listings";
import { useDirectoryTaxonomy } from "@/hooks/use-directory-taxonomy";
import {
  answerAssistantQuery,
  buildLeadWhatsAppUrl,
  isValidIndianMobile,
  type AssistantAnswer,
} from "@/lib/kdialAssistant";
import { WHATSAPP_URL } from "./landing/WhatsAppCTA";
import "./kdial-assistant.css";

type Msg = {
  id: number;
  role: "user" | "assistant";
  text: string;
  answer?: AssistantAnswer;
};

const MAX_PER_MINUTE = 12;

export default function KDialAssistant() {
  const location = useLocation();
  const { records, loading } = useListings(false);
  const { categories, localities } = useDirectoryTaxonomy(false);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [showLead, setShowLead] = useState(false);
  const [lead, setLead] = useState({ name: "", phone: "", message: "" });
  const [leadError, setLeadError] = useState("");
  const [leadDone, setLeadDone] = useState("");
  const [rateNote, setRateNote] = useState("");
  const idRef = useRef(0);
  const sentAtRef = useRef<number[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const hidden = location.pathname.startsWith("/admin") || location.pathname.startsWith("/pay/");

  const count = records.length;

  useEffect(() => {
    if (hidden) setOpen(false);
  }, [hidden]);

  useEffect(() => {
    if (open && !messages.length) {
      const welcome: AssistantAnswer = {
        kind: "greetings",
        text: `Hello, I'm the KDial assistant. Ask me about a business — for example “Dentist in Kochi” or “How do I list my business?”. I answer only from verified listings.`,
        suggestions: ["Dentist in Kochi", "Plumber in Thrissur", "How do I list my business?"],
      };
      idRef.current += 1;
      setMessages([{ id: idRef.current, role: "assistant", text: welcome.text, answer: welcome }]);
    }
    if (open) inputRef.current?.focus();
  }, [open, messages.length]);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, open, showLead]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const categoryList = useMemo(
    () => categories.map((c) => ({ slug: c.slug, label: c.label })),
    [categories],
  );
  const localityList = useMemo(
    () => localities.map((l) => ({ slug: l.slug, label: l.label, district: l.district })),
    [localities],
  );

  if (hidden) return null;

  const push = (role: Msg["role"], text: string, answer?: AssistantAnswer) => {
    idRef.current += 1;
    setMessages((prev) => [...prev.slice(-30), { id: idRef.current, role, text, answer }]);
  };

  const send = () => {
    const text = input.trim();
    if (!text) return;
    const now = Date.now();
    sentAtRef.current = sentAtRef.current.filter((t) => now - t < 60_000);
    if (sentAtRef.current.length >= MAX_PER_MINUTE) {
      setRateNote("Please wait a minute before sending more messages.");
      return;
    }
    sentAtRef.current.push(now);
    setRateNote("");
    setInput("");
    push("user", text.slice(0, 500));
    if (loading) {
      push("assistant", "Listings are still loading. Please try again in a moment.");
      return;
    }
    const answer = answerAssistantQuery(text.slice(0, 500), records, categoryList, localityList);
    push("assistant", answer.text, answer);
    if (answer.offerLeadForm && answer.kind !== "listings") setShowLead(true);
    else if (answer.offerLeadForm) setShowLead(true);
  };

  const submitLead = (e: React.FormEvent) => {
    e.preventDefault();
    const name = lead.name.trim();
    const phone = lead.phone.trim();
    const message = lead.message.trim();
    if (name.length < 2 || name.length > 120) {
      setLeadError("Please enter your name (2–120 characters).");
      return;
    }
    if (!isValidIndianMobile(phone)) {
      setLeadError("Enter a valid Indian mobile number, like 98765 43210.");
      return;
    }
    if (message.length < 3 || message.length > 500) {
      setLeadError("Please add a short message (3–500 characters).");
      return;
    }
    setLeadError("");
    const url = buildLeadWhatsAppUrl(name, phone, message);
    setLeadDone("WhatsApp is opening with your enquiry ready — tap Send there to finish. Nothing is sent until you tap Send.");
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="kd-assistant">
      {!open && (
        <button
          type="button"
          className="kd-assistant-launcher"
          aria-label="Open KDial assistant"
          aria-expanded="false"
          onClick={() => setOpen(true)}
        >
          <MessageCircle size={24} aria-hidden="true" />
          <span>Ask KDial</span>
        </button>
      )}
      {open && (
        <div
          className="kd-assistant-panel"
          role="dialog"
          aria-modal="false"
          aria-label="KDial assistant"
          ref={panelRef}
        >
          <div className="kd-assistant-head">
            <div>
              <strong>KDial assistant</strong>
              <small>{loading ? "Loading listings…" : `${count} verified listings`}</small>
            </div>
            <button type="button" className="kd-assistant-close" aria-label="Close assistant" onClick={() => setOpen(false)}>
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <div className="kd-assistant-body" ref={scrollRef}>
            {messages.map((m) => (
              <div key={m.id} className={`kd-assistant-msg kd-assistant-msg--${m.role}`}>
                <p>{m.text}</p>
                {m.answer?.listings?.map((l) => (
                  <article key={l.slug} className="kd-assistant-card">
                    <h3>{l.name}</h3>
                    <p className="kd-assistant-card-meta">
                      <MapPin size={13} aria-hidden="true" /> {l.locality}
                      {l.district ? ` · ${l.district}` : ""} · {l.categoryLabel}
                    </p>
                    {l.services.length > 0 && <p className="kd-assistant-card-services">{l.services.slice(0, 4).join(" · ")}</p>}
                    {l.phone ? (
                      <a className="kd-assistant-phone" href={`tel:${l.phone}`} aria-label={`Call ${l.name}`}>
                        <Phone size={14} aria-hidden="true" /> {l.phone}
                      </a>
                    ) : (
                      <p className="kd-assistant-card-note">No phone listed</p>
                    )}
                    <a className="kd-assistant-view" href={l.profilePath}>
                      View business <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  </article>
                ))}
                {m.answer?.offerWhatsApp && (
                  <a className="kd-assistant-wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                    <MessageCircle size={15} aria-hidden="true" /> Talk on WhatsApp
                  </a>
                )}
                {m.answer?.suggestions && (
                  <div className="kd-assistant-chips">
                    {m.answer.suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setInput(s);
                          window.setTimeout(() => inputRef.current?.focus(), 0);
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {showLead && (
              <form className="kd-assistant-lead" onSubmit={submitLead} aria-label="Send an enquiry to KDial">
                <h3>Send an enquiry</h3>
                <p>We&rsquo;ll open WhatsApp with your details ready. Tap Send there to finish.</p>
                <label>
                  Your name
                  <input
                    value={lead.name}
                    onChange={(e) => setLead({ ...lead, name: e.target.value })}
                    maxLength={120}
                    autoComplete="name"
                    placeholder="Your name"
                  />
                </label>
                <label>
                  Mobile number
                  <input
                    value={lead.phone}
                    onChange={(e) => setLead({ ...lead, phone: e.target.value })}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="98765 43210"
                  />
                </label>
                <label>
                  Message
                  <textarea
                    value={lead.message}
                    onChange={(e) => setLead({ ...lead, message: e.target.value })}
                    maxLength={500}
                    rows={3}
                    placeholder="What do you need?"
                  />
                </label>
                {leadError && <p className="kd-assistant-error" role="alert">{leadError}</p>}
                {leadDone && <p className="kd-assistant-done" role="status">{leadDone}</p>}
                <button type="submit" className="kd-assistant-submit">
                  <Send size={15} aria-hidden="true" /> Send via WhatsApp
                </button>
              </form>
            )}
          </div>

          <form
            className="kd-assistant-form"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <label className="kd-assistant-sr" htmlFor="kd-assistant-input">
              Ask about a business
            </label>
            <input
              id="kd-assistant-input"
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Dentist in Kochi…"
              maxLength={500}
              autoComplete="off"
            />
            <button type="submit" aria-label="Send message">
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
          {rateNote && <p className="kd-assistant-rate" role="status">{rateNote}</p>}
          <p className="kd-assistant-foot">
            <ShieldCheck size={12} aria-hidden="true" /> Answers come only from verified listings. Hours or phones are shown only when listed.
            <Clock size={12} aria-hidden="true" className="kd-assistant-foot-clock" />
          </p>
        </div>
      )}
    </div>
  );
}
