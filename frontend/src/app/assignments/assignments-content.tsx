"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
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
  requestApi,
  subscribeToSession,
  getSessionUser,
  getServerSessionUser,
} from "@/lib/api";

type AssignmentStatus = "ACTIVE" | "RETURNED" | "CANCELLED";
type BeneficiaryType = "EMPLOYEE" | "DEPARTMENT" | "LOCATION";
type BeneficiarySelectionType = BeneficiaryType | "STAGIAIRE";

type Assignment = {
  id: string;
  equipment: { id: string; code: string; name: string; brand: string | null; model: string | null };
  beneficiaryType: BeneficiaryType;
  employee: { id: string; firstname: string; lastname: string; type: "EMPLOYEE" | "STAGIAIRE"; department: { id: string; name: string } | null } | null;
  department: { id: string; name: string } | null;
  location: { id: string; name: string } | null;
  assignedAt: string;
  returnedAt: string | null;
  assignedBy: { id: string; email: string };
  status: AssignmentStatus;
  comment: string | null;
};

type AssignmentPage = {
  items: Assignment[];
  page: number;
  pageSize: number;
  total: number;
};

type AssignmentSummary = {
  totalCount: number;
  activeCount: number;
  returnedCount: number;
};

type AssignmentFilters = {
  equipments: { id: string; code: string; name: string }[];
  employees: { id: string; firstname: string; lastname: string; type: "EMPLOYEE" | "STAGIAIRE" }[];
  departments: { id: string; name: string }[];
  locations: { id: string; name: string }[];
};

const statusLabels: Record<AssignmentStatus, string> = {
  ACTIVE: "Active",
  RETURNED: "Restituée",
  CANCELLED: "Annulée",
};

const statusTones: Record<AssignmentStatus, string> = {
  ACTIVE: "green",
  RETURNED: "blue",
  CANCELLED: "red",
};

// Formate les dates d’affectation ou de restitution.
function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
}

