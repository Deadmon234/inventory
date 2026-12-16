"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { useState, useSyncExternalStore } from "react";
import { GuestAccess } from "./guest-access";
import { AssistantWidget } from "./assistant-widget";
import { Icon, type IconName } from "./icon";
import { NotificationCenter } from "./notification-center";
import { WorkspaceUserIdentity } from "./workspace-user-identity";
import {
  canAccessSection,
  defaultPathForRole,
  type WorkspaceSection,
} from "@/lib/permissions";
import {
  getServerSessionUser,
  getSessionUser,
  subscribeToSession,
} from "@/lib/api";

const navigation: {
  key: WorkspaceSection;
  name: string;
  href: string;
  icon: IconName;
}[] = [
  { key: "dashboard", name: "Tableau de bord", href: "/", icon: "grid" },
  { key: "reports", name: "Rapports", href: "/reports", icon: "chart" },
  { key: "inventory", name: "Inventaire", href: "/inventory", icon: "box" },
  { key: "assignments", name: "Affectations", href: "/assignments", icon: "assignment" },
  { key: "incidents", name: "Incidents", href: "/incidents", icon: "warning" },
  { key: "maintenance", name: "Maintenance", href: "/maintenance", icon: "tools" },
  { key: "trash", name: "Corbeille", href: "/trash", icon: "box" },
];

const managementNavigation: {
  key: WorkspaceSection;
  name: string;
  href: string;
  icon: IconName;
}[] = [
  { key: "team", name: "Utilisateurs", href: "/team", icon: "users" },
  { key: "references", name: "Références", href: "/references", icon: "box" },
  { key: "settings", name: "Paramètres", href: "/settings", icon: "settings" },
];

const sectionTitles: Record<WorkspaceSection, string> = {
  dashboard: "Vue d’ensemble",
  inventory: "Inventaire",
  assignments: "Affectations",
  incidents: "Incidents",
  maintenance: "Maintenance",
  team: "Utilisateurs",
  references: "Références",
  trash: "Corbeille",
  settings: "Paramètres",
  reports: "Rapports",
  notifications: "Notifications",
  help: "Besoin d’aide",
  profile: "Profil",
};

