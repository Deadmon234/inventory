"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { Icon } from "@/components/icon";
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

// Statuts du cycle de vie d’une intervention.
type MaintenanceStatus =
  | "PLANNED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

type Maintenance = {
  id: string;
  reference: string;
  equipmentId: string;
  incidentId: string | null;
  technicianId: string;
  plannedAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  cancelledAt: string | null;
  interventionType: string;
  diagnosis: string | null;
  actions: string | null;
  replacedParts: string | null;
  repairCost: number | string | null;
  result: string | null;
  status: MaintenanceStatus;
  comment: string | null;
  createdAt: string;
  equipment: {
    id: string;
    code: string;
    name: string;
    brand: string | null;
    model: string | null;
  };
  incident: { id: string; reference: string; status: string } | null;
  technician: { id: string; email: string };
};

type MaintenanceHistory = {
  id: string;
  action: string;
  changes: Record<string, unknown> | null;
  createdAt: string;
  user: { id: string; email: string } | null;
};

type MaintenanceDetail = Maintenance & { history: MaintenanceHistory[] };

type MaintenancePage = {
  items: Maintenance[];
  page: number;
  pageSize: number;
  total: number;
};

type MaintenanceSummary = {
  totalCount: number;
  plannedCount: number;
  inProgressCount: number;
  completedCount: number;
  completedThisMonthCount: number;
  cancelledCount: number;
  monthlyCost: number;
};

type MaintenanceFilters = {
  equipments: { id: string; code: string; name: string }[];
  incidents: {
    id: string;
    reference: string;
    equipmentId: string;
    equipment: { code: string; name: string };
  }[];
  technicians: { id: string; email: string }[];
};

type CreateMaintenanceValues = {
  equipmentId: string;
  incidentId: string;
  technicianId: string;
  plannedAt: string;
  interventionType: string;
  comment: string;
};

type UpdateMaintenanceValues = {
  plannedAt?: string;
  interventionType: string;
  diagnosis: string;
  actions: string;
  replacedParts: string;
  repairCost: string;
  result: string;
  comment: string;
};

const pageSize = 5;

const statusLabels: Record<MaintenanceStatus, string> = {
  PLANNED: "Planifiée",
  IN_PROGRESS: "En cours",
  COMPLETED: "Terminée",
  CANCELLED: "Annulée",
};

const statusTones: Record<MaintenanceStatus, string> = {
  PLANNED: "blue",
  IN_PROGRESS: "orange",
  COMPLETED: "green",
  CANCELLED: "red",
};

// Définit les changements d’état autorisés depuis chaque statut.
const statusTransitions: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  PLANNED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

// Formate les dates avec l’heure pour les interventions.
function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

