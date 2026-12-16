"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { NotificationDetailDialog } from "@/components/notification-detail-dialog";
import { NotificationLogo } from "@/components/notification-logo";
import {
  ApiError,
  clearSession,
  getAccessToken,
  getServerAccessToken,
  getServerSessionUser,
  getSessionUser,
  requestApi,
  subscribeToSession,
} from "@/lib/api";
import {
  formatNotificationDate,
  type AppNotification,
  type NotificationList,
} from "@/lib/notifications";

// Charge les notifications du compte et gère leur consultation/lecture.
export default function NotificationsContent() {
  const token = useSyncExternalStore(
    subscribeToSession,
    getAccessToken,
    getServerAccessToken,
  );
  const sessionUser = useSyncExternalStore(
    subscribeToSession,
    getSessionUser,
    getServerSessionUser,
  );
  const [list, setList] = useState<NotificationList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [selectedNotification, setSelectedNotification] =
    useState<AppNotification | null>(null);

  // Récupère la liste du compte connecté et ignore les réponses après démontage.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    requestApi<NotificationList>("/api/notifications")
      .then((result) => {
        if (!result) throw new Error("L’API n’a pas renvoyé les notifications.");
        if (!cancelled) setList(result);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        if (cause instanceof ApiError && cause.status === 401) clearSession();
        setError(
          cause instanceof Error
            ? cause.message
            : "Impossible de charger les notifications.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Marque un élément comme lu et synchronise la liste et la fenêtre de détail.
  async function markRead(item: AppNotification) {
    if (item.readAt) return;
    setReadError(null);
    try {
      const updated = await requestApi<AppNotification>(
        `/api/notifications/${item.id}/read`,
        { method: "PATCH" },
      );
      if (!updated) {
        throw new Error("L’API n’a pas confirmé la lecture de la notification.");
      }
      setList((current) =>
        current
          ? {
              unreadCount: Math.max(0, current.unreadCount - 1),
              items: current.items.map((entry) =>
                entry.id === item.id ? updated : entry,
              ),
            }
          : current,
      );
      setSelectedNotification((current) =>
        current?.id === item.id ? updated : current,
      );
    } catch (cause: unknown) {
      if (cause instanceof ApiError && cause.status === 401) clearSession();
      setReadError(
        cause instanceof Error
          ? cause.message
          : "Impossible de marquer la notification comme lue.",
      );
    }
  }

  // Ouvre le détail et déclenche la lecture si l’élément est encore non lu.
  function openNotification(item: AppNotification) {
    setSelectedNotification(item);
    setReadError(null);
    if (!item.readAt) void markRead(item);
  }

  // Marque toute la liste comme lue et met à jour son compteur local.
  async function markAllRead() {
    try {
      await requestApi("/api/notifications/read-all", { method: "PATCH" });
      const readAt = new Date().toISOString();
      setList((current) =>
        current
          ? {
              unreadCount: 0,
              items: current.items.map((item) => ({
                ...item,
                readAt: item.readAt ?? readAt,
              })),
            }
          : current,
      );
    } catch (cause: unknown) {
      if (cause instanceof ApiError && cause.status === 401) clearSession();
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible de marquer les notifications comme lues.",
      );
    }
  }

  return (
    <div className="dashboard-content management-page">
      {/* En-tête et action globale de lecture. */}
      <section className="welcome-row">
        <div>
          <div className="eyebrow">SUIVI OPÉRATIONNEL</div>
          <h1>Notifications</h1>
          <p>Incidents, interventions et rappels de maintenance qui vous concernent.</p>
        </div>
        <button
          type="button"
          className="secondary-button"
          onClick={() => void markAllRead()}
          disabled={!list || list.unreadCount === 0}
        >
          Tout marquer comme lu
        </button>
      </section>
      {error ? <div className="inventory-error" role="alert">{error}</div> : null}
      {/* Liste des messages, avec ouverture du détail et action par élément. */}
      <section className="panel notification-page-list">
        {token && loading ? <p className="management-empty">Chargement…</p> : null}
        {list?.items.map((item) => (
          <article
            className={item.readAt ? "notification-row" : "notification-row notification-row-unread"}
            key={item.id}
          >
            <div className="notification-row-content">
              <NotificationLogo />
              <div className="notification-row-copy">
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <small>{formatNotificationDate(item.createdAt)}</small>
              </div>
            </div>
            <div className="notification-row-actions">
              <button type="button" onClick={() => openNotification(item)}>
                Ouvrir
              </button>
              <button
                type="button"
                onClick={() => void markRead(item)}
                disabled={Boolean(item.readAt)}
              >
                {item.readAt ? "Lu" : "Marquer lu"}
              </button>
            </div>
          </article>
        ))}
        {!loading && list?.items.length === 0 ? (
          <p className="management-empty">Aucune notification pour le moment.</p>
        ) : null}
      </section>
      {selectedNotification ? (
        <NotificationDetailDialog
          item={selectedNotification}
          canAccessMaintenance={["ADMIN", "TECHNICIEN"].includes(
            sessionUser?.role ?? "",
          )}
          error={readError}
          onClose={() => setSelectedNotification(null)}
          onMarkRead={(item) => void markRead(item)}
        />
      ) : null}
    </div>
  );
}
