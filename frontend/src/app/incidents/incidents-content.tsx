"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { ModalDialog } from "@/components/modal-dialog";
import {
  TrashRowAction,
  TrashSelectionActions,
} from "@/components/trash-actions";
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

type IncidentStatus =
  "NEW" | "DIAGNOSIS" | "WAITING_PARTS" | "RESOLVED" | "CLOSED";
type IncidentPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

type Incident = {
  id: string;
  reference: string;
  equipmentId: string;
  reportedById: string;
  technicianId: string | null;
  reportedAt: string;
  problemType: string;
  description: string;
  priority: IncidentPriority;
  status: IncidentStatus;
  equipment: {
    id: string;
    code: string;
    name: string;
    brand: string | null;
    model: string | null;
  };
  reportedBy: { id: string; email: string };
  technician: { id: string; email: string } | null;
};

type IncidentDetail = Incident & {
  maintenance: {
    id: string;
    startedAt: string;
    endedAt: string | null;
    interventionType: string;
    result: string | null;
    repairCost: number | string | null;
  }[];
  history: IncidentHistory[];
};

type IncidentHistory = {
  id: string;
  action: string;
  changes: Record<string, unknown> | null;
  createdAt: string;
  user: { id: string; email: string } | null;
};

type IncidentPage = {
  items: Incident[];
  page: number;
  pageSize: number;
  total: number;
};

type IncidentSummary = {
  openCount: number;
  urgentOpenCount: number;
  diagnosisCount: number;
  waitingPartsCount: number;
};

type IncidentFilters = {
  equipments: { id: string; code: string; name: string }[];
  technicians: { id: string; email: string }[];
};

const statusLabels: Record<string, string> = {
  NEW: "Nouveau",
  DIAGNOSIS: "Diagnostic",
  WAITING_PARTS: "Pièces attendues",
  RESOLVED: "Résolu",
  CLOSED: "Clos",
};

const statusTones: Record<IncidentStatus, string> = {
  NEW: "blue",
  DIAGNOSIS: "orange",
  WAITING_PARTS: "orange",
  RESOLVED: "green",
  CLOSED: "neutral",
};

const priorityLabels: Record<string, string> = {
  LOW: "Faible",
  MEDIUM: "Moyenne",
  HIGH: "Haute",
  URGENT: "Urgente",
};

// Autorise uniquement les transitions métier prévues pour chaque statut.
const statusTransitions: Record<IncidentStatus, IncidentStatus[]> = {
  NEW: ["DIAGNOSIS"],
  DIAGNOSIS: ["WAITING_PARTS", "RESOLVED"],
  WAITING_PARTS: ["DIAGNOSIS", "RESOLVED"],
  RESOLVED: ["CLOSED"],
  CLOSED: [],
};

const pageSize = 5;

// Formate les dates de déclaration et d’historique.
function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date inconnue"
    : new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

// Affiche une date courte ou indique qu’un incident n’est pas encore clôturé.
function formatDate(value: string | null): string {
  if (!value) return "En cours";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date inconnue"
    : new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
}

// Traduit chaque événement d’audit en phrase lisible dans l’historique.
function getHistoryDescription(event: IncidentHistory): string {
  if (event.action === "CREATED") {
    const priority = event.changes?.priority;
    return `Incident déclaré${typeof priority === "string" ? ` · priorité ${priorityLabels[priority] ?? priority}` : ""}`;
  }
  if (event.action === "STATUS_CHANGED") {
    const from = event.changes?.fromStatus;
    const to = event.changes?.toStatus;
    const comment = event.changes?.comment;
    const transition =
      typeof from === "string" && typeof to === "string"
        ? `${statusLabels[from] ?? from} → ${statusLabels[to] ?? to}`
        : "Statut mis à jour";
    return `${transition}${typeof comment === "string" && comment ? ` · ${comment}` : ""}`;
  }
  if (event.action === "TECHNICIAN_ASSIGNED") {
    return "Responsable technique attribué ou modifié";
  }
  return "Mise à jour de l’incident";
}