// Convertit un horodatage API en valeur compatible avec datetime-local.
function formatDateTimeInput(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

// Présente un coût valide ou un tiret si la valeur est absente/invalide.
function formatCost(value: number | string | null): string {
  if (value === null || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(amount)
    : "—";
}

// Uniformise les erreurs et invalide une session expirée.
function getApiError(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError && cause.status === 401) {
    clearSession();
  }
  return cause instanceof Error ? cause.message : fallback;
}

// Traduit les événements d’audit de maintenance en libellés lisibles.
function getHistoryLabel(event: MaintenanceHistory): string {
  if (event.action === "CREATED") return "Intervention créée";
  if (event.action === "STATUS_CHANGED") {
    const toStatus = event.changes?.toStatus;
    return typeof toStatus === "string" && toStatus in statusLabels
      ? `Statut : ${statusLabels[toStatus as MaintenanceStatus]}`
      : "Statut modifié";
  }
  if (event.action === "TECHNICIAN_ASSIGNED") {
    return "Technicien responsable modifié";
  }
  return "Intervention mise à jour";
}

// Gère le planning, le suivi, les filtres et les détails de maintenance.
export default function MaintenanceContent() {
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
  const isAuthorized = ["ADMIN", "TECHNICIEN"].includes(
    sessionUser?.role ?? "",
  );
  const isAdmin = sessionUser?.role === "ADMIN";

  const [query, setQuery] = useState("");
  const [activeStatus, setActiveStatus] = useState<MaintenanceStatus | "Tous">(
    "Tous",
  );
  const [technicianId, setTechnicianId] = useState("");
  const [page, setPage] = useState(1);
  const [maintenancePage, setMaintenancePage] =
    useState<MaintenancePage | null>(null);
  const [summary, setSummary] = useState<MaintenanceSummary | null>(null);
  const [filters, setFilters] = useState<MaintenanceFilters>({
    equipments: [],
    incidents: [],
    technicians: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<MaintenanceDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailRevision, setDetailRevision] = useState(0);

  // Charge les compteurs et les choix disponibles aux rôles autorisés.
  useEffect(() => {
    if (!token || !isAuthorized) return;
    let cancelled = false;
    Promise.all([
      requestApi<MaintenanceSummary>("/api/maintenance/summary"),
      requestApi<MaintenanceFilters>("/api/maintenance/filters"),
    ])
      .then(([nextSummary, nextFilters]) => {
        if (cancelled) return;
        if (!nextSummary || !nextFilters) {
          throw new Error(
            "L’API a renvoyé des données de maintenance incomplètes.",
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
              "Impossible de charger les filtres de maintenance.",
            ),
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthorized, refreshVersion, token]);

  // Récupère la liste selon les filtres et le rôle de l’utilisateur.
  useEffect(() => {
    if (!token || !isAuthorized) return;
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (query.trim()) params.set("q", query.trim());
    if (activeStatus !== "Tous") params.set("status", activeStatus);
    if (isAdmin && technicianId) params.set("technicianId", technicianId);

    requestApi<MaintenancePage>(`/api/maintenance?${params.toString()}`)
      .then((result) => {
        if (cancelled) return;
        if (!result) {
          throw new Error("L’API n’a pas renvoyé la liste des interventions.");
        }
        setMaintenancePage(result);
        setError(null);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(getApiError(cause, "Impossible de charger la maintenance."));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    activeStatus,
    isAdmin,
    isAuthorized,
    page,
    query,
    refreshVersion,
    technicianId,
    token,
  ]);

  // Recharge la fiche détaillée et actualise la version du dialogue.
  async function loadDetail(id: string) {
    const result = await requestApi<MaintenanceDetail>(`/api/maintenance/${id}`);
    if (!result) {
      throw new Error("L’API n’a pas renvoyé la fiche de l’intervention.");
    }
    setDetail(result);
    setDetailRevision((value) => value + 1);
    return result;
  }

  // Ouvre le dialogue de détail avec un état de chargement initial.
  async function openDetail(id: string) {
    setDetailId(id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      await loadDetail(id);
    } catch (cause: unknown) {
      setDetailError(
        getApiError(cause, "Impossible de charger la fiche de maintenance."),
      );
    } finally {
      setDetailLoading(false);
    }
  }

  // Crée une intervention planifiée avec le technicien requis selon le rôle.
  async function submitCreate(values: CreateMaintenanceValues) {
    setSaving(true);
    setFormError(null);
    try {
      await requestApi("/api/maintenance", {
        method: "POST",
        body: JSON.stringify({
          equipmentId: values.equipmentId,
          ...(values.incidentId ? { incidentId: values.incidentId } : {}),
          ...(isAdmin ? { technicianId: values.technicianId } : {}),
          plannedAt: new Date(values.plannedAt).toISOString(),
          interventionType: values.interventionType.trim(),
          ...(values.comment.trim() ? { comment: values.comment.trim() } : {}),
        }),
      });
      setCreateOpen(false);
      setNotice("L’intervention a été planifiée.");
      setPage(1);
      setLoading(true);
      setRefreshVersion((value) => value + 1);
    } catch (cause: unknown) {
      setFormError(
        getApiError(cause, "Impossible de planifier l’intervention."),
      );
    } finally {
      setSaving(false);
    }
  }

  // Enregistre le compte rendu et recharge la fiche puis la liste.
  async function updateDetail(id: string, values: UpdateMaintenanceValues) {
    setSaving(true);
    setDetailError(null);
    try {
      const body = {
        ...(values.plannedAt
          ? { plannedAt: new Date(values.plannedAt).toISOString() }
          : {}),
        interventionType: values.interventionType.trim(),
        diagnosis: values.diagnosis.trim() || null,
        actions: values.actions.trim() || null,
        replacedParts: values.replacedParts.trim() || null,
        repairCost: values.repairCost.trim()
          ? Number(values.repairCost)
          : null,
        result: values.result.trim() || null,
        comment: values.comment.trim() || null,
      };
      await requestApi(`/api/maintenance/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      await loadDetail(id);
      setNotice("Les informations de l’intervention ont été enregistrées.");
      setRefreshVersion((value) => value + 1);
    } catch (cause: unknown) {
      setDetailError(
        getApiError(cause, "Impossible d’enregistrer l’intervention."),
      );
    } finally {
      setSaving(false);
    }
  }

  // Applique une transition de statut autorisée par le cycle de maintenance.
  async function changeStatus(id: string, status: MaintenanceStatus) {
    setSaving(true);
    setDetailError(null);
    try {
      await requestApi(`/api/maintenance/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadDetail(id);
      setNotice(`Statut mis à jour : ${statusLabels[status]}.`);
      setRefreshVersion((value) => value + 1);
    } catch (cause: unknown) {
      setDetailError(
        getApiError(cause, "Impossible de modifier le statut."),
      );
    } finally {
      setSaving(false);
    }
  }

  // Réattribue un technicien à l’intervention sélectionnée.
  async function assignTechnician(id: string, nextTechnicianId: string) {
    setSaving(true);
    setDetailError(null);
    try {
      await requestApi(`/api/maintenance/${id}/technician`, {
        method: "PATCH",
        body: JSON.stringify({ technicianId: nextTechnicianId }),
      });
      await loadDetail(id);
      setNotice("Le technicien responsable a été modifié.");
      setRefreshVersion((value) => value + 1);
    } catch (cause: unknown) {
      setDetailError(
        getApiError(cause, "Impossible de réattribuer l’intervention."),
      );
    } finally {
      setSaving(false);
    }
  }

  const items = maintenancePage?.items ?? [];
  const total = maintenancePage?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const allCurrentItemsSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id));

  // Actualise la liste après une suppression logique.
  function refreshAfterTrash(ids: string[]) {
    setSelectedIds((current) => current.filter((id) => !ids.includes(id)));
    setRefreshVersion((value) => value + 1);
  }
  const statusTabs: { label: MaintenanceStatus | "Tous"; count: number | null }[] =
    [
      { label: "Tous", count: null },
      { label: "PLANNED", count: summary?.plannedCount ?? null },
      { label: "IN_PROGRESS", count: summary?.inProgressCount ?? null },
      {
        label: "COMPLETED",
        count: summary?.completedCount ?? null,
      },
      { label: "CANCELLED", count: summary?.cancelledCount ?? null },
    ];

  // Les pages de maintenance exigent une session active.
  if (!token) {
    return (
      <div className="dashboard-content inventory-page">
        <div className="inventory-notice">
          Connectez-vous pour consulter la maintenance.{" "}
          <Link href="/login">Se connecter</Link>
        </div>
      </div>
    );
  }

  // ADMIN et TECHNICIEN ont accès au module; les autres rôles sont refusés.
  if (!isAuthorized) {
    return (
      <div className="dashboard-content inventory-page">
        <div className="inventory-notice">
          Le module Maintenance est réservé aux administrateurs et aux
          techniciens.
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-content inventory-page">
      {/* Titre du module et accès à la planification d’une intervention. */}
      <section className="welcome-row inventory-welcome">
        <div>
          <div className="eyebrow">ENTRETIEN ET RÉPARATIONS</div>
          <h1>Maintenance</h1>
          <p>Planifiez les interventions et suivez les réparations du parc.</p>
        </div>
        <button
          className="primary-button inventory-add-button"
          type="button"
          onClick={() => {
            setFormError(null);
            setNotice(null);
            setCreateOpen(true);
          }}
        >
          <Icon name="plus" size={17} />
          Nouvelle intervention
        </button>
      </section>

      {error && (
        <div className="inventory-notice inventory-notice-error" role="alert">
          {error}
        </div>
      )}

      {/* Compteurs de planification, d’avancement et de coûts. */}
      <section className="inventory-stat-grid" aria-label="Résumé de la maintenance">
        <article className="inventory-stat">
          <span className="inventory-stat-mark inventory-mark-attention">
            <Icon name="tools" size={17} />
          </span>
          <div>
            <span>Interventions en cours</span>
            <strong>{summary?.inProgressCount ?? "—"}</strong>
          </div>
          <small>{summary?.plannedCount ?? "—"} planifiées</small>
        </article>
        <article className="inventory-stat">
          <span className="inventory-stat-mark inventory-mark-assigned">
            <span />
          </span>
          <div>
            <span>Planifiées</span>
            <strong>{summary?.plannedCount ?? "—"}</strong>
          </div>
          <small>à traiter</small>
        </article>
        <article className="inventory-stat">
          <span className="inventory-stat-mark inventory-mark-available">
            <span />
          </span>
          <div>
            <span>Terminées ce mois</span>
            <strong>{summary?.completedThisMonthCount ?? "—"}</strong>
          </div>
          <small>interventions clôturées</small>
        </article>
        <article className="inventory-stat">
          <span className="inventory-stat-mark inventory-mark-total">
            <span />
          </span>
          <div>
            <span>Coût du mois</span>
            <strong>{formatCost(summary?.monthlyCost ?? null)}</strong>
          </div>
          <small>sans devise configurée</small>
        </article>
      </section>

      {/* Filtres, onglets de statut, liste et pagination des interventions. */}
      <section className="panel inventory-panel" id="maintenance-list">
        <div className="inventory-panel-heading">
          <div>
            <h2>Liste des interventions</h2>
            <p>Suivez les maintenances préventives et correctives.</p>
          </div>
          <span className="inventory-demo-label inventory-api-label">
            <span className="demo-dot" />
            API · données réelles
          </span>
        </div>

        <div className="inventory-toolbar">
          <label className="inventory-search">
            <Icon name="search" size={17} />
            <span className="sr-only">Rechercher une intervention</span>
            <input
              type="search"
              maxLength={100}
              value={query}
              onChange={(event) => {
                setLoading(true);
                setQuery(event.target.value);
                setPage(1);
                setSelectedIds([]);
              }}
              placeholder="Référence, équipement, incident…"
            />
          </label>
          {isAdmin && (
            <label className="inventory-select-wrap">
              <span className="sr-only">Filtrer par technicien</span>
              <select
                aria-label="Filtrer par technicien"
                value={technicianId}
                onChange={(event) => {
                  setLoading(true);
                  setTechnicianId(event.target.value);
                  setPage(1);
                  setSelectedIds([]);
                }}
              >
                <option value="">Tous les techniciens</option>
                {filters.technicians.map((technician) => (
                  <option key={technician.id} value={technician.id}>
                    {technician.email}
                  </option>
                ))}
              </select>
              <Icon name="chevron" size={14} />
            </label>
          )}
          <button
            className="reset-filter-button"
            type="button"
            onClick={() => {
              setLoading(true);
              setQuery("");
              setTechnicianId("");
              setActiveStatus("Tous");
              setPage(1);
              setSelectedIds([]);
            }}
            disabled={!query && !technicianId && activeStatus === "Tous"}
          >
            <Icon name="filter" size={16} />
            Réinitialiser
          </button>
        </div>

        <div className="inventory-tabs" role="tablist" aria-label="Filtrer par statut">
          {statusTabs.map((tab) => (
            <button
              aria-selected={activeStatus === tab.label}
              className={`inventory-tab${activeStatus === tab.label ? " inventory-tab-active" : ""}`}
              key={tab.label}
              onClick={() => {
                setLoading(true);
                setActiveStatus(tab.label);
                setPage(1);
                setSelectedIds([]);
              }}
              role="tab"
              type="button"
            >
              {tab.label === "Tous" ? "Toutes" : statusLabels[tab.label]}
              <span>
                {tab.count === null ? summary?.totalCount ?? "—" : tab.count}
              </span>
            </button>
          ))}
        </div>

        {notice && (
          <p className="inventory-success" role="status">
            {notice}
          </p>
        )}
        {error && <div className="inventory-error" role="alert">{error}</div>}

        {selectedIds.length > 0 && (
          <TrashSelectionActions
            type="MAINTENANCE"
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onComplete={refreshAfterTrash}
            disabled={loading}
          />
        )}
        <div className="table-scroll">
          <table className="equipment-table inventory-table maintenance-table">
            <thead>
              <tr>
                <th scope="col" className="inventory-selection-column">
                  <input
                    type="checkbox"
                    aria-label="Sélectionner toutes les interventions affichées"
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
                <th scope="col">INTERVENTION</th>
                <th scope="col">ÉQUIPEMENT</th>
                <th scope="col">TECHNICIEN</th>
                <th scope="col">DATE</th>
                <th scope="col">COÛT</th>
                <th scope="col">STATUT</th>
                <th scope="col">ACTION</th>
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
                      aria-label={`Sélectionner l’intervention ${item.reference}`}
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
                      <span>{item.interventionType}</span>
                    </div>
                  </td>
                  <td>
                    <div className="equipment-name-cell">
                      <div className="equipment-avatar avatar-mint">
                        {item.equipment.code.slice(-2)}
                      </div>
                      <div className="equipment-copy">
                        <strong>{item.equipment.name}</strong>
                        <span>{item.equipment.code}</span>
                      </div>
                    </div>
                  </td>
                  <td className="inventory-last-checked">
                    {item.technician.email}
                  </td>
                  <td className="inventory-last-checked">
                    {formatDateTime(
                      item.status === "PLANNED"
                        ? item.plannedAt
                        : item.startedAt,
                    )}
                  </td>
                  <td className="inventory-last-checked">
                    {formatCost(item.repairCost)}
                  </td>
                  <td>
                    <span
                      className={`status-pill status-${statusTones[item.status]}`}
                    >
                      <i />
                      {statusLabels[item.status]}
                    </span>
                  </td>
                  <td>
                    <div className="reference-actions">
                      <button
                        className="inventory-row-action"
                        type="button"
                        onClick={() => void openDetail(item.id)}
                      >
                        Consulter
                      </button>
                      <TrashRowAction
                        type="MAINTENANCE"
                        id={item.id}
                        onComplete={() => refreshAfterTrash([item.id])}
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && items.length === 0 && (
                <tr>
                  <td className="inventory-empty" colSpan={8}>
                    Aucune intervention ne correspond à ces filtres.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td className="inventory-empty" colSpan={8} role="status">
                    Chargement des interventions…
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
              : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} sur ${total} interventions`}
          </span>
          <div className="pagination-actions">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setPage((value) => Math.max(1, value - 1));
                setSelectedIds([]);
              }}
              disabled={page === 1 || loading}
            >
              Précédent
            </button>
            <span>{page} / {pageCount}</span>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setPage((value) => Math.min(pageCount, value + 1));
                setSelectedIds([]);
              }}
              disabled={page >= pageCount || loading}
            >
              Suivant
            </button>
          </div>
        </div>
      </section>

      {/* Les dialogues couvrent la création et le suivi complet d’une intervention. */}
      {createOpen && (
        <MaintenanceCreateDialog
          error={formError}
          filters={filters}
          isAdmin={isAdmin}
          onClose={() => {
            if (!saving) {
              setCreateOpen(false);
              setFormError(null);
            }
          }}
          onSubmit={submitCreate}
          pending={saving}
        />
      )}
      {detailId && (
        detail ? (
          <MaintenanceDetailDialog
            detail={detail}
            error={detailError}
            filters={filters}
            isAdmin={isAdmin}
            key={`${detail.id}-${detailRevision}`}
            onAssignTechnician={assignTechnician}
            onClose={() => {
              if (!saving) {
                setDetailId(null);
                setDetail(null);
                setDetailError(null);
              }
            }}
            onSave={updateDetail}
            onStatusChange={changeStatus}
            pending={saving}
          />
        ) : (
          <MaintenanceLoadingDialog
            error={detailError}
            loading={detailLoading}
            onClose={() => {
              if (!saving) {
                setDetailId(null);
                setDetailError(null);
              }
            }}
          />
        )
      )}
    </div>
  );
}

function MaintenanceCreateDialog({
  error,
  filters,
  isAdmin,
  onClose,
  onSubmit,
  pending,
}: {
  error: string | null;
  filters: MaintenanceFilters;
  isAdmin: boolean;
  onClose: () => void;
  onSubmit: (values: CreateMaintenanceValues) => Promise<void>;
  pending: boolean;
}) {
  const [equipmentId, setEquipmentId] = useState("");
  const [incidentId, setIncidentId] = useState("");
  const [technicianId, setTechnicianId] = useState("");
  const [plannedAt, setPlannedAt] = useState("");
  const [interventionType, setInterventionType] = useState("");
  const [comment, setComment] = useState("");
  const availableIncidents = filters.incidents.filter(
    (incident) => incident.equipmentId === equipmentId,
  );

  // Formulaire de planification, limité aux incidents du même équipement.
  return (
    <MaintenanceDialogFrame
      onClose={onClose}
      title="Planifier une intervention"
      subtitle="La nouvelle intervention sera créée au statut planifié."
    >
      <form
        className="inventory-dialog-form"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void onSubmit({
            equipmentId,
            incidentId,
            technicianId,
            plannedAt,
            interventionType,
            comment,
          });
        }}
      >
        <div className="inventory-dialog-body">
          <label className="inventory-form-field inventory-form-field-wide">
            Équipement
            <select
              required
              value={equipmentId}
              onChange={(event) => {
                setEquipmentId(event.target.value);
                setIncidentId("");
              }}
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
            Incident lié (facultatif)
            <select
              value={incidentId}
              onChange={(event) => setIncidentId(event.target.value)}
              disabled={!equipmentId}
            >
              <option value="">Aucun incident</option>
              {availableIncidents.map((incident) => (
                <option key={incident.id} value={incident.id}>
                  {incident.reference} · {incident.equipment.code}
                </option>
              ))}
            </select>
          </label>
          {isAdmin && (
            <label className="inventory-form-field">
              Technicien responsable
              <select
                required
                value={technicianId}
                onChange={(event) => setTechnicianId(event.target.value)}
              >
                <option value="">Sélectionner un technicien</option>
                {filters.technicians.map((technician) => (
                  <option key={technician.id} value={technician.id}>
                    {technician.email}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="inventory-form-field">
            Date prévue
            <input
              required
              type="datetime-local"
              value={plannedAt}
              onChange={(event) => setPlannedAt(event.target.value)}
            />
          </label>
          <label className="inventory-form-field inventory-form-field-wide">
            Type d’intervention
            <input
              required
              maxLength={150}
              value={interventionType}
              onChange={(event) => setInterventionType(event.target.value)}
            />
          </label>
          <label className="inventory-form-field inventory-form-field-wide">
            Commentaire
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>
        </div>
        {isAdmin && filters.technicians.length === 0 && (
          <div className="inventory-dialog-error" role="alert">
            Aucun compte technicien actif n’est disponible pour cette
            intervention.
          </div>
        )}
        {error && (
          <div className="inventory-dialog-error" role="alert">
            {error}
          </div>
        )}
        <footer className="inventory-dialog-footer">
          <button
            className="inventory-dialog-cancel"
            type="button"
            onClick={onClose}
            disabled={pending}
          >
            Annuler
          </button>
          <button
            className="inventory-confirm-button"
            type="submit"
            disabled={
              pending ||
              filters.equipments.length === 0 ||
              (isAdmin && filters.technicians.length === 0)
            }
          >
            {pending ? "Enregistrement…" : "Planifier"}
          </button>
        </footer>
      </form>
    </MaintenanceDialogFrame>
  );
}

function MaintenanceLoadingDialog({
  error,
  loading,
  onClose,
}: {
  error: string | null;
  loading: boolean;
  onClose: () => void;
}) {
  // Réutilise le cadre commun pour afficher le chargement ou l’erreur de détail.
  return (
    <MaintenanceDialogFrame
      onClose={onClose}
      title="Détail de l’intervention"
      subtitle="Chargement des informations…"
    >
      <div className="inventory-dialog-body" role={loading ? "status" : undefined}>
        {loading ? (
          "Chargement de l’intervention…"
        ) : (
          <p role="alert">{error ?? "Aucune donnée reçue."}</p>
        )}
      </div>
    </MaintenanceDialogFrame>
  );
}

function MaintenanceDetailDialog({
  detail,
  error,
  filters,
  isAdmin,
  onAssignTechnician,
  onClose,
  onSave,
  onStatusChange,
  pending,
}: {
  detail: MaintenanceDetail;
  error: string | null;
  filters: MaintenanceFilters;
  isAdmin: boolean;
  onAssignTechnician: (id: string, technicianId: string) => Promise<void>;
  onClose: () => void;
  onSave: (id: string, values: UpdateMaintenanceValues) => Promise<void>;
  onStatusChange: (id: string, status: MaintenanceStatus) => Promise<void>;
  pending: boolean;
}) {
  const [values, setValues] = useState<UpdateMaintenanceValues>(() => ({
      plannedAt: formatDateTimeInput(detail.plannedAt),
      interventionType: detail.interventionType,
      diagnosis: detail.diagnosis ?? "",
      actions: detail.actions ?? "",
      replacedParts: detail.replacedParts ?? "",
      repairCost:
        detail.repairCost === null ? "" : String(detail.repairCost),
      result: detail.result ?? "",
      comment: detail.comment ?? "",
    }));
  const [selectedTechnicianId, setSelectedTechnicianId] = useState(
    detail.technicianId,
  );

  // Seules les interventions planifiées ou en cours restent modifiables.
  const canEdit = detail.status === "PLANNED" || detail.status === "IN_PROGRESS";
  const transitions = statusTransitions[detail.status];

  return (
    <MaintenanceDialogFrame
      onClose={onClose}
      title={detail.reference}
      subtitle={`${detail.equipment.code} · ${detail.equipment.name}`}
    >
      <div className="inventory-dialog-form">
        <div className="inventory-dialog-body maintenance-detail-body">
          {/* État courant, responsable, liens et dates de l’intervention. */}
          <div className="incident-detail-grid">
            <div>
              <span>Statut</span>
              <strong>{statusLabels[detail.status]}</strong>
            </div>
            <div>
              <span>Technicien</span>
              <strong>{detail.technician.email}</strong>
            </div>
            <div>
              <span>Incident lié</span>
              <strong>{detail.incident?.reference ?? "Aucun"}</strong>
            </div>
            <div>
              <span>Coût</span>
              <strong>{formatCost(detail.repairCost)}</strong>
            </div>
            <div>
              <span>Date prévue</span>
              <strong>{formatDateTime(detail.plannedAt)}</strong>
            </div>
            <div>
              <span>Début effectif</span>
              <strong>{formatDateTime(detail.startedAt)}</strong>
            </div>
            <div>
              <span>Fin effective</span>
              <strong>{formatDateTime(detail.endedAt)}</strong>
            </div>
            {detail.cancelledAt && (
              <div>
                <span>Annulée le</span>
                <strong>{formatDateTime(detail.cancelledAt)}</strong>
              </div>
            )}
          </div>

          {/* Le compte rendu devient consultable sans édition après clôture. */}
          {!canEdit && (
            <section className="maintenance-readonly-details">
              <h3>Compte rendu de l’intervention</h3>
              <dl>
                <div>
                  <dt>Type d’intervention</dt>
                  <dd>{detail.interventionType}</dd>
                </div>
                <div>
                  <dt>Diagnostic</dt>
                  <dd>{detail.diagnosis || "Non renseigné"}</dd>
                </div>
                <div>
                  <dt>Actions réalisées</dt>
                  <dd>{detail.actions || "Non renseignées"}</dd>
                </div>
                <div>
                  <dt>Pièces remplacées</dt>
                  <dd>{detail.replacedParts || "Aucune"}</dd>
                </div>
                <div>
                  <dt>Résultat</dt>
                  <dd>{detail.result || "Non renseigné"}</dd>
                </div>
                <div>
                  <dt>Commentaire</dt>
                  <dd>{detail.comment || "Aucun"}</dd>
                </div>
              </dl>
            </section>
          )}

          {/* Le formulaire modifiable collecte diagnostic, actions et coûts. */}
          {canEdit && (
            <form
              className="maintenance-edit-form"
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                void onSave(detail.id, {
                  ...values,
                  plannedAt:
                    detail.status === "PLANNED" ? values.plannedAt : undefined,
                });
              }}
            >
              {isAdmin && (
                <label className="inventory-form-field">
                  Technicien responsable
                  <select
                    value={selectedTechnicianId}
                    onChange={(event) =>
                      setSelectedTechnicianId(event.target.value)
                    }
                    disabled={pending}
                  >
                    {filters.technicians.map((technician) => (
                      <option key={technician.id} value={technician.id}>
                        {technician.email}
                      </option>
                    ))}
                  </select>
                  <button
                    className="inventory-row-action"
                    disabled={
                      pending ||
                      selectedTechnicianId === detail.technicianId ||
                      !selectedTechnicianId
                    }
                    onClick={() =>
                      void onAssignTechnician(
                        detail.id,
                        selectedTechnicianId,
                      )
                    }
                    type="button"
                  >
                    Réattribuer
                  </button>
                </label>
              )}
              {detail.status === "PLANNED" && (
                <label className="inventory-form-field">
                  Date prévue
                  <input
                    required
                    type="datetime-local"
                    value={values.plannedAt ?? ""}
                    onChange={(event) =>
                      setValues({ ...values, plannedAt: event.target.value })
                    }
                  />
                </label>
              )}
              <label className="inventory-form-field">
                Type d’intervention
                <input
                  required
                  maxLength={150}
                  value={values.interventionType}
                  onChange={(event) =>
                    setValues({
                      ...values,
                      interventionType: event.target.value,
                    })
                  }
                />
              </label>
              <label className="inventory-form-field">
                Coût de réparation
                <input
                  min="0"
                  step="0.01"
                  type="number"
                  value={values.repairCost}
                  onChange={(event) =>
                    setValues({ ...values, repairCost: event.target.value })
                  }
                />
              </label>
              <label className="inventory-form-field inventory-form-field-wide">
                Diagnostic
                <textarea
                  value={values.diagnosis}
                  onChange={(event) =>
                    setValues({ ...values, diagnosis: event.target.value })
                  }
                />
              </label>
              <label className="inventory-form-field inventory-form-field-wide">
                Actions réalisées
                <textarea
                  value={values.actions}
                  onChange={(event) =>
                    setValues({ ...values, actions: event.target.value })
                  }
                />
              </label>
              <label className="inventory-form-field inventory-form-field-wide">
                Pièces remplacées
                <textarea
                  value={values.replacedParts}
                  onChange={(event) =>
                    setValues({
                      ...values,
                      replacedParts: event.target.value,
                    })
                  }
                />
              </label>
              <label className="inventory-form-field">
                Résultat
                <select
                  value={values.result}
                  onChange={(event) =>
                    setValues({ ...values, result: event.target.value })
                  }
                >
                  <option value="">Non renseigné</option>
                  <option value="SUCCESS">Réparé</option>
                  <option value="PARTIAL">Partiellement réparé</option>
                  <option value="FAILED">Non réparé</option>
                </select>
              </label>
              <label className="inventory-form-field inventory-form-field-wide">
                Commentaire
                <textarea
                  value={values.comment}
                  onChange={(event) =>
                    setValues({ ...values, comment: event.target.value })
                  }
                />
              </label>
              <button
                className="inventory-confirm-button"
                disabled={pending}
                type="submit"
              >
                {pending ? "Enregistrement…" : "Enregistrer les informations"}
              </button>
            </form>
          )}

          {/* Actions de transition calculées à partir du statut courant. */}
          {transitions.length > 0 && (
            <section className="maintenance-status-actions">
              <h3>Faire évoluer le statut</h3>
              <div>
                {transitions.map((status) => (
                  <button
                    className={
                      status === "CANCELLED"
                        ? "inventory-row-action inventory-row-action-danger"
                        : "inventory-row-action"
                    }
                    disabled={pending}
                    key={status}
                    onClick={() => void onStatusChange(detail.id, status)}
                    type="button"
                  >
                    {status === "IN_PROGRESS"
                      ? "Démarrer"
                      : status === "COMPLETED"
                        ? "Terminer"
                        : "Annuler l’intervention"}
                  </button>
                ))}
              </div>
            </section>
          )}

          {error && (
            <div className="inventory-dialog-error" role="alert">
              {error}
            </div>
          )}

          {/* Historique audité des opérations réalisées sur l’intervention. */}
          <section className="maintenance-history-section">
            <h3>Historique</h3>
            {detail.history.length === 0 ? (
              <p>Aucun événement enregistré.</p>
            ) : (
              <ol className="incident-history-list">
                {detail.history.map((event) => (
                  <li key={event.id}>
                    <span>{formatDateTime(event.createdAt)}</span>
                    <strong>{getHistoryLabel(event)}</strong>
                    {event.user && <small>{event.user.email}</small>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
        <footer className="inventory-dialog-footer">
          <button
            className="inventory-dialog-cancel"
            onClick={onClose}
            type="button"
            disabled={pending}
          >
            Fermer
          </button>
        </footer>
      </div>
    </MaintenanceDialogFrame>
  );
}

function MaintenanceDialogFrame({
  children,
  onClose,
  subtitle,
  title,
}: {
  children: ReactNode;
  onClose: () => void;
  subtitle: string;
  title: string;
}) {
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);

  // Ouvre et ferme le dialogue natif selon son cycle de montage.
  useEffect(() => {
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, [dialog]);

  return (
    <dialog
      aria-labelledby="maintenance-dialog-title"
      className="inventory-dialog maintenance-dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      ref={setDialog}
    >
      <header className="inventory-dialog-header">
        <div>
          <span className="eyebrow">INTERVENTION DE MAINTENANCE</span>
          <h2 id="maintenance-dialog-title">{title}</h2>
          <p>{subtitle}</p>
        </div>
        <button
          type="button"
          className="inventory-dialog-close"
          onClick={onClose}
          aria-label="Fermer"
        >
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