// Affiche les affectations, leurs filtres, et les formulaires de création/restitution.
export default function AssignmentsContent() {
  const token = useSyncExternalStore(subscribeToSession, getAccessToken, getServerAccessToken);
  const sessionUser = useSyncExternalStore(subscribeToSession, getSessionUser, getServerSessionUser);
  const canManage = ["ADMIN", "RESPONSABLE", "SUPERVISEUR", "AGENT"].includes(sessionUser?.role ?? "");
  const [query, setQuery] = useState("");
  const [activeStatus, setActiveStatus] = useState<AssignmentStatus | "Tous">("Tous");
  const [page, setPage] = useState(1);
  const pageSize = 5;
  const [assignmentPage, setAssignmentPage] = useState<AssignmentPage | null>(null);
  const [summary, setSummary] = useState<AssignmentSummary | null>(null);
  const [filters, setFilters] = useState<AssignmentFilters | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [equipmentId, setEquipmentId] = useState("");
  const [beneficiaryType, setBeneficiaryType] = useState<BeneficiarySelectionType>("EMPLOYEE");
  const [beneficiaryId, setBeneficiaryId] = useState("");
  const [assignedAt, setAssignedAt] = useState("");
  const [comment, setComment] = useState("");
  const [returnTarget, setReturnTarget] = useState<Assignment | null>(null);
  const [returnedAt, setReturnedAt] = useState("");

  // Centralise l’erreur API et ferme la session si le jeton n’est plus valide.
  function handleError(cause: unknown) {
    if (cause instanceof ApiError && cause.status === 401) {
      clearSession();
    } else {
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible de charger les affectations.",
      );
    }
  }

  // Charge les compteurs et les choix disponibles pour les formulaires.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    Promise.all([
      requestApi<AssignmentSummary>("/api/assignments/summary"),
      requestApi<AssignmentFilters>("/api/assignments/filters"),
    ]).then(([nextSummary, nextFilters]) => {
      if (cancelled) return;
      if (!nextSummary || !nextFilters) throw new Error("L’API a renvoyé des données d’affectation incomplètes.");
      setSummary(nextSummary);
      setFilters(nextFilters);
    }).catch((cause) => {
      if (!cancelled) handleError(cause);
    });
    return () => { cancelled = true; };
  }, [refreshVersion, token]);

  // Charge la page filtrée et paginée des affectations.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (query.trim()) params.set("q", query.trim());
    if (activeStatus !== "Tous") params.set("status", activeStatus);
    requestApi<AssignmentPage>(`/api/assignments?${params.toString()}`).then((result) => {
      if (!cancelled) {
        if (!result) throw new Error("L’API n’a pas renvoyé la liste des affectations.");
        setAssignmentPage(result);
        setLoading(false);
      }
    }).catch((cause) => {
      if (!cancelled) {
        setLoading(false);
        handleError(cause);
      }
    });
    return () => { cancelled = true; };
  }, [activeStatus, page, query, refreshVersion, token]);

  // Crée l’affectation en associant exactement le bénéficiaire choisi.
  async function submitCreate(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const body: Record<string, string> = {
        equipmentId,
        beneficiaryType: beneficiaryType === "STAGIAIRE" ? "EMPLOYEE" : beneficiaryType,
        assignedAt: new Date(`${assignedAt}T12:00:00.000Z`).toISOString(),
      };
      if (comment.trim()) body.comment = comment.trim();
      if (beneficiaryType === "EMPLOYEE" || beneficiaryType === "STAGIAIRE") body.employeeId = beneficiaryId;
      if (beneficiaryType === "DEPARTMENT") body.departmentId = beneficiaryId;
      if (beneficiaryType === "LOCATION") body.locationId = beneficiaryId;
      await requestApi("/api/assignments", { method: "POST", body: JSON.stringify(body) });
      setCreateOpen(false);
      setEquipmentId("");
      setBeneficiaryId("");
      setComment("");
      setRefreshVersion((value) => value + 1);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Impossible de créer l’affectation.");
    } finally {
      setSaving(false);
    }
  }

  // Enregistre la date de restitution de l’affectation active sélectionnée.
  async function submitReturn(event: FormEvent) {
    event.preventDefault();
    if (!returnTarget) return;
    setSaving(true);
    setFormError(null);
    try {
      await requestApi(`/api/assignments/${returnTarget.id}/return`, {
        method: "POST",
        body: JSON.stringify({ returnedAt: new Date(`${returnedAt}T12:00:00.000Z`).toISOString() }),
      });
      setReturnTarget(null);
      setRefreshVersion((value) => value + 1);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Impossible d’enregistrer la restitution.");
    } finally {
      setSaving(false);
    }
  }

  const items = assignmentPage?.items ?? [];
  const total = assignmentPage?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = assignmentPage?.page ?? page;
  const allCurrentItemsSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id));

  // Actualise les données après une action de corbeille.
  function refreshAfterTrash(ids: string[]) {
    setSelectedIds((current) => current.filter((id) => !ids.includes(id)));
    setRefreshVersion((value) => value + 1);
  }

  return (
    <div className="dashboard-content inventory-page">
      {/* Titre de la page et accès au formulaire de création. */}
      <section className="welcome-row inventory-welcome">
        <div><div className="eyebrow">CIRCULATION DU PATRIMOINE</div><h1>Affectations</h1><p>Suivez les équipements attribués et leurs restitutions.</p></div>
        {canManage && <button className="primary-button inventory-add-button" type="button" onClick={() => { setAssignedAt(new Date().toISOString().slice(0, 10)); setCreateOpen(true); }}><Icon name="plus" size={17} />Nouvelle affectation</button>}
      </section>

      {error && <div className="inventory-notice inventory-notice-error">{error}</div>}

      {/* Compteurs des affectations actives et de l’historique. */}
      <section className="inventory-stat-grid" aria-label="Résumé des affectations">
        <article className="inventory-stat"><span className="inventory-stat-mark inventory-mark-total"><Icon name="assignment" size={17} /></span><div><span>Affectations totales</span><strong>{summary?.totalCount ?? "—"}</strong></div><small>historique complet</small></article>
        <article className="inventory-stat"><span className="inventory-stat-mark inventory-mark-assigned"><span /></span><div><span>Actives</span><strong>{summary?.activeCount ?? "—"}</strong></div><small>en circulation</small></article>
        <article className="inventory-stat"><span className="inventory-stat-mark inventory-mark-available"><span /></span><div><span>Restituées</span><strong>{summary?.returnedCount ?? "—"}</strong></div><small>historique</small></article>
      </section>

      {/* Filtres, liste paginée et actions sur les affectations. */}
      <section className="panel inventory-panel" id="assignments-list">
        <div className="inventory-panel-heading"><div><h2>Liste des affectations</h2><p>Recherchez une ressource, un bénéficiaire ou une référence.</p></div><span className="inventory-api-label"><span className="demo-dot" />API · données réelles</span></div>
        <div className="inventory-toolbar">
          <label className="inventory-search"><Icon name="search" size={17} /><span className="sr-only">Rechercher une affectation</span><input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); setSelectedIds([]); }} placeholder="Équipement, bénéficiaire…" /></label>
          <button className="reset-filter-button" type="button" onClick={() => { setQuery(""); setActiveStatus("Tous"); setPage(1); setSelectedIds([]); }} disabled={!query && activeStatus === "Tous"}><Icon name="filter" size={16} />Réinitialiser</button>
        </div>
        <div className="inventory-tabs" role="tablist" aria-label="Filtrer par statut">
          {(["Tous", "ACTIVE", "RETURNED", "CANCELLED"] as const).map((status) => (
            <button aria-selected={activeStatus === status} className={`inventory-tab${activeStatus === status ? " inventory-tab-active" : ""}`} key={status} onClick={() => { setActiveStatus(status); setPage(1); setSelectedIds([]); }} role="tab" type="button">
              {status === "Tous" ? "Toutes" : statusLabels[status]}
            </button>
          ))}
        </div>
        {selectedIds.length > 0 && (
          <TrashSelectionActions
            type="ASSIGNMENT"
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onComplete={refreshAfterTrash}
            disabled={loading}
          />
        )}
        <div className="table-scroll">
          <table className="equipment-table inventory-table assignments-table">
            <thead><tr>{canManage && <th scope="col" className="inventory-selection-column"><input type="checkbox" aria-label="Sélectionner toutes les affectations affichées" checked={allCurrentItemsSelected} disabled={loading || items.length === 0} onChange={(event) => setSelectedIds(event.target.checked ? items.map((item) => item.id) : [])} /></th>}<th scope="col">ÉQUIPEMENT</th><th scope="col">BÉNÉFICIAIRE</th><th scope="col">AFFECTÉ LE</th><th scope="col">RESTITUÉ LE</th><th scope="col">STATUT</th><th scope="col">ACTION</th></tr></thead>
            <tbody>
              {items.map((item) => {
                const beneficiary = item.employee ? `${item.employee.firstname} ${item.employee.lastname}` : item.department?.name ?? item.location?.name ?? "—";
                const beneficiaryLabel = item.employee?.type === "STAGIAIRE" ? "Stagiaire" : item.beneficiaryType === "EMPLOYEE" ? "Employé" : item.beneficiaryType === "DEPARTMENT" ? "Département" : "Emplacement";
                return (
                  <tr key={item.id} className={selectedIds.includes(item.id) ? "inventory-selected-row" : undefined}>
                    {canManage && <td className="inventory-selection-column"><input type="checkbox" aria-label={`Sélectionner l’affectation ${item.equipment.code}`} checked={selectedIds.includes(item.id)} disabled={loading} onChange={(event) => setSelectedIds((ids) => event.target.checked ? [...ids, item.id] : ids.filter((id) => id !== item.id))} /></td>}
                    <td><div className="equipment-name-cell"><div className="equipment-avatar avatar-mint">{item.equipment.code.slice(-2)}</div><div className="equipment-copy"><strong>{item.equipment.name}</strong><span>{item.equipment.code} · {item.equipment.brand ?? "Marque non renseignée"}</span></div></div></td>
                    <td><div className="assignment-beneficiary"><strong>{beneficiary}</strong><span>{beneficiaryLabel}</span></div></td>
                    <td className="inventory-last-checked">{formatDate(item.assignedAt)}</td>
                    <td className="inventory-last-checked">{formatDate(item.returnedAt)}</td>
                    <td><span className={`status-pill status-${statusTones[item.status]}`}><i />{statusLabels[item.status]}</span></td>
                    <td><div className="reference-actions">{canManage && item.status === "ACTIVE" && <button className="reset-filter-button" type="button" onClick={() => { setReturnedAt(new Date().toISOString().slice(0, 10)); setReturnTarget(item); setFormError(null); }}>Restituer</button>}{canManage && <TrashRowAction type="ASSIGNMENT" id={item.id} onComplete={() => refreshAfterTrash([item.id])} />}</div></td>
                  </tr>
                );
              })}
              {loading && <tr><td className="inventory-empty" colSpan={canManage ? 7 : 6}>Chargement…</td></tr>}
              {!loading && items.length === 0 && <tr><td className="inventory-empty" colSpan={canManage ? 7 : 6}>Aucune affectation ne correspond à ces filtres.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="inventory-pagination">
          <span aria-live="polite">{total === 0 ? "Aucun résultat" : `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, total)} sur ${total} affectations`}</span>
          <div className="pagination-actions"><button type="button" onClick={() => { setPage((value) => Math.max(1, value - 1)); setSelectedIds([]); }} disabled={currentPage <= 1}>Précédent</button><span>{currentPage} / {pageCount}</span><button type="button" onClick={() => { setPage((value) => Math.min(pageCount, value + 1)); setSelectedIds([]); }} disabled={currentPage >= pageCount}>Suivant</button></div>
        </div>
      </section>

      {/* Le dialogue de création choisit un équipement et un bénéficiaire. */}
      {createOpen && (
        <ModalDialog
          labelledBy="assignment-create-title"
          onClose={() => {
            if (!saving) setCreateOpen(false);
          }}
        >
          <form className="inventory-dialog-form" onSubmit={submitCreate}>
            <header className="inventory-dialog-header"><div><span className="eyebrow">GESTION DU PATRIMOINE</span><h2 id="assignment-create-title">Nouvelle affectation</h2></div><button type="button" className="inventory-dialog-close" onClick={() => setCreateOpen(false)} disabled={saving}>×</button></header>
            <div className="inventory-dialog-body">
              {formError && <div className="inventory-dialog-error" role="alert">{formError}</div>}
              <label className="inventory-form-field"><span>Équipement *</span><select required value={equipmentId} onChange={(event) => setEquipmentId(event.target.value)}><option value="">Sélectionner</option>{filters?.equipments.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>
              <label className="inventory-form-field"><span>Bénéficiaire *</span><select value={beneficiaryType} onChange={(event) => { setBeneficiaryType(event.target.value as BeneficiarySelectionType); setBeneficiaryId(""); }}><option value="EMPLOYEE">Employé</option><option value="STAGIAIRE">Stagiaire</option><option value="DEPARTMENT">Département</option><option value="LOCATION">Emplacement</option></select></label>
              <label className="inventory-form-field"><span>{beneficiaryType === "EMPLOYEE" ? "Employé" : beneficiaryType === "STAGIAIRE" ? "Stagiaire" : beneficiaryType === "DEPARTMENT" ? "Département" : "Emplacement"} *</span><select required value={beneficiaryId} onChange={(event) => setBeneficiaryId(event.target.value)}><option value="">Sélectionner</option>{(beneficiaryType === "EMPLOYEE" || beneficiaryType === "STAGIAIRE") && filters?.employees.filter((item) => item.type === beneficiaryType).map((item) => <option key={item.id} value={item.id}>{item.firstname} {item.lastname}</option>)}{beneficiaryType === "DEPARTMENT" && filters?.departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}{beneficiaryType === "LOCATION" && filters?.locations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className="inventory-form-field"><span>Date d’affectation *</span><input type="date" required value={assignedAt} onChange={(event) => setAssignedAt(event.target.value)} /></label>
              <label className="inventory-form-field inventory-form-field-wide"><span>Commentaire</span><textarea maxLength={5000} value={comment} onChange={(event) => setComment(event.target.value)} /></label>
            </div>
            <footer className="inventory-dialog-footer"><button type="button" className="inventory-secondary-button" onClick={() => setCreateOpen(false)} disabled={saving}>Annuler</button><button type="submit" className="primary-button" disabled={saving}>{saving ? "Enregistrement…" : "Affecter"}</button></footer>
          </form>
        </ModalDialog>
      )}

      {/* Le dialogue de restitution clôt l’affectation à la date indiquée. */}
      {returnTarget && (
        <ModalDialog
          labelledBy="assignment-return-title"
          onClose={() => {
            if (!saving) setReturnTarget(null);
          }}
        >
          <form className="inventory-dialog-form" onSubmit={submitReturn}>
            <header className="inventory-dialog-header"><div><span className="eyebrow">RESTITUTION</span><h2 id="assignment-return-title">Restituer l’équipement</h2><p>{returnTarget.equipment.code} · {returnTarget.equipment.name}</p></div><button type="button" className="inventory-dialog-close" onClick={() => setReturnTarget(null)} disabled={saving}>×</button></header>
            <div className="inventory-dialog-body">{formError && <div className="inventory-dialog-error" role="alert">{formError}</div>}<label className="inventory-form-field inventory-form-field-wide"><span>Date de restitution *</span><input type="date" required value={returnedAt} onChange={(event) => setReturnedAt(event.target.value)} /></label></div>
            <footer className="inventory-dialog-footer"><button type="button" className="inventory-secondary-button" onClick={() => setReturnTarget(null)} disabled={saving}>Annuler</button><button type="submit" className="primary-button" disabled={saving}>{saving ? "Enregistrement…" : "Restituer"}</button></footer>
          </form>
        </ModalDialog>
      )}
    </div>
  );
}
