"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  getServerSessionUser,
  getSessionUser,
  subscribeToSession,
} from "@/lib/api";

const roleLabels: Record<string, string> = {
  ADMIN: "Administrateur",
  RESPONSABLE: "Responsable",
  SUPERVISEUR: "Superviseur",
  AGENT: "Agent",
  TECHNICIEN: "Technicien",
};

export function WorkspaceUserIdentity({
  variant,
}: {
  variant: "sidebar" | "topbar";
}) {
  const sessionUser = useSyncExternalStore(
    subscribeToSession,
    getSessionUser,
    getServerSessionUser,
  );
  const displayName = sessionUser?.email ?? "Non connecté";
  const roleLabel = sessionUser
    ? (roleLabels[sessionUser.role] ?? "Utilisateur")
    : "Non connecté";
  const avatarInitials =
    sessionUser?.email.split("@")[0].slice(0, 2).toUpperCase() ?? "—";

  if (variant === "topbar") {
    return (
      <div className="topbar-avatar" aria-label={roleLabel}>
        {avatarInitials}
      </div>
    );
  }

  return (
    <Link
      className="sidebar-profile"
      href="/profile"
      aria-label="Ouvrir mon profil"
    >
      <div className="profile-avatar">{avatarInitials}</div>
      <div className="profile-copy">
        <strong>{displayName}</strong>
        <span>{roleLabel}</span>
      </div>
      <span className="profile-menu" aria-hidden="true">
        ···
      </span>
    </Link>
  );
}
