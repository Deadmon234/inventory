"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icon";
import {
  ApiError,
  clearSession,
  getAccessToken,
  getServerSessionUser,
  getServerAccessToken,
  getSessionUser,
  requestApi,
  subscribeToSession,
} from "@/lib/api";
import {
  formatNotificationDate,
  type AppNotification,
  type NotificationList,
} from "@/lib/notifications";
import { NotificationDetailDialog } from "@/components/notification-detail-dialog";
import { NotificationLogo } from "@/components/notification-logo";

export function NotificationCenter() {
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
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<NotificationList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedNotification, setSelectedNotification] =
    useState<AppNotification | null>(null);
  const [readError, setReadError] = useState<string | null>(null);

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
      });
    return () => {
      cancelled = true;
    };
  }, [token, open]);

  useEffect(() => {
    if (!open) return;
    function closeOnOutside(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  async function markAllRead() {
    try {
      await requestApi("/api/notifications/read-all", { method: "PATCH" });
      setList((current) =>
        current
          ? {
              unreadCount: 0,
              items: current.items.map((item) => ({
                ...item,
                readAt: item.readAt ?? new Date().toISOString(),
              })),
              nextCursor: current.nextCursor,
            }
          : current,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de marquer les notifications.");
    }
  }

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
              nextCursor: current.nextCursor,
            }
          : current,
      );
      setSelectedNotification((current) =>
        current?.id === item.id ? updated : current,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) clearSession();
      setReadError(
        cause instanceof Error
          ? cause.message
          : "Impossible de marquer la notification comme lue.",
      );
    }
  }

  function openNotification(item: AppNotification) {
    setSelectedNotification(item);
    setReadError(null);
    setOpen(false);
    if (!item.readAt) void markRead(item);
  }

  const unread = list?.unreadCount ?? 0;

  return (
    <div className="notification-center" ref={rootRef}>
      <button
        type="button"
        className="notification-trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <Icon name="bell" size={16} />
        <span>Alertes</span>
        {unread > 0 ? <strong>{unread > 9 ? "9+" : unread}</strong> : null}
      </button>
      {open ? (
        <div className="notification-panel" id={panelId}>
          <div className="notification-panel-head">
            <div>
              <strong>Notifications</strong>
              <span>{unread} non lue{unread > 1 ? "s" : ""}</span>
            </div>
            <button type="button" onClick={() => void markAllRead()} disabled={unread === 0}>
              Tout lire
            </button>
          </div>
          {error ? <p className="notification-error">{error}</p> : null}
          <div className="notification-list">
            {list?.items.slice(0, 8).map((item) => (
              <button
                type="button"
                key={item.id}
                className={item.readAt ? "notification-item" : "notification-item notification-item-unread"}
                onClick={() => openNotification(item)}
              >
                <span className="notification-message-layout">
                  <NotificationLogo />
                  <span className="notification-message-content">
                    <strong>{item.title}</strong>
                    <span>{item.message}</span>
                    <small>{formatNotificationDate(item.createdAt)}</small>
                  </span>
                </span>
              </button>
            ))}
            {list && list.items.length === 0 ? (
              <p className="notification-empty">Aucune notification pour le moment.</p>
            ) : null}
          </div>
          <Link className="notification-all" href="/notifications" onClick={() => setOpen(false)}>
            Voir toutes les notifications
          </Link>
        </div>
      ) : null}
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
