"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { requestApi } from "@/lib/api";

type ForgotPasswordResponse = { message: string };

// Gère l’envoi d’une demande de lien de récupération du compte.
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Envoie l’adresse saisie, puis expose un retour neutre ou une erreur.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    setSubmitting(true);

    try {
      const response = await requestApi<ForgotPasswordResponse>(
        "/api/auth/forgot-password",
        {
          method: "POST",
          body: JSON.stringify({ email }),
        },
      );
      if (!response?.message) {
        throw new Error("Le serveur n’a pas confirmé la demande.");
      }
      setMessage(response.message);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible d’envoyer la demande. Réessayez.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (/* Le formulaire est accessible sans session active. */
    <main className="login-page">
      <section className="login-panel login-recovery-panel">
        <div className="login-panel-top">
          <span className="login-lock">Accès sécurisé</span>
          <Link href="/login">Retour à la connexion</Link>
        </div>
        <div className="login-heading">
          <div className="eyebrow">RÉCUPÉRATION DU COMPTE</div>
          <h2>Mot de passe oublié ?</h2>
          <p>
            Saisissez l’adresse e-mail associée à votre compte. Si un compte
            actif existe, vous recevrez un lien de réinitialisation.
          </p>
        </div>
        <form className="login-form" onSubmit={handleSubmit}>
          <label>
            <span>Adresse e-mail</span>
            <input
              autoComplete="email"
              type="email"
              maxLength={255}
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nom@peex.example"
            />
          </label>
          {error && <p className="login-error" role="alert">{error}</p>}
          {message && <p className="login-success" role="status">{message}</p>}
          <button
            className="primary-button login-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Envoi en cours…" : "Envoyer le lien"}
          </button>
        </form>
        <div className="login-panel-footer">
          <span>© 2026 PEEX Exchange</span>
          <span>Gestion du patrimoine matériel</span>
        </div>
      </section>
    </main>
  );
}