// Uniformise les erreurs API et invalide la session si elle a expiré.
function getApiError(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError && cause.status === 401) {
    clearSession();
  }
  return cause instanceof Error ? cause.message : fallback;
}

// Gère la liste, la déclaration et le suivi détaillé des incidents.
export default function IncidentsContent() {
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
  const canCreate = Boolean(sessionUser);
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState<IncidentPriority | "Tous">("Tous");
  const [activeStatus, setActiveStatus] = useState<IncidentStatus | "Tous">(
    "Tous",
  );
  const [page, setPage] = useState(1);
  const [incidentPage, setIncidentPage] = useState<IncidentPage | null>(null);
  const [summary, setSummary] = useState<IncidentSummary | null>(null);
  const [filters, setFilters] = useState<IncidentFilters>({
    equipments: [],
    technicians: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [equipmentId, setEquipmentId] = useState("");
  const [problemType, setProblemType] = useState("");
  const [description, setDescription] = useState("");
  const [newPriority, setNewPriority] = useState<IncidentPriority>("MEDIUM");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<IncidentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [technicianId, setTechnicianId] = useState("");
  const [nextStatus, setNextStatus] = useState<IncidentStatus | "">("");
  const [statusComment, setStatusComment] = useState("");

  // Charge les compteurs et les choix disponibles pour déclarer un incident.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    Promise.all([
      requestApi<IncidentSummary>("/api/incidents/summary"),
      requestApi<IncidentFilters>("/api/incidents/filters"),
    ])
      .then(([nextSummary, nextFilters]) => {
        if (cancelled) return;
        if (!nextSummary || !nextFilters) {
          throw new Error(
            "L’API a renvoyé des données d’incident incomplètes.",
          );
        }
        setSummary(nextSummary);
        setFilters(nextFilters);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(
            getApiError(
              cause,
              "Impossible de charger les filtres des incidents.",
            ),
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [refreshVersion, token]);

  // Recharge la liste selon les filtres et la page courante.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (query.trim()) params.set("q", query.trim());
    if (priority !== "Tous") params.set("priority", priority);
    if (activeStatus !== "Tous") params.set("status", activeStatus);

    requestApi<IncidentPage>(`/api/incidents?${params.toString()}`)
      .then((result) => {
        if (cancelled) return;
        if (!result) {
          throw new Error("L’API n’a pas renvoyé la liste des incidents.");
        }
        setIncidentPage(result);
        setLoading(false);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setLoading(false);
          setError(getApiError(cause, "Impossible de charger les incidents."));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeStatus, page, priority, query, refreshVersion, token]);

  // Récupère la fiche complète, son historique et ses interventions associées.
  async function loadDetail(id: string) {
    const result = await requestApi<IncidentDetail>(`/api/incidents/${id}`);
    if (!result) {
      throw new Error("L’API n’a pas renvoyé le détail de l’incident.");
    }
    setDetail(result);
    setTechnicianId(result.technician?.id ?? "");
    setNextStatus("");
    return result;
  }

  // Ouvre le détail en affichant d’abord un état de chargement dédié.
  async function openDetail(id: string) {
    setDetailId(id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      await loadDetail(id);
    } catch (cause: unknown) {
      setDetailError(
        getApiError(cause, "Impossible de charger le détail de l’incident."),
      );
    } finally {
      setDetailLoading(false);
    }
  }

  // Crée un incident puis réinitialise les filtres pour le retrouver dans la liste.
  async function submitCreate(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await requestApi("/api/incidents", {
        method: "POST",
        body: JSON.stringify({
          equipmentId,
          problemType: problemType.trim(),
          description: description.trim(),
          priority: newPriority,
        }),
      });
      setCreateOpen(false);
      setEquipmentId("");
      setProblemType("");
      setDescription("");
      setNewPriority("MEDIUM");
      setQuery("");
      setPriority("Tous");
      setActiveStatus("Tous");
      setPage(1);
      setLoading(true);
      setRefreshVersion((value) => value + 1);
    } catch (cause: unknown) {
      setFormError(getApiError(cause, "Impossible de déclarer l’incident."));
    } finally {
      setSaving(false);
    }
  }

  // Applique une transition autorisée et conserve le commentaire de suivi.
  async function submitStatus(event: FormEvent) {
    event.preventDefault();
    if (!detail || !nextStatus) return;
    setSaving(true);
    setDetailError(null);
    try {
      await requestApi(`/api/incidents/${detail.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          ...(statusComment.trim() ? { comment: statusComment.trim() } : {}),
        }),
      });
      setStatusComment("");
      await loadDetail(detail.id);
      setLoading(true);
      setRefreshVersion((value) => value + 1);
    } catch (cause: unknown) {
      setDetailError(
        getApiError(cause, "Impossible de modifier le statut de l’incident."),
      );
    } finally {
      setSaving(false);
    }
  }

  // Attribue un technicien à l’incident sélectionné.
  async function submitTechnician(event: FormEvent) {
    event.preventDefault();
    if (!detail || !technicianId) return;
    setSaving(true);
    setDetailError(null);
    try {
      await requestApi(`/api/incidents/${detail.id}/technician`, {
        method: "PATCH",
        body: JSON.stringify({ technicianId }),
      });
      await loadDetail(detail.id);
      setLoading(true);
      setRefreshVersion((value) => value + 1);
    } catch (cause: unknown) {
      setDetailError(
        getApiError(cause, "Impossible d’attribuer le technicien."),
      );
    } finally {
      setSaving(false);
    }
  }

  const items = incidentPage?.items ?? [];
  const total = incidentPage?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = incidentPage?.page ?? page;
  const allCurrentItemsSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id));

  // Actualise la liste après une suppression logique.
  function refreshAfterTrash(ids: string[]) {
    setSelectedIds((current) => current.filter((id) => !ids.includes(id)));
    setRefreshVersion((value) => value + 1);
  }
  const canManageStatus =
    sessionUser?.role === "ADMIN" ||
    (sessionUser?.role === "TECHNICIEN" &&
      detail?.technician?.id === sessionUser.id);
  const canAssignTechnician = sessionUser?.role === "ADMIN";

  // Les visiteurs doivent se connecter avant d’accéder aux incidents.
  if (!token) {
    return (
      <div className="dashboard-content inventory-page">
        <div className="inventory-notice">
          Connectez-vous pour consulter les incidents.{" "}
          <Link href="/login">Se connecter</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-content inventory-page">
      {/* Titre de la page et action de déclaration d’incident. */}
      <section className="welcome-row inventory-welcome">
        <div>
          <div className="eyebrow">SUPPORT ET DYSFONCTIONNEMENTS</div>
          <h1>Incidents</h1>
          <p>Déclarez, affectez et suivez les incidents du parc.</p>
        </div>
        {canCreate && (
          <button
            className="primary-button inventory-add-button"
            type="button"
            onClick={() => {
              setFormError(null);
              setCreateOpen(true);
            }}
          >
            <Icon name="plus" size={17} />
            Déclarer un incident
          </button>
        )}
      </section>

      {error && (
        <div className="inventory-notice inventory-notice-error" role="alert">
          {error}
        </div>
      )}

      {/* Résume les incidents ouverts, en diagnostic et en attente de pièces. */}
      <section
        className="inventory-stat-grid"
        aria-label="Résumé des incidents"
      >
        <article className="inventory-stat">
          <span className="inventory-stat-mark inventory-mark-attention">
            <Icon name="warning" size={17} />
          </span>
          <div>
            <span>Incidents ouverts</span>
            <strong>{summary?.openCount ?? "—"}</strong>
          </div>
          <small>{summary?.urgentOpenCount ?? "—"} urgents</small>
        </article>
        <article className="inventory-stat">
          <span className="inventory-stat-mark inventory-mark-assigned">
            <span />
          </span>
          <div>
            <span>En diagnostic</span>
            <strong>{summary?.diagnosisCount ?? "—"}</strong>
          </div>
          <small>traitement actif</small>
        </article>
        <article className="inventory-stat">
          <span className="inventory-stat-mark inventory-mark-total">
            <span />
          </span>
          <div>
            <span>Pièces attendues</span>
            <strong>{summary?.waitingPartsCount ?? "—"}</strong>
          </div>
          <small>en attente de pièces</small>
        </article>
      </section>

      {/* Liste filtrable, pagination et actions de suivi des incidents. */}
      <section className="panel inventory-panel" id="incidents-list">
        <div className="inventory-panel-heading">
          <div>
            <h2>Liste des incidents</h2>
            <p>Recherchez une panne ou consultez son niveau de priorité.</p>
          </div>
          <span className="inventory-api-label">
            <span className="demo-dot" />
            API · données réelles
          </span>
        </div>

        <div className="inventory-toolbar">
          <label className="inventory-search">
            <Icon name="search" size={17} />
            <span className="sr-only">Rechercher un incident</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
                setLoading(true);
                setSelectedIds([]);
              }}
              placeholder="Référence, équipement, type de panne…"
            />
          </label>
          <label className="inventory-select-wrap">
            <span className="sr-only">Filtrer par priorité</span>
            <select
              aria-label="Filtrer par priorité"
              value={priority}
              onChange={(event) => {
                setPriority(event.target.value as IncidentPriority | "Tous");
                setPage(1);
                setLoading(true);
                setSelectedIds([]);
              }}
            >
              <option value="Tous">Toutes les priorités</option>
              <option value="URGENT">Urgente</option>
              <option value="HIGH">Haute</option>
              <option value="MEDIUM">Moyenne</option>
              <option value="LOW">Faible</option>
            </select>
            <Icon name="chevron" size={14} />
          </label>
          <button
            className="reset-filter-button"
            type="button"
            onClick={() => {
              setQuery("");
              setPriority("Tous");
              setActiveStatus("Tous");
              setPage(1);
              setLoading(true);
              setSelectedIds([]);
            }}
            disabled={!query && priority === "Tous" && activeStatus === "Tous"}
          >
            <Icon name="filter" size={16} />
            Réinitialiser
          </button>
        </div>

        <div
          className="inventory-tabs"
          role="tablist"
          aria-label="Filtrer par statut"
        >
          {(
            [
              "Tous",
              "NEW",
              "DIAGNOSIS",
              "WAITING_PARTS",
              "RESOLVED",
              "CLOSED",
            ] as const
          ).map((status) => (
            <button
              aria-selected={activeStatus === status}
              className={`inventory-tab${activeStatus === status ? " inventory-tab-active" : ""}`}
              key={status}
              onClick={() => {
                setActiveStatus(status);
                setPage(1);
                setLoading(true);
                setSelectedIds([]);
              }}
              role="tab"
              type="button"
            >
              {status === "Tous" ? "Tous" : statusLabels[status]}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 && (
          <TrashSelectionActions
            type="INCIDENT"
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onComplete={refreshAfterTrash}
            disabled={loading}
          />
        )}
        <div className="table-scroll">
          <table className="equipment-table inventory-table incidents-table">
            <thead>
              <tr>
                <th scope="col" className="inventory-selection-column">
                  <input
                    type="checkbox"
                    aria-label="Sélectionner tous les incidents affichés"
                    checked={allCurrentItemsSelected}
                    disabled={loading || items.length === 0}
                    onChange={(event) =>
                      setSelectedIds(
                        event.target.checked
                          ? items.map((item) => item.id)
                          : [],
                      )
                    }
                  />
                </th>
                <th scope="col">INCIDENT</th>
                <th scope="col">ÉQUIPEMENT</th>
                <th scope="col">PRIORITÉ</th>
                <th scope="col">RESPONSABLE</th>
                <th scope="col">STATUT</th>
                <th scope="col">DÉCLARÉ LE</th>
                <th scope="col">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className={
                    selectedIds.includes(item.id)
                      ? "inventory-selected-row"
                      : undefined
                  }
                >
                  <td className="inventory-selection-column">
                    <input
                      type="checkbox"
                      aria-label={`Sélectionner l’incident ${item.reference}`}
                      checked={selectedIds.includes(item.id)}
                      disabled={loading}
                      onChange={(event) =>
                        setSelectedIds((ids) =>
                          event.target.checked
                            ? [...ids, item.id]
                            : ids.filter((id) => id !== item.id),
                        )
                      }
                    />
                  </td>
                  <td>
                    <div className="incident-reference">
                      <strong>{item.reference}</strong>
                      <span>{item.problemType}</span>
                    </div>
                  </td>
                  <td>
                    <div className="equipment-name-cell">
                      <div className="equipment-avatar avatar-lavender">
                        {item.equipment.code.slice(-2)}
                      </div>
                      <div className="equipment-copy">
                        <strong>{item.equipment.name}</strong>
                        <span>{item.equipment.code}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`priority-pill priority-${item.priority.toLowerCase()}`}
                    >
                      <i />
                      {priorityLabels[item.priority]}
                    </span>
                  </td>
                  <td className="inventory-last-checked">
                    {item.technician?.email ?? "Non attribué"}
                  </td>
                  <td>
                    <span
                      className={`status-pill status-${statusTones[item.status]}`}
                    >
                      <i />
                      {statusLabels[item.status]}
                    </span>
                  </td>
                  <td className="inventory-last-checked">
                    {formatDateTime(item.reportedAt)}
                  </td>
                  <td>
                    <div className="reference-actions">
                    <button
                      className="reset-filter-button"
                      type="button"
                      onClick={() => void openDetail(item.id)}
                    >
                      Consulter
                    </button>
                    <TrashRowAction
                      type="INCIDENT"
                      id={item.id}
                      onComplete={() => refreshAfterTrash([item.id])}
                    />
                    </div>
                  </td>
                </tr>
              ))}
              {loading && (
                <tr>
                  <td className="inventory-empty" colSpan={8}>
                    Chargement des incidents…
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td className="inventory-empty" colSpan={8}>
                    Aucun incident ne correspond à ces filtres.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="inventory-pagination">
          <span aria-live="polite">
            {total === 0
              ? "Aucun résultat"
              : `${(currentPage - 1) * pageSize + 1}–${Math.min(
                  currentPage * pageSize,
                  total,
                )} sur ${total} incidents`}
          </span>
          <div className="pagination-actions">
            <button
              type="button"
              onClick={() => {
                setPage((value) => Math.max(1, value - 1));
                setSelectedIds([]);
                setLoading(true);
              }}
              disabled={currentPage === 1}
            >
              Précédent
            </button>
            <span>
              {currentPage} / {pageCount}
            </span>
            <button
              type="button"
              onClick={() => {
                setPage((value) => Math.min(pageCount, value + 1));
                setSelectedIds([]);
                setLoading(true);
              }}
              disabled={currentPage === pageCount}
            >
              Suivant
            </button>
          </div>
        </div>
      </section>

      {/* Le formulaire de déclaration lie le problème à un équipement. */}
      {createOpen && (
        <ModalDialog
          labelledBy="incident-create-title"
          onClose={() => {
            if (!saving) setCreateOpen(false);
          }}
        >
          <form className="inventory-dialog-form" onSubmit={submitCreate}>
            <header className="inventory-dialog-header">
              <div>
                <span className="eyebrow">SUPPORT ET DYSFONCTIONNEMENTS</span>
                <h2 id="incident-create-title">Déclarer un incident</h2>
                <p>
                  Décrivez le problème et sélectionnez l’équipement concerné.
                </p>
              </div>
              <button
                type="button"
                className="inventory-dialog-close"
                onClick={() => setCreateOpen(false)}
                disabled={saving}
                aria-label="Fermer le formulaire"
              >
                ×
              </button>
            </header>
            <div className="inventory-dialog-body">
              {formError && (
                <p className="inventory-dialog-error" role="alert">
                  {formError}
                </p>
              )}
              <label className="inventory-form-field">
                <span>Équipement *</span>
                <select
                  required
                  value={equipmentId}
                  onChange={(event) => setEquipmentId(event.target.value)}
                >
                  <option value="">Sélectionner un équipement</option>
                  {filters.equipments.map((equipment) => (
                    <option key={equipment.id} value={equipment.id}>
                      {equipment.code} · {equipment.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="inventory-form-field">
                <span>Type de problème *</span>
                <input
                  required
                  maxLength={150}
                  value={problemType}
                  onChange={(event) => setProblemType(event.target.value)}
                />
              </label>
              <label className="inventory-form-field inventory-form-field-wide">
                <span>Description *</span>
                <textarea
                  required
                  maxLength={5000}
                  rows={4}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </label>
              <label className="inventory-form-field">
                <span>Priorité</span>
                <select
                  value={newPriority}
                  onChange={(event) =>
                    setNewPriority(event.target.value as IncidentPriority)
                  }
                >
                  <option value="LOW">Faible</option>
                  <option value="MEDIUM">Moyenne</option>
                  <option value="HIGH">Haute</option>
                  <option value="URGENT">Urgente</option>
                </select>
              </label>
              {filters.equipments.length === 0 && (
                <p className="inventory-form-message" role="status">
                  Aucun équipement non archivé n’est disponible pour une
                  déclaration.
                </p>
              )}
            </div>
            <footer className="inventory-dialog-footer">
              <button
                type="button"
                className="inventory-dialog-cancel"
                onClick={() => setCreateOpen(false)}
                disabled={saving}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="primary-button"
                disabled={saving || filters.equipments.length === 0}
              >
                {saving ? "Enregistrement…" : "Déclarer"}
              </button>
            </footer>
          </form>
        </ModalDialog>
      )}

      {/* La fiche détail regroupe attribution, transitions et historique. */}
      {detailId && (
        <ModalDialog
          labelledBy="incident-detail-title"
          onClose={() => {
            setDetailId(null);
            setDetail(null);
          }}
        >
          <div className="inventory-dialog-form">
            <header className="inventory-dialog-header">
              <div>
                <span className="eyebrow">SUIVI DE L’INCIDENT</span>
                <h2 id="incident-detail-title">
                  {detail?.reference ?? "Détail de l’incident"}
                </h2>
                {detail && (
                  <p>
                    {detail.equipment.code} · {detail.equipment.name}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="inventory-dialog-close"
                onClick={() => {
                  setDetailId(null);
                  setDetail(null);
                }}
                aria-label="Fermer le détail"
              >
                ×
              </button>
            </header>
            <div className="inventory-dialog-body">
              {detailLoading && <p>Chargement du détail…</p>}
              {detailError && (
                <p className="inventory-dialog-error" role="alert">
                  {detailError}
                </p>
              )}
              {detail && (
                <>
                  {/* Informations principales et description du problème. */}
                  <div className="incident-detail-grid">
                    <div>
                      <span>Problème</span>
                      <strong>{detail.problemType}</strong>
                    </div>
                    <div>
                      <span>Priorité</span>
                      <strong>{priorityLabels[detail.priority]}</strong>
                    </div>
                    <div>
                      <span>Statut</span>
                      <strong>{statusLabels[detail.status]}</strong>
                    </div>
                    <div>
                      <span>Déclaré par</span>
                      <strong>{detail.reportedBy.email}</strong>
                    </div>
                    <div>
                      <span>Déclaré le</span>
                      <strong>{formatDateTime(detail.reportedAt)}</strong>
                    </div>
                    <div>
                      <span>Responsable</span>
                      <strong>
                        {detail.technician?.email ?? "Non attribué"}
                      </strong>
                    </div>
                  </div>
                  <section className="incident-detail-section">
                    <h3>Description</h3>
                    <p>{detail.description}</p>
                  </section>

                  {/* Seul ADMIN peut modifier le technicien responsable. */}
                  {canAssignTechnician && (
                    <form
                      className="incident-action-form"
                      onSubmit={submitTechnician}
                    >
                      <label className="inventory-form-field">
                        <span>Attribuer à un technicien actif</span>
                        <select
                          required
                          value={technicianId}
                          onChange={(event) =>
                            setTechnicianId(event.target.value)
                          }
                        >
                          <option value="">Sélectionner un technicien</option>
                          {filters.technicians.map((technician) => (
                            <option key={technician.id} value={technician.id}>
                              {technician.email}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="submit"
                        className="inventory-dialog-cancel"
                        disabled={
                          saving ||
                          !technicianId ||
                          technicianId === detail.technician?.id
                        }
                      >
                        Attribuer
                      </button>
                    </form>
                  )}

                  {/* Le technicien assigné ou ADMIN peut faire évoluer le statut. */}
                  {canManageStatus &&
                    statusTransitions[detail.status].length > 0 && (
                      <form
                        className="incident-action-form"
                        onSubmit={submitStatus}
                      >
                        <label className="inventory-form-field">
                          <span>Faire évoluer le statut</span>
                          <select
                            required
                            value={nextStatus}
                            onChange={(event) =>
                              setNextStatus(
                                event.target.value as IncidentStatus | "",
                              )
                            }
                          >
                            <option value="">Choisir le prochain statut</option>
                            {statusTransitions[detail.status].map((status) => (
                              <option key={status} value={status}>
                                {statusLabels[status]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="inventory-form-field inventory-form-field-wide">
                          <span>Note de suivi (facultative)</span>
                          <textarea
                            maxLength={5000}
                            rows={2}
                            value={statusComment}
                            onChange={(event) =>
                              setStatusComment(event.target.value)
                            }
                          />
                        </label>
                        <button
                          type="submit"
                          className="primary-button"
                          disabled={saving || !nextStatus}
                        >
                          Mettre à jour
                        </button>
                      </form>
                    )}

                    {/* Historique audité des changements et des intervenants. */}
                  <section className="incident-detail-section">
                    <h3>Historique</h3>
                    {detail.history.length === 0 ? (
                      <p>Aucune action enregistrée.</p>
                    ) : (
                      <ol className="incident-history-list">
                        {detail.history.map((event) => (
                          <li key={event.id}>
                            <strong>{getHistoryDescription(event)}</strong>
                            <span>
                              {event.user?.email ?? "Utilisateur"} ·{" "}
                              {formatDateTime(event.createdAt)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>

                  {/* Interventions de maintenance rattachées à l’incident. */}
                  <section className="incident-detail-section">
                    <h3>Maintenance associée</h3>
                    {detail.maintenance.length === 0 ? (
                      <p>Aucune intervention n’est associée à cet incident.</p>
                    ) : (
                      <ul className="incident-maintenance-list">
                        {detail.maintenance.map((record) => (
                          <li key={record.id}>
                            <strong>{record.interventionType}</strong>
                            <span>
                              {formatDate(record.startedAt)} ·{" "}
                              {record.endedAt
                                ? formatDate(record.endedAt)
                                : "En cours"}
                              {record.result ? ` · ${record.result}` : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </>
              )}
            </div>
            <footer className="inventory-dialog-footer">
              <button
                type="button"
                className="inventory-dialog-cancel"
                onClick={() => {
                  setDetailId(null);
                  setDetail(null);
                }}
              >
                Fermer
              </button>
            </footer>
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
