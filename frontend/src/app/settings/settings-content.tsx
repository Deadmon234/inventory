"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { Icon } from "@/components/icon";
import {
  ApiError,
  getAccessToken,
  getServerAccessToken,
  getServerSessionUser,
  getSessionUser,
  requestApi,
  subscribeToSession,
} from "@/lib/api";

// Forme des paramètres d’organisation renvoyés et acceptés par l’API.
type AppSettings = {
  organizationName: string;
  supportEmail: string;
  currency: "XOF" | "EUR";
  timeZone: "Africa/Abidjan" | "Africa/Lagos";
  notificationsEnabled: boolean;
  maintenanceAlerts: boolean;
};

// Charge les préférences persistées et autorise leur édition aux admins.
export default function SettingsContent() {
  const token = useSyncExternalStore(
    subscribeToSession,
    getAccessToken,
    getServerAccessToken,
  );
  const user = useSyncExternalStore(
    subscribeToSession,
    getSessionUser,
    getServerSessionUser,
  );
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const isAdmin = user?.role === "ADMIN";

  // Charge les paramètres de l’organisation à l’ouverture de la page.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    requestApi<AppSettings>("/api/settings")
      .then((result) => {
        if (!result) throw new Error("L’API n’a pas renvoyé les paramètres.");
        if (!cancelled) {
          setSettings(result);
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(
          cause instanceof ApiError && cause.status === 401
            ? "Votre session a expiré. Reconnectez-vous."
            : cause instanceof Error
              ? cause.message
              : "Impossible de charger les paramètres.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Envoie les valeurs modifiées puis remplace le formulaire par la réponse API.
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings || !isAdmin) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const updated = await requestApi<AppSettings>("/api/settings", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
      if (!updated) throw new Error("L’API n’a pas confirmé l’enregistrement.");
      setSettings(updated);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d’enregistrer les paramètres.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="dashboard-content management-page">
      <section className="welcome-row">
        <div><div className="eyebrow">CONFIGURATION DE LA PLATEFORME</div><h1>Paramètres</h1><p>Configurez les informations partagées de l’organisation.</p></div>
        {isAdmin && <button className="primary-button" type="submit" form="platform-settings-form" disabled={saving || loading || !settings}><Icon name="assignment" size={17} />{saving ? "Enregistrement…" : saved ? "Modifications enregistrées" : "Enregistrer"}</button>}
      </section>
      {error && <div className="inventory-error" role="alert">{error}</div>}
      {!token && <div className="inventory-notice">Connectez-vous pour charger les paramètres.</div>}
      {!isAdmin && token && <div className="inventory-notice">Seul un administrateur peut modifier ces valeurs.</div>}
      <form id="platform-settings-form" onSubmit={saveSettings} aria-busy={loading || saving}>
      <div className="settings-layout">
        {/* Regroupe l’identité de l’organisation, la devise et le fuseau. */}
        <section className="panel settings-panel">
          <div className="settings-section-heading"><div className="settings-section-icon"><Icon name="settings" size={18} /></div><div><h2>Organisation</h2><p>Informations principales affichées dans l’application.</p></div></div>
          <div className="settings-form">
            <label><span>Nom de l’organisation</span><input required maxLength={150} disabled={!isAdmin || loading || saving} value={settings?.organizationName ?? ""} onChange={(event) => setSettings((current) => current ? { ...current, organizationName: event.target.value } : current)} /></label>
            <label><span>Adresse e-mail de support</span><input required type="email" maxLength={255} disabled={!isAdmin || loading || saving} value={settings?.supportEmail ?? ""} onChange={(event) => setSettings((current) => current ? { ...current, supportEmail: event.target.value } : current)} /></label>
            <label><span>Devise</span><select disabled={!isAdmin || loading || saving} value={settings?.currency ?? "XOF"} onChange={(event) => setSettings((current) => current ? { ...current, currency: event.target.value as AppSettings["currency"] } : current)}><option value="XOF">Franc CFA (XOF)</option><option value="EUR">Euro (EUR)</option></select></label>
            <label><span>Fuseau horaire</span><select disabled={!isAdmin || loading || saving} value={settings?.timeZone ?? "Africa/Abidjan"} onChange={(event) => setSettings((current) => current ? { ...current, timeZone: event.target.value as AppSettings["timeZone"] } : current)}><option value="Africa/Abidjan">Afrique / Abidjan</option><option value="Africa/Lagos">Afrique / Lagos</option></select></label>
          </div>
        </section>

        {/* Contrôle les alertes générales et les rappels de maintenance. */}
        <section className="panel settings-panel">
          <div className="settings-section-heading"><div className="settings-section-icon"><Icon name="warning" size={18} /></div><div><h2>Alertes et notifications</h2><p>Choisissez les événements qui doivent attirer votre attention.</p></div></div>
          <div className="settings-switch-list">
            <label className="settings-switch-row"><div><strong>Notifications système</strong><span>Afficher les alertes importantes dans l’application.</span></div><input type="checkbox" disabled={!isAdmin || loading || saving} checked={settings?.notificationsEnabled ?? false} onChange={(event) => setSettings((current) => current ? { ...current, notificationsEnabled: event.target.checked } : current)} /></label>
            <label className="settings-switch-row"><div><strong>Maintenance imminente</strong><span>Recevoir un rappel avant une intervention planifiée.</span></div><input type="checkbox" disabled={!isAdmin || loading || saving} checked={settings?.maintenanceAlerts ?? false} onChange={(event) => setSettings((current) => current ? { ...current, maintenanceAlerts: event.target.checked } : current)} /></label>
          </div>
        </section>
      </div>
      </form>
    </div>
  );
}
