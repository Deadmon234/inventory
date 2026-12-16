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
  type NotificationAction,
  type AppNotification,
  type NotificationList,
  type NotificationView,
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
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [view, setView] = useState<NotificationView>("active");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busyAction, setBusyAction] = useState(false);
  const [selectedNotification, setSelectedNotification] =
    useState<AppNotification | null>(null);

  // Récupère la liste du compte connecté et ignore les réponses après démontage.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    requestApi<NotificationList>(`/api/notifications?view=${view}`)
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
  }, [token, view]);

  const items = list?.items ?? [];
  const selectedSet = new Set(selectedIds);
  const selectedItems = items.filter((item) => selectedSet.has(item.id));
  const allItemsSelected =
    items.length > 0 && items.every((item) => selectedSet.has(item.id));

  function togglePageSelection() {
    if (allItemsSelected) {
      const pageIds = new Set(items.map((item) => item.id));
      setSelectedIds((current) => current.filter((id) => !pageIds.has(id)));
      return;
    }
    const next = new Set([...selectedIds, ...items.map((item) => item.id)]);
    if (next.size > 100) {
      setError("Vous pouvez sélectionner au maximum 100 notifications à la fois.");
      return;
    }
    setError(null);
    setSelectedIds([...next]);
  }

  async function applyAction(action: NotificationAction, ids = selectedIds) {
    if (ids.length === 0 || busyAction) return;
    if (
      action === "delete" &&
      !window.confirm(
        `Supprimer ${ids.length} notification${ids.length > 1 ? "s" : ""} ?`,
      )
    ) {
      return;
    }
    setBusyAction(true);
    setError(null);
    try {
      const result = await requestApi<{ updatedCount: number }>(
        "/api/notifications/bulk",
        {
          method: "PATCH",
          body: JSON.stringify({ action, ids }),
        },
      );
      if (!result) {
        throw new Error("L’API n’a pas confirmé l’action sur les notifications.");
      }
      if (result.updatedCount === 0) {
        setSelectedIds([]);
        setError("Aucune notification sélectionnée n’a pu être modifiée.");
        return;
      }

      const changedIds = new Set(ids);
      setList((current) => {
        if (!current) return current;
        const changed = current.items.filter((item) => changedIds.has(item.id));
        const unreadToRemove =
          action === "archive" || action === "delete"
            ? changed.filter((item) => !item.readAt && !item.archivedAt).length
            : 0;
        const unreadToRestore =
          action === "restore"
            ? changed.filter((item) => !item.readAt && item.archivedAt).length
            : 0;

        return {
          ...current,
          unreadCount: Math.max(
            0,
            current.unreadCount - unreadToRemove + unreadToRestore,
          ),
          items: current.items.flatMap((item) => {
            if (!changedIds.has(item.id)) return [item];
            if (
              action === "archive" ||
              action === "restore" ||
              action === "delete" ||
              (action === "unfavorite" && view === "favorites")
            ) {
              return [];
            }
            if (action === "favorite") return [{ ...item, isFavorite: true }];
            if (action === "unfavorite") return [{ ...item, isFavorite: false }];
            return [item];
          }),
        };
      });
      setSelectedIds([]);
    } catch (cause: unknown) {
      if (cause instanceof ApiError && cause.status === 401) clearSession();
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible de modifier les notifications.",
      );
    } finally {
      setBusyAction(false);
    }
  }

  async function loadMore() {
    if (!list?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError(null);
    try {
      const result = await requestApi<NotificationList>(
        `/api/notifications?view=${view}&cursor=${list.nextCursor}`,
      );
      if (!result) {
        throw new Error("L’API n’a pas renvoyé la suite des notifications.");
      }
      setList((current) =>
        current
          ? {
              items: [...current.items, ...result.items],
              unreadCount: result.unreadCount,
              nextCursor: result.nextCursor,
            }
          : result,
      );
    } catch (cause: unknown) {
      if (cause instanceof ApiError && cause.status === 401) clearSession();
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible de charger la suite des notifications.",
      );
    } finally {
      setLoadingMore(false);
    }
  }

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
              unreadCount: Math.max(
                0,
                current.unreadCount - (item.archivedAt ? 0 : 1),
              ),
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
      const result = await requestApi<{ updatedCount: number }>(
        "/api/notifications/read-all",
        { method: "PATCH" },
      );
      if (!result) {
        throw new Error("L’API n’a pas confirmé la lecture des notifications.");
      }
      const readAt = new Date().toISOString();
      setList((current) =>
        current
          ? {
              unreadCount: 0,
              items: current.items.map((item) => ({
                ...item,
                readAt: item.readAt ?? readAt,
              })),
              nextCursor: current.nextCursor,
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
      <section className="welcome-row">
        <div>
          <div className="eyebrow">SUIVI OPÉRATIONNEL</div>
          <h1>Notifications</h1>
          <p>Incidents, interventions et rappels de maintenance qui vous concernent.</p>
        </div>
        {view !== "archived" ? (
          <button
            type="button"
            className="secondary-button"
            onClick={() => void markAllRead()}
            disabled={!list || list.unreadCount === 0}
          >
            Tout marquer comme lu
          </button>
        ) : null}
      </section>
      {error ? <div className="inventory-error" role="alert">{error}</div> : null}
      <nav className="notification-views" aria-label="Filtres des notifications">
        {(
          [
            ["active", "Toutes"],
            ["favorites", "Favoris"],
            ["archived", "Archives"],
          ] as const
        ).map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={view === value ? "notification-view-active" : ""}
            aria-pressed={view === value}
            onClick={() => {
              if (value === view) return;
              setSelectedIds([]);
              setList(null);
              setLoading(true);
              setView(value);
            }}
            disabled={loadingMore || busyAction}
          >
            {label}
          </button>
        ))}
      </nav>
      <section className="panel notification-page-list">
        <div className="notification-selection-bar">
          <label>
            <input
              type="checkbox"
              checked={allItemsSelected}
              onChange={togglePageSelection}
              disabled={items.length === 0 || busyAction}
            />
            Sélectionner la page affichée
          </label>
          {selectedIds.length > 0 ? (
            <div className="notification-bulk-actions">
              <span>{selectedIds.length} sélectionnée{selectedIds.length > 1 ? "s" : ""}</span>
              <button
                type="button"
                onClick={() =>
                  void applyAction(view === "archived" ? "restore" : "archive")
                }
                disabled={busyAction}
              >
                {view === "archived" ? "Désarchiver" : "Archiver"}
              </button>
              <button
                type="button"
                onClick={() =>
                  void applyAction(
                    selectedItems.every((item) => item.isFavorite)
                      ? "unfavorite"
                      : "favorite",
                  )
                }
                disabled={busyAction}
              >
                {selectedItems.length > 0 &&
                selectedItems.every((item) => item.isFavorite)
                  ? "Retirer des favoris"
                  : "Ajouter aux favoris"}
              </button>
              <button
                type="button"
                className="notification-delete-action"
                onClick={() => void applyAction("delete")}
                disabled={busyAction}
              >
                Supprimer
              </button>
            </div>
          ) : null}
        </div>
        {token && loading ? <p className="management-empty">Chargement…</p> : null}
        {items.map((item) => (
          <article
            className={[
              "notification-row",
              !item.readAt ? "notification-row-unread" : "",
              item.isFavorite ? "notification-row-favorite" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            key={item.id}
          >
            <div className="notification-row-main">
              <input
                type="checkbox"
                checked={selectedSet.has(item.id)}
                onChange={() => {
                  if (selectedSet.has(item.id)) {
                    setSelectedIds((current) =>
                      current.filter((id) => id !== item.id),
                    );
                  } else if (selectedIds.length >= 100) {
                    setError("Vous pouvez sélectionner au maximum 100 notifications à la fois.");
                  } else {
                    setError(null);
                    setSelectedIds((current) => [...current, item.id]);
                  }
                }}
                aria-label={`Sélectionner : ${item.title}`}
                disabled={busyAction}
              />
              <div className="notification-row-content">
                <NotificationLogo />
                <div className="notification-row-copy">
                  <strong>{item.title}</strong>
                  <p>{item.message}</p>
                  <small>{formatNotificationDate(item.createdAt)}</small>
                  {item.archivedAt ? <small>Archivée</small> : null}
                </div>
              </div>
            </div>
            <div className="notification-row-actions">
              <button type="button" onClick={() => openNotification(item)}>
                Ouvrir
              </button>
              <button
                type="button"
                aria-pressed={item.isFavorite}
                aria-label={
                  item.isFavorite
                    ? "Retirer des favoris"
                    : "Ajouter aux favoris"
                }
                onClick={() =>
                  void applyAction(
                    item.isFavorite ? "unfavorite" : "favorite",
                    [item.id],
                  )
                }
                disabled={busyAction}
              >
                {item.isFavorite ? "★ Favori" : "☆ Favori"}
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
        {!loading && items.length === 0 ? (
          <p className="management-empty">
            {view === "archived"
              ? "Aucune notification archivée."
              : view === "favorites"
                ? "Aucune notification favorite."
                : "Aucune notification pour le moment."}
          </p>
        ) : null}
        {list?.nextCursor ? (
          <button
            type="button"
            className="secondary-button notification-load-more"
            onClick={() => void loadMore()}
            disabled={loadingMore}
          >
            {loadingMore ? "Chargement…" : "Charger plus de notifications"}
          </button>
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
