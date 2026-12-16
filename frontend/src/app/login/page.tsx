"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
// import Script from "next/script";
import { useState } from "react";
import type { FormEvent } from "react";
import { ApiError, requestApi, saveSession } from "@/lib/api";
import type { LoginResponse } from "@/lib/api";
import { Icon } from "@/components/icon";
import { defaultPathForRole } from "@/lib/permissions";

/*
type GoogleCredentialResponse = { credential?: string };

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: {
              theme: "outline";
              size: "large";
              text: "continue_with";
              shape: "rectangular";
              width: number;
            },
          ) => void;
        };
      };
    };
  }
}
*/

// Authentifie l’utilisateur puis l’oriente vers la première page autorisée.
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  /*
  const handleGoogleCredential = ...
  useEffect(() => { ... });
  */

  // Valide la réponse API, mémorise la session et affiche les erreurs utiles.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const session = await requestApi<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!session?.accessToken || !session.user) {
        throw new Error("La réponse de connexion est incomplète.");
      }
      saveSession(session);
      router.replace(defaultPathForRole(session.user.role));
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.status === 401
          ? "Adresse e-mail ou mot de passe incorrect."
          : cause instanceof Error
            ? cause.message
            : "La connexion a échoué. Réessayez.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-layout">
        {/* Présentation de PEEX Inventory et aperçu visuel du parc. */}
        <section className="login-showcase" aria-label="Présentation de PEEX Inventory">
          <Link className="login-brand" href="/" aria-label="PEEX Inventory, accueil">
            <Image
              src="/Logo PeeX Inventory moderne.png"
              width={150}
              height={100}
              alt="PEEX Inventory"
              priority
            />
          </Link>
          <div className="login-showcase-copy">
            <span className="login-kicker"><i /> GESTION INTELLIGENTE DU PARC</span>
            <h1>Tout votre matériel.<br /><em>Parfaitement suivi.</em></h1>
            <p>Une vision claire de vos équipements, de leurs affectations et de leur état, réunie dans un seul espace.</p>
            <div className="login-benefits">
              <span><i>✓</i> Inventaire centralisé</span>
              <span><i>✓</i> Suivi des affectations</span>
              <span><i>✓</i> Maintenance maîtrisée</span>
            </div>
          </div>
          <div className="login-visual" aria-hidden="true">
            <div className="login-visual-header">
              <span><i /> Vue du parc</span>
              <b>AUJOURD’HUI</b>
            </div>
            <div className="login-visual-stats">
              <div><span>Équipements suivis</span><strong>Suivi centralisé</strong></div>
              <div className="login-visual-icon"><Icon name="box" size={20} /></div>
            </div>
            <div className="login-visual-bars">
              <i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
            </div>
            <div className="login-visual-caption"><span><i /> Disponible</span><span><i /> Affecté</span><span><i /> Maintenance</span></div>
          </div>
          <div className="login-showcase-footer">
            <span>PEEX EXCHANGE</span>
            <span>Le bon matériel, au bon endroit.</span>
          </div>
        </section>

        {/* Formulaire de connexion et accès à la récupération du mot de passe. */}
        <section className="login-panel">
          <div className="login-panel-top">
            <span className="login-lock"><Icon name="assignment" size={15} /> Accès sécurisé</span>
            <span>Compte attribué par l’administrateur</span>
          </div>
          <div className="login-heading">
            <div className="eyebrow">PEEX INVENTORY</div>
            <h2>Ouvrir la plateforme.</h2>
            <p>Identifiez-vous pour suivre le matériel, les affectations et les interventions de l’entreprise.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <label>
              <span>Adresse e-mail</span>
              <input
                autoComplete="username"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nom@peex.example"
                required
              />
            </label>
            <label>
              <span>Mot de passe</span>
              <div className="login-password-wrap">
                <input
                  autoComplete="current-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Saisissez votre mot de passe"
                  required
                />
                <button
                  className="login-password-toggle"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                  {showPassword ? "Masquer" : "Afficher"}
                </button>
              </div>
            </label>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="primary-button login-submit" type="submit" disabled={submitting}>
              {submitting ? "Connexion en cours…" : "Se connecter"}
              {!submitting && <Icon name="arrow" size={17} />}
            </button>
          </form>

          <div className="login-recovery-link">
            <Link href="/forgot-password">Mot de passe oublié ?</Link>
          </div>

          {/* Connexion avec Google désactivée. */}

          <div className="login-security-note">
            <span className="login-security-icon"><Icon name="assignment" size={15} /></span>
            <p>Votre session reste active dans cet onglet et se ferme automatiquement lorsque vous le quittez.</p>
          </div>

          <div className="login-panel-footer">
            <span>© 2026 PEEX Exchange</span>
            <span>Gestion du patrimoine matériel</span>
          </div>
        </section>
      </div>
    </main>
  );
}