export function WorkspaceShell({
  activeSection,
  children,
}: {
  activeSection: WorkspaceSection;
  children: ReactNode;
}) {
  const sessionUser = useSyncExternalStore(
    subscribeToSession,
    getSessionUser,
    getServerSessionUser,
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);
  const visibleNavigation = navigation.filter((item) =>
    canAccessSection(sessionUser?.role, item.key),
  );
  const visibleManagementNavigation = managementNavigation.filter((item) =>
    canAccessSection(sessionUser?.role, item.key),
  );
  const canAccessActiveSection = canAccessSection(
    sessionUser?.role,
    activeSection,
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar${isMobileMenuOpen ? " sidebar-open" : ""}`}>
        <Link
          className="brand"
          href={sessionUser ? defaultPathForRole(sessionUser.role) : "/login"}
          aria-label="PEEX Inventory, accueil"
          onClick={closeMobileMenu}
        >
          <span className="brand-image">
            <Image
              src="/Logo PeeX Inventory moderne.png"
              width={150}
              height={100}
              alt="PEEX Inventory"
              priority
            />
          </span>
        </Link>

        <button
          className="mobile-menu-toggle"
          type="button"
          aria-expanded={isMobileMenuOpen}
          aria-controls="sidebar-navigation"
          aria-label={
            isMobileMenuOpen
              ? "Fermer le menu de navigation"
              : "Ouvrir le menu de navigation"
          }
          onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
        >
          <span>{isMobileMenuOpen ? "Fermer" : "Menu"}</span>
          <span
            className={`mobile-menu-icon${isMobileMenuOpen ? " mobile-menu-icon-open" : ""}`}
            aria-hidden="true"
          >
            <span />
            <span />
            <span />
          </span>
        </button>

        <div className="sidebar-navigation" id="sidebar-navigation">
          {!sessionUser && (
            <>
              <div className="nav-section-label">LA PLATEFORME</div>
              <nav className="main-nav" aria-label="Modules disponibles après connexion">
                {navigation.map((item) => (
                  <Link
                    className="nav-item"
                    href="/login"
                    key={item.key}
                    onClick={closeMobileMenu}
                  >
                    <Icon name={item.icon} />
                    <span>{item.name}</span>
                  </Link>
                ))}
              </nav>
            </>
          )}

          {visibleNavigation.length > 0 && (
            <>
              <div className="nav-section-label">ESPACE DE TRAVAIL</div>
              <nav className="main-nav" aria-label="Navigation principale">
                {visibleNavigation.map((item) => (
                  <Link
                    className={`nav-item${item.key === activeSection ? " nav-item-active" : ""}`}
                    href={item.href}
                    aria-current={item.key === activeSection ? "page" : undefined}
                    key={item.key}
                    onClick={closeMobileMenu}
                  >
                    <Icon name={item.icon} />
                    <span>{item.name}</span>
                  </Link>
                ))}
              </nav>
            </>
          )}

          {visibleManagementNavigation.length > 0 && (
            <>
              <div className="nav-section-label nav-section-secondary">GESTION</div>
              <nav className="main-nav secondary-nav" aria-label="Gestion">
                {visibleManagementNavigation.map((item) => (
                  <Link
                    className={`nav-item${activeSection === item.key ? " nav-item-active" : ""}`}
                    href={item.href}
                    aria-current={activeSection === item.key ? "page" : undefined}
                    key={item.key}
                    onClick={closeMobileMenu}
                  >
                    <Icon name={item.icon} />
                    <span>{item.name}</span>
                  </Link>
                ))}
              </nav>
            </>
          )}

          <div className="sidebar-bottom">
            {sessionUser ? (
              <>
                <Link
                  className="sidebar-help"
                  href="/help"
                  aria-label="Consulter le guide PEEX"
                  onClick={closeMobileMenu}
                >
                  <div className="help-mark">?</div>
                  <div>
                    <strong>Besoin d’aide ?</strong>
                    <span>Consultez le guide PEEX</span>
                  </div>
                  <Icon name="arrow" size={16} />
                </Link>
                <WorkspaceUserIdentity variant="sidebar" />
              </>
            ) : (
              <Link className="sidebar-help" href="/login" onClick={closeMobileMenu}>
                <div className="help-mark">→</div>
                <div>
                  <strong>Se connecter</strong>
                  <span>Ouvrir votre espace</span>
                </div>
                <Icon name="arrow" size={16} />
              </Link>
            )}
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>PEEX Inventory</span>
            <span className="breadcrumb-divider">/</span>
            <strong>{sectionTitles[activeSection]}</strong>
          </div>
          <div className="topbar-actions">
            <span className="demo-badge inventory-api-label">
              <span className="demo-dot" />
              Patrimoine PEEX
            </span>
            {sessionUser ? <NotificationCenter /> : null}
            {sessionUser ? (
              <WorkspaceUserIdentity variant="topbar" />
            ) : (
              <Link className="primary-button topbar-login" href="/login">
                Se connecter
              </Link>
            )}
          </div>
        </header>
        {!sessionUser ? (
          <div className="dashboard-content">
            <GuestAccess sectionTitle={sectionTitles[activeSection]} />
          </div>
        ) : !canAccessActiveSection ? (
          <section className="dashboard-content">
            <div className="access-denied">
              <p className="eyebrow">ACCÈS LIMITÉ</p>
              <h1>Cette page n’est pas ouverte pour votre rôle.</h1>
              <p>
                {sectionTitles[activeSection]} reste réservé à d’autres fonctions
                de l’entreprise. Votre espace de travail est disponible ci-dessous.
              </p>
              <Link
                className="primary-button"
                href={defaultPathForRole(sessionUser.role)}
              >
                Retourner à mon espace
              </Link>
            </div>
          </section>
        ) : (
          children
        )}
      </main>
      {sessionUser ? <AssistantWidget /> : null}
    </div>
  );
}
