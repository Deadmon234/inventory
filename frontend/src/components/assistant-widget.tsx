"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { requestApi } from "@/lib/api";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatResponse = {
  answer: string;
};

const initialMessage: ChatMessage = {
  role: "assistant",
  content:
    "Bonjour ! Je peux vous guider dans l’utilisation de PEEX Inventory. Que souhaitez-vous faire ?",
};

const suggestions = [
  "Comment déclarer une panne ?",
  "Qui peut gérer la maintenance ?",
  "Qui peut consulter les rapports ?",
];

export function AssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ block: "end" });
    }
  }, [isOpen, isSending, messages]);

  async function sendMessage(rawMessage: string) {
    const text = rawMessage.trim();
    if (!text || isSending) return;

    const history = messages
      .slice(1)
      .slice(-10)
      .map(({ role, content }) => ({ role, content }));
    setMessages((current) => [...current, { role: "user", content: text }]);
    setMessage("");
    setError(null);
    setIsSending(true);

    try {
      const result = await requestApi<ChatResponse>("/api/assistant/chat", {
        method: "POST",
        body: JSON.stringify({ message: text, history }),
      });
      if (!result || typeof result.answer !== "string" || !result.answer.trim()) {
        throw new Error("L’assistant n’a pas renvoyé de réponse.");
      }
      setMessages((current) => [
        ...current,
        { role: "assistant", content: result.answer.trim() },
      ]);
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible de joindre l’assistant. Réessayez.",
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="assistant-widget">
      {isOpen ? (
        <section
          className="assistant-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="assistant-panel-title"
        >
          <header className="assistant-panel-header">
            <div>
              <span className="assistant-eyebrow">ASSISTANCE PEEX</span>
              <h2 id="assistant-panel-title">Assistant</h2>
            </div>
            <div className="assistant-header-actions">
              <Link href="/help" className="assistant-guide-link">
                Guide
              </Link>
              <button
                type="button"
                className="assistant-close"
                aria-label="Fermer l’assistant"
                onClick={() => setIsOpen(false)}
              >
                ×
              </button>
            </div>
          </header>

          <div className="assistant-messages" role="log" aria-live="polite">
            {messages.map((item, index) => (
              <p
                className={`assistant-message assistant-message-${item.role}`}
                key={`${item.role}-${index}`}
              >
                {item.content}
              </p>
            ))}
            {messages.length === 1 ? (
              <div className="assistant-suggestions" aria-label="Questions suggérées">
                {suggestions.map((suggestion) => (
                  <button
                    className="assistant-suggestion"
                    disabled={isSending}
                    key={suggestion}
                    onClick={() => void sendMessage(suggestion)}
                    type="button"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
            {isSending ? (
              <p className="assistant-message assistant-message-assistant" role="status">
                Je prépare une réponse…
              </p>
            ) : null}
            <div ref={messagesEndRef} />
          </div>

          <p className="assistant-privacy">
            Messages transmis à OpenAI : évitez les informations confidentielles.
            PEEX n’enregistre pas les échanges côté serveur.
          </p>

          <form
            className="assistant-form"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage(message);
            }}
          >
            <textarea
              aria-label="Votre question à l’assistant"
              maxLength={2000}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void sendMessage(message);
                }
              }}
              placeholder="Écrivez votre question…"
              rows={2}
              value={message}
            />
            <button type="submit" disabled={isSending || !message.trim()}>
              {isSending ? "…" : "Envoyer"}
            </button>
          </form>

          {error ? (
            <p className="assistant-error" role="alert">
              {error}
            </p>
          ) : null}
        </section>
      ) : null}

      <button
        type="button"
        className="assistant-toggle"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Fermer l’assistant PEEX" : "Ouvrir l’assistant PEEX"}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="assistant-toggle-mark" aria-hidden="true">
          IA
        </span>
        <span>{isOpen ? "Fermer" : "Besoin d’aide ?"}</span>
      </button>
    </div>
  );
}
