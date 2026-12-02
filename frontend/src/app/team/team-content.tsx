"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { Icon } from "@/components/icon";
import { ModalDialog } from "@/components/modal-dialog";
import {
  ApiError,
  getAccessToken,
  getServerAccessToken,
  getServerSessionUser,
  getSessionUser,
  requestApi,
  subscribeToSession,
} from "@/lib/api";

type UserRecord = {
  id: string;
  email: string;
  role: string;
  active: boolean;
  createdAt: string;
};

type UserPage = {
  items: UserRecord[];
  page: number;
  pageSize: number;
  total: number;
};

type RoleOption = { name: string; description: string | null };

const pageSize = 10;

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(
    new Date(value),
  );
}

export default function TeamContent() {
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
  const isAdmin = sessionUser?.role === "ADMIN";
  const [users, setUsers] = useState<UserPage | null>(null);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<UserRecord | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newRole, setNewRole] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !isAdmin) return;
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (query.trim()) params.set("q", query.trim());
    if (roleFilter) params.set("role", roleFilter);
    Promise.all([
      requestApi<UserPage>(`/api/users?${params.toString()}`),
      requestApi<RoleOption[]>("/api/users/roles"),
    ])
      .then(([userPage, roleOptions]) => {
        if (!userPage || !roleOptions) {
          throw new Error("L’API n’a pas renvoyé la liste des utilisateurs.");
        }
        if (!cancelled) {
          setUsers(userPage);
          setRoles(roleOptions);
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        if (cause instanceof ApiError && cause.status === 401) {
          setError("Votre session a expiré. Reconnectez-vous.");
        } else {
          setError(
            cause instanceof Error
              ? cause.message
              : "Impossible de charger les utilisateurs.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, page, query, refreshVersion, roleFilter, token]);

  function openCreate() {
    setEmail("");
    setPassword("");
    setNewRole("");
    setFormError(null);
    setCreateOpen(true);
  }

  function openEdit(user: UserRecord) {
    setEditTarget(user);
    setEditRole(user.role);
    setEditActive(user.active);
    setFormError(null);
  }

  async function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await requestApi("/api/users", {
        method: "POST",
        body: JSON.stringify({ email, password, role: newRole }),
      });
      setCreateOpen(false);
      setPage(1);
      setRefreshVersion((value) => value + 1);
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "Impossible de créer le compte.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    setFormError(null);
    try {
      await requestApi(`/api/users/${editTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({ role: editRole, active: editActive }),
      });
      setEditTarget(null);
      setRefreshVersion((value) => value + 1);
    } catch (cause) {
      setFormError(
        cause instanceof Error
          ? cause.message
          : "Impossible de mettre à jour le compte.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!sessionUser) {
    return (
      <div className="dashboard-content management-page">
        <section className="welcome-row">
          <div><div className="eyebrow">GESTION DES ACCÈS</div><h1>Utilisateurs</h1><p>Connectez-vous avec un compte administrateur.</p></div>
          <Link className="primary-button" href="/login">Se connecter</Link>
        </section>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="dashboard-content management-page">
        <section className="welcome-row">
          <div><div className="eyebrow">GESTION DES ACCÈS</div><h1>Utilisateurs</h1><p>Cette page est réservée aux administrateurs.</p></div>
        </section>
        <div className="inventory-error" role="alert">Accès réservé au rôle ADMIN.</div>
      </div>
    );
  }

  const pageCount = Math.max(1, Math.ceil((users?.total ?? 0) / pageSize));

  return (
    <div className="dashboard-content management-page">
      <section className="welcome-row">
        <div><div className="eyebrow">GESTION DES ACCÈS</div><h1>Utilisateurs</h1><p>Consultez les comptes et gérez leurs rôles et leur accès.</p></div>
        <button className="primary-button" type="button" onClick={openCreate}><Icon name="plus" size={17} />Créer un utilisateur</button>
      </section>

      {error && <div className="inventory-error" role="alert">{error}</div>}
      <section className="panel management-panel">
        <div className="inventory-panel-heading">
          <div><h2>Comptes de la plateforme</h2><p>{users?.total ?? 0} compte(s)</p></div>
          <span className="inventory-api-label"><span className="demo-dot" />API · données réelles</span>
        </div>
        <div className="inventory-toolbar">
          <label className="inventory-search">
            <Icon name="search" size={17} />
            <span className="sr-only">Rechercher un utilisateur</span>
            <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Adresse e-mail…" />
          </label>
          <label className="inventory-select-wrap">
            <span className="sr-only">Filtrer par rôle</span>
            <select value={roleFilter} onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }} aria-label="Filtrer par rôle">
              <option value="">Tous les rôles</option>
              {roles.map((role) => <option key={role.name} value={role.name}>{role.name}</option>)}
            </select>
          </label>
        </div>
        <div className="table-scroll">
          <table className="equipment-table">
            <thead><tr><th>ADRESSE E-MAIL</th><th>RÔLE</th><th>STATUT</th><th>CRÉÉ LE</th><th>ACTION</th></tr></thead>
            <tbody>
              {users?.items.map((user) => (
                <tr key={user.id}>
                  <td>{user.email}</td>
                  <td><span className={`role-pill role-${user.role.toLowerCase()}`}>{user.role}</span></td>
                  <td><span className={`member-status${user.active ? " member-status-active" : ""}`}><i />{user.active ? "Actif" : "Inactif"}</span></td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td>
                    {user.id === sessionUser.id
                      ? <span className="inventory-last-checked">Compte courant</span>
                      : <button className="reset-filter-button" type="button" onClick={() => openEdit(user)}>Modifier</button>}
                  </td>
                </tr>
              ))}
              {loading && <tr><td className="inventory-empty" colSpan={5}>Chargement…</td></tr>}
              {!loading && users?.items.length === 0 && <tr><td className="inventory-empty" colSpan={5}>Aucun utilisateur pour ces filtres.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="inventory-pagination">
          <span>{users?.total ?? 0} utilisateur(s)</span>
          <div className="pagination-actions">
            <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading}>Précédent</button>
            <span>{page} / {pageCount}</span>
            <button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={page >= pageCount || loading}>Suivant</button>
          </div>
        </div>
      </section>

      {createOpen && (
        <ModalDialog
          labelledBy="user-create-title"
          onClose={() => {
            if (!saving) setCreateOpen(false);
          }}
        >
          <form className="inventory-dialog-form" onSubmit={submitCreate}>
            <header className="inventory-dialog-header">
              <div><span className="eyebrow">NOUVEAU COMPTE</span><h2 id="user-create-title">Créer un utilisateur</h2></div>
              <button type="button" className="inventory-dialog-close" onClick={() => setCreateOpen(false)} disabled={saving} aria-label="Fermer">×</button>
            </header>
            <div className="inventory-dialog-body">
              {formError && <p className="inventory-dialog-error" role="alert">{formError}</p>}
              <label className="inventory-form-field inventory-form-field-wide">Adresse e-mail
                <input required type="email" maxLength={255} value={email} onChange={(event) => setEmail(event.target.value)} />
              </label>
              <label className="inventory-form-field inventory-form-field-wide">Mot de passe initial
                <input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
              </label>
              <label className="inventory-form-field inventory-form-field-wide">Rôle
                <select required value={newRole} onChange={(event) => setNewRole(event.target.value)}>
                  <option value="">Sélectionner un rôle</option>
                  {roles.map((role) => <option key={role.name} value={role.name}>{role.name} — {role.description}</option>)}
                </select>
              </label>
              <p className="inventory-form-message inventory-form-field-wide">Le mot de passe est stocké sous forme de hash. Communiquez-le au nouvel utilisateur par un canal sécurisé.</p>
            </div>
            <footer className="inventory-dialog-footer">
              <button type="button" className="inventory-secondary-button" onClick={() => setCreateOpen(false)} disabled={saving}>Annuler</button>
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Création…" : "Créer le compte"}</button>
            </footer>
          </form>
        </ModalDialog>
      )}

      {editTarget && (
        <ModalDialog
          labelledBy="user-edit-title"
          onClose={() => {
            if (!saving) setEditTarget(null);
          }}
        >
          <form className="inventory-dialog-form" onSubmit={submitEdit}>
            <header className="inventory-dialog-header">
              <div><span className="eyebrow">GESTION DES ACCÈS</span><h2 id="user-edit-title">Modifier l’utilisateur</h2><p>{editTarget.email}</p></div>
              <button type="button" className="inventory-dialog-close" onClick={() => setEditTarget(null)} disabled={saving} aria-label="Fermer">×</button>
            </header>
            <div className="inventory-dialog-body">
              {formError && <p className="inventory-dialog-error" role="alert">{formError}</p>}
              <label className="inventory-form-field inventory-form-field-wide">Rôle
                <select value={editRole} onChange={(event) => setEditRole(event.target.value)}>
                  {roles.map((role) => <option key={role.name} value={role.name}>{role.name} — {role.description}</option>)}
                </select>
              </label>
              <label className="settings-switch-row inventory-form-field-wide">
                <span>Compte actif</span>
                <input type="checkbox" checked={editActive} onChange={(event) => setEditActive(event.target.checked)} />
              </label>
              <p className="inventory-form-message inventory-form-field-wide">Le changement de rôle ou de statut révoque les sessions existantes de cet utilisateur.</p>
            </div>
            <footer className="inventory-dialog-footer">
              <button type="button" className="inventory-secondary-button" onClick={() => setEditTarget(null)} disabled={saving}>Annuler</button>
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</button>
            </footer>
          </form>
        </ModalDialog>
      )}
    </div>
  );
}
