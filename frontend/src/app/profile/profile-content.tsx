"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { ApiError, clearSession, getServerSessionUser, getSessionUser, requestApi, subscribeToSession } from "@/lib/api";
import { Icon } from "@/components/icon";

// Affiche les informations de session et permet de fermer proprement le compte.
export default function ProfileContent() {
  const router = useRouter();
  const user = useSyncExternalStore(
    subscribeToSession,
    getSessionUser,
    getServerSessionUser,
  );
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Révoque la session côté API avant de supprimer ses données côté client.
  async function logout() {
    setLoggingOut(true);
    setError(null);
    try {
      await requestApi<void>("/api/auth/logout", { method: "POST" });
      clearSession();
      router.replace("/login");
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        clearSession();
        router.replace("/login");
      } else {
        setError(cause instanceof Error ? cause.message : "La déconnexion a échoué.");
      }
    } finally {
      setLoggingOut(false);
    }
  }

  // Sans session, dirige l’utilisateur vers la page de connexion.
  if (!user) {
    return (
      <div className="dashboard-content management-page">
        <section className="welcome-row"><div><div className="eyebrow">COMPTE UTILISATEUR</div><h1>Mon profil</h1><p>Connectez-vous pour consulter votre compte.</p></div></section>
        <Link className="primary-button" href="/login">Se connecter <Icon name="arrow" size={16} /></Link>
      </div>
    );
  }

  const displayName = user.email.split("@")[0].replace(/[._-]+/g, " ");
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";
  const isAdministrator = user.role === "ADMIN";

  return (
    <div className="dashboard-content management-page">
      <section className="welcome-row"><div><div className="eyebrow">COMPTE UTILISATEUR</div><h1>Mon profil</h1><p>Consultez vos informations et les droits associés à votre compte.</p></div></section>
      <div className="profile-layout">
        {/* Résume l’identité et les droits associés au rôle. */}
        <aside className="panel profile-summary">
          <div className="profile-summary-avatar">{initials}</div>
          <h2>{displayName}</h2>
          <p>{user.email}</p>
          <span className={`role-pill role-${user.role.toLowerCase()}`}>{user.role}</span>
          <div className="profile-access"><Icon name="assignment" size={17} /><div><strong>{isAdministrator ? "Accès complet" : `Rôle ${user.role}`}</strong><span>{isAdministrator ? "Toutes les fonctions métier" : "Permissions selon votre rôle"}</span></div></div>
        </aside>
        {/* Présente les données issues de la session en lecture seule. */}
        <section className="panel settings-panel profile-details">
          <div className="settings-section-heading"><div className="settings-section-icon"><Icon name="users" size={18} /></div><div><h2>Informations du compte</h2><p>Les données affichées proviennent de votre session.</p></div></div>
          <div className="settings-form">
            <label><span>Identifiant</span><input value={user.id} readOnly /></label>
            <label><span>Adresse e-mail</span><input type="email" value={user.email} readOnly /></label>
            <label><span>Rôle</span><input value={user.role} readOnly /></label>
            <label><span>Statut du compte</span><input value="Actif" readOnly /></label>
          </div>
          {error && <p className="login-error" role="alert">{error}</p>}
          <div className="profile-actions"><button className="primary-button" type="button" onClick={logout} disabled={loggingOut}><Icon name="arrow" size={17} />{loggingOut ? "Déconnexion…" : "Se déconnecter"}</button></div>
        </section>
      </div>
    </div>
  );
}
