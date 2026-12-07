"use client";

import Link from "next/link";
import { Suspense, use, useState, type FormEvent } from "react";
import { requestApi } from "@/lib/api";

type ResetPasswordSearchParams = {
  searchParams: Promise<{ token?: string | string[] }>;
};

// Attend la résolution des paramètres avant de rendre le formulaire de reset.
export default function ResetPasswordPage({
  searchParams,
}: ResetPasswordSearchParams) {
  return (
    <Suspense
      fallback={
        <main className="login-page">
          <section className="login-panel login-recovery-panel">
            <p className="login-recovery-status" role="status">
              Vérification du lien…
            </p>
          </section>
        </main>
      }
    >
      <ResetPasswordForm searchParams={searchParams} />
    </Suspense>
  );
}

// Extrait le jeton de l’URL, vérifie les saisies et soumet le nouveau mot de passe.
function ResetPasswordForm({ searchParams }: ResetPasswordSearchParams) {
  const search = use(searchParams);
  const token = typeof search.token === "string" ? search.token : "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Refuse un lien ou une confirmation invalide avant d’appeler l’API.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!token) {
      setError("Le lien est invalide. Demandez un nouveau lien de réinitialisation.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await requestApi<{ message: string }>(
        "/api/auth/reset-password",
        {
          method: "POST",
          body: JSON.stringify({ token, password }),
        },
      );
      if (!response?.message) {
        throw new Error("Le serveur n’a pas confirmé la réinitialisation.");
      }
      setCompleted(true);
      setPassword("");
      setConfirmPassword("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible de réinitialiser le mot de passe.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-panel login-recovery-panel">
        <div className="login-panel-top">
          <span className="login-lock">Accès sécurisé</span>
          <Link href="/login">Retour à la connexion</Link>
        </div>
        <div className="login-heading">
          <div className="eyebrow">SÉCURITÉ DU COMPTE</div>
          <h2>Nouveau mot de passe</h2>
          <p>
            Choisissez un mot de passe d’au moins 12 caractères. Le lien reçu
            par e-mail ne peut être utilisé qu’une seule fois.
          </p>
        </div>
        {/* Présente le succès, l’absence de jeton ou le formulaire selon l’état. */}
        {completed ? (
          <div className="login-form">
            <p className="login-success" role="status">
              Votre mot de passe a été réinitialisé. Vous pouvez maintenant
              vous connecter.
            </p>
            <Link className="primary-button login-submit" href="/login">
              Se connecter
            </Link>
          </div>
        ) : !token ? (
          <div className="login-form">
            <p className="login-error" role="alert">
              Le lien est invalide ou incomplet. Demandez-en un nouveau.
            </p>
            <Link className="primary-button login-submit" href="/forgot-password">
              Demander un nouveau lien
            </Link>
          </div>
        ) : (
          <form className="login-form" onSubmit={handleSubmit}>
            <label>
              <span>Nouveau mot de passe</span>
              <input
                autoComplete="new-password"
                type="password"
                minLength={12}
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <label>
              <span>Confirmer le mot de passe</span>
              <input
                autoComplete="new-password"
                type="password"
                minLength={12}
                maxLength={128}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </label>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button
              className="primary-button login-submit"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Enregistrement…" : "Réinitialiser"}
            </button>
          </form>
        )}
        {!completed && token && (
          <div className="login-recovery-link">
            <Link href="/forgot-password">Demander un nouveau lien</Link>
          </div>
        )}
        <div className="login-panel-footer">
          <span>© 2026 PEEX Exchange</span>
          <span>Gestion du patrimoine matériel</span>
        </div>
      </section>
    </main>
  );
}
