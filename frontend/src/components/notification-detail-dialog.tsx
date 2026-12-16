"use client";

import Link from "next/link";
import { ModalDialog } from "@/components/modal-dialog";
import { NotificationLogo } from "@/components/notification-logo";
import {
  formatNotificationDate,
  type AppNotification,
} from "@/lib/notifications";

type NotificationAction = {
  href: string;
  label: string;
  description: string;
};

function getNotificationAction(
  item: AppNotification,
  canAccessMaintenance: boolean,
): NotificationAction | null {
  if (item.entityType === "INCIDENT") {
    return {
      href: "/incidents",
      label: "Accéder aux incidents",
      description: "Consultez et traitez cet incident dans le module Incidents.",
    };
  }
  if (item.entityType === "MAINTENANCE" && canAccessMaintenance) {
    return {
      href: "/maintenance",
      label: "Accéder aux maintenances",
      description:
        "Consultez et mettez à jour cette intervention dans le module Maintenance.",
    };
  }
  return null;
}

export function NotificationDetailDialog({
  item,
  canAccessMaintenance,
  error,
  onClose,
  onMarkRead,
}: {
  item: AppNotification;
  canAccessMaintenance: boolean;
  error: string | null;
  onClose: () => void;
  onMarkRead: (item: AppNotification) => void;
}) {
  const action = getNotificationAction(item, canAccessMaintenance);

  return (
    <ModalDialog
      labelledBy="notification-detail-title"
      onClose={onClose}
      className="inventory-dialog notification-detail-dialog"
    >
      <div className="inventory-dialog-form">
        <header className="inventory-dialog-header">
          <div>
            <span className="eyebrow">DÉTAIL DE LA NOTIFICATION</span>
            <h2 id="notification-detail-title">{item.title}</h2>
            <p>{formatNotificationDate(item.createdAt)}</p>
          </div>
          <button
            type="button"
            className="inventory-dialog-close"
            onClick={onClose}
            aria-label="Fermer la notification"
          >
            ×
          </button>
        </header>
        <div className="inventory-dialog-body notification-detail-body">
          <section className="notification-detail-message">
            <div className="notification-detail-message-heading">
              <NotificationLogo />
              <h3>Message</h3>
            </div>
            <p>{item.message}</p>
          </section>
          <p className="notification-detail-status" role="status">
            {item.readAt ? "Cette notification est lue." : "Notification non lue."}
          </p>
          {action ? (
            <section className="notification-detail-action">
              <p>{action.description}</p>
              <Link
                href={action.href}
                className="primary-button"
                onClick={onClose}
              >
                {action.label}
              </Link>
            </section>
          ) : item.entityType === "MAINTENANCE" ? (
            <p className="notification-detail-access">
              Votre rôle ne permet pas d’accéder au module Maintenance.
              Contactez un administrateur ou le technicien responsable.
            </p>
          ) : null}
          {error ? (
            <p className="inventory-dialog-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        <footer className="inventory-dialog-footer">
          <button
            type="button"
            className="inventory-dialog-cancel"
            onClick={onClose}
          >
            Fermer
          </button>
          <button
            type="button"
            className="inventory-confirm-button"
            disabled={Boolean(item.readAt)}
            onClick={() => onMarkRead(item)}
          >
            Marquer comme lu
          </button>
        </footer>
      </div>
    </ModalDialog>
  );
}
