"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ApiError,
  clearSession,
  getAccessToken,
  getServerAccessToken,
  requestApi,
  subscribeToSession,
} from "@/lib/api";
import {
  formatNotificationDate,
  notificationHref,
  type AppNotification,
  type NotificationList,
} from "@/lib/notifications";

export default function NotificationsContent() {
  const token = useSyncExternalStore(
    subscribeToSession,
    getAccessToken,
    getServerAccessToken,
  );
  const [list, setList] = useState<NotificationList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  async function markRead(item: AppNotification) {
    if (item.readAt) return;
    const updated = await requestApi<AppNotification>(
      `/api/notifications/${item.id}/read`,
      { method: "PATCH" },
    );
    if (!updated) return;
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
  }

  async function markAllRead() {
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
  }

  return (
    <div className="dashboard-content management-page">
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
      <section className="panel notification-page-list">
        {token && loading ? <p className="management-empty">Chargement…</p> : null}
        {list?.items.map((item) => (
          <article
            className={item.readAt ? "notification-row" : "notification-row notification-row-unread"}
            key={item.id}
          >
            <div>
              <strong>{item.title}</strong>
              <p>{item.message}</p>
              <small>{formatNotificationDate(item.createdAt)}</small>
            </div>
            <div className="notification-row-actions">
              <Link href={notificationHref(item)}>Ouvrir</Link>
              {!item.readAt ? (
                <button type="button" onClick={() => void markRead(item)}>
                  Marquer lu
                </button>
              ) : (
                <span>Lu</span>
              )}
            </div>
          </article>
        ))}
        {!loading && list?.items.length === 0 ? (
          <p className="management-empty">Aucune notification pour le moment.</p>
        ) : null}
      </section>
    </div>
  );
}
