"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ApiError,
  clearSession,
  getAccessToken,
  getSessionUser,
  getServerAccessToken,
  getServerSessionUser,
  requestApi,
  subscribeToSession,
} from "@/lib/api";
import { ModalDialog } from "@/components/modal-dialog";
import { Icon } from "@/components/icon";
import { TrashRowAction } from "@/components/trash-actions";
import {
  EMPTY_EQUIPMENT_FORM,
  EquipmentFormDialog,
  EquipmentStatusDialog,
  toEquipmentFormValues,
  type EquipmentCharacteristicInput,
  type EquipmentDetails,
  type EquipmentFormValues,
  type EquipmentOperatingStatus,
  type EquipmentReference,
} from "./equipment-form-dialog";
import { EquipmentCharacteristicsDialog } from "./equipment-characteristics-dialog";
import { EquipmentDetailsDialog } from "./equipment-details-dialog";

type OperatingStatus = EquipmentOperatingStatus;
type AdministrativeStatus = "ACTIVE" | "RESERVED" | "ARCHIVED";
type Availability = "AVAILABLE" | "ASSIGNED" | "MAINTENANCE" | "OUT_OF_SERVICE";
type InventoryTab = "Tous" | "Disponible" | "Affecté" | "Maintenance" | "Hors service";

type Equipment = {
  id: string;
  code: string;
  name: string;
  brand: string | null;
  model: string | null;
  operatingStatus: OperatingStatus;
  administrativeStatus: AdministrativeStatus;
  lastVerifiedAt: string | null;
  category: { id: string; name: string };
  location: { id: string; name: string } | null;
  hasActiveAssignment: boolean;
  hasCharacteristics: boolean;
};

type EquipmentPage = {
  items: Equipment[];
  page: number;
  pageSize: number;
  total: number;
};

type EquipmentSummary = {
  equipmentCount: number;
  availableCount: number;
  assignedCount: number;
  maintenanceCount: number;
  outOfServiceCount: number;
};

type EquipmentFilters = {
  categories: EquipmentReference[];
  departments: EquipmentReference[];
  locations: EquipmentReference[];
};

type EquipmentEditor =
  | { mode: "create" }
  | { mode: "edit"; equipment: EquipmentDetails };

type EquipmentBulkAction = "archive" | "unarchive" | "trash";

const pageSize = 5;
const tabs: { label: InventoryTab; availability?: Availability }[] = [
  { label: "Tous" },
  { label: "Disponible", availability: "AVAILABLE" },
  { label: "Affecté", availability: "ASSIGNED" },
  { label: "Maintenance", availability: "MAINTENANCE" },
  { label: "Hors service", availability: "OUT_OF_SERVICE" },
];

// Présente les statuts opérationnels et leur apparence dans les tableaux.
const statusLabels: Record<OperatingStatus, string> = {
  FUNCTIONAL: "Disponible",
  DEFECTIVE: "Hors service",
  MAINTENANCE: "Maintenance",
  OUT_OF_SERVICE: "Hors service",
};

// Associe chaque état opérationnel ou administratif à une couleur.
const statusTones: Record<OperatingStatus | "ASSIGNED" | AdministrativeStatus, string> = {
  FUNCTIONAL: "green",
  DEFECTIVE: "red",
  MAINTENANCE: "orange",
  OUT_OF_SERVICE: "red",
  ASSIGNED: "blue",
  ACTIVE: "green",
  RESERVED: "orange",
  ARCHIVED: "neutral",
};

// Formate la date de dernière vérification ou indique son absence.
function formatDate(value: string | null): string {
  if (!value) {
    return "Non renseignée";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Non renseignée"
    : new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
}

// Détermine le statut affiché en tenant compte de l’archivage et des affectations.
function getEquipmentStatus(equipment: Equipment): {
  label: string;
  tone: string;
} {
  if (equipment.administrativeStatus === "ARCHIVED") {
    return { label: "Archivé", tone: statusTones.ARCHIVED };
  }
  if (equipment.operatingStatus === "MAINTENANCE") {
    return { label: statusLabels.MAINTENANCE, tone: statusTones.MAINTENANCE };
  }
  if (equipment.hasActiveAssignment) {
    return { label: "Affecté", tone: statusTones.ASSIGNED };
  }
  return {
    label: statusLabels[equipment.operatingStatus],
    tone: statusTones[equipment.operatingStatus],
  };
}

// Conserve dans les formulaires une référence sélectionnée mais devenue inactive.
function includeCurrentReference(
  options: EquipmentReference[],
  current: EquipmentReference | null,
): EquipmentReference[] {
  if (!current || options.some((option) => option.id === current.id)) {
    return options;
  }
  return [...options, current];
}

// Charge l’inventaire et gère ses fiches, archives et actions groupées.
export default function InventoryContent() {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [activeTab, setActiveTab] = useState<InventoryTab>("Tous");
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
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
  const canManageEquipment = sessionUser?.role === "ADMIN";
  const [equipmentPage, setEquipmentPage] = useState<EquipmentPage | null>(null);
  const [summary, setSummary] = useState<EquipmentSummary | null>(null);
  const [filters, setFilters] = useState<EquipmentFilters>({
    categories: [],
    departments: [],
    locations: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [editor, setEditor] = useState<EquipmentEditor | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [savingEquipment, setSavingEquipment] = useState(false);
  const [loadingEditorId, setLoadingEditorId] = useState<string | null>(null);
  const [detailTarget, setDetailTarget] = useState<EquipmentDetails | null>(null);
  const [loadingDetailsId, setLoadingDetailsId] = useState<string | null>(null);
  const [characteristicsTarget, setCharacteristicsTarget] =
    useState<EquipmentDetails | null>(null);
  const [loadingCharacteristicsId, setLoadingCharacteristicsId] =
    useState<string | null>(null);
  const [characteristicsError, setCharacteristicsError] =
    useState<string | null>(null);
  const [savingCharacteristics, setSavingCharacteristics] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<Equipment | null>(null);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [archivingEquipment, setArchivingEquipment] = useState(false);
  const [unarchiveTarget, setUnarchiveTarget] = useState<Equipment | null>(null);
  const [unarchiveError, setUnarchiveError] = useState<string | null>(null);
  const [unarchivingEquipment, setUnarchivingEquipment] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [equipmentSelection, setEquipmentSelection] = useState<{
    key: string;
    ids: string[];
  }>({ key: "", ids: [] });
  const [bulkAction, setBulkAction] = useState<EquipmentBulkAction | "">("");
  const [bulkConfirmAction, setBulkConfirmAction] =
    useState<EquipmentBulkAction | null>(null);
  const [bulkPending, setBulkPending] = useState(false);
  // Dérive l’onglet et une clé de sélection liée aux filtres courants.
  const selectedTab = useMemo(
    () => tabs.find((tab) => tab.label === activeTab),
    [activeTab],
  );
  const selectionKey = JSON.stringify({
    activeTab,
    categoryId,
    locationId,
    page,
    query,
    showArchived,
  });
  const selectedEquipmentIds =
    equipmentSelection.key === selectionKey ? equipmentSelection.ids : [];

  // N’applique la sélection qu’aux résultats affichés avec les filtres actuels.
  function setSelectedEquipmentIds(ids: string[]) {
    setEquipmentSelection({ key: selectionKey, ids });
    setBulkAction("");
  }

  // Charge les compteurs et les options de filtre de l’inventaire.
  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;
    Promise.all([
      requestApi<EquipmentSummary>("/api/equipments/summary"),
      requestApi<EquipmentFilters>("/api/equipments/filters"),
    ])
      .then(([nextSummary, nextFilters]) => {
        if (!nextSummary || !nextFilters) {
          throw new Error("L’API a renvoyé des données de référence incomplètes.");
        }
        if (!cancelled) {
          setSummary(nextSummary);
          setFilters(nextFilters);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          if (cause instanceof ApiError && cause.status === 401) {
            clearSession();
          } else {
            setError(
              cause instanceof Error
                ? cause.message
                : "Impossible de charger les filtres de l’inventaire.",
            );
          }
        }
      });

    return () => {
      cancelled = true;
    };
  }, [refreshVersion, token]);

  // Récupère la page demandée avec la recherche, les filtres et l’état d’archive.
  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (query.trim()) params.set("q", query.trim());
    if (categoryId) params.set("categoryId", categoryId);
    if (locationId) params.set("locationId", locationId);
    if (showArchived) {
      params.set("administrativeStatus", "ARCHIVED");
    } else if (selectedTab?.availability) {
      params.set("availability", selectedTab.availability);
    }

    requestApi<EquipmentPage>(`/api/equipments?${params.toString()}`)
      .then((result) => {
        if (!result) {
          throw new Error("L’API n’a pas renvoyé la liste des équipements.");
        }
        if (!cancelled) {
          setEquipmentPage(result);
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          if (cause instanceof ApiError && cause.status === 401) {
            clearSession();
          } else {
            setError(
              cause instanceof Error
                ? cause.message
                : "Impossible de charger les équipements.",
            );
          }
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    categoryId,
    locationId,
    page,
    query,
    refreshVersion,
    selectedTab,
    showArchived,
    token,
  ]);

  // Réinitialise les critères et revient à la première page.
  function resetFilters() {
    setLoading(true);
    setError(null);
    setQuery("");
    setCategoryId("");
    setLocationId("");
    setActiveTab("Tous");
    setPage(1);
  }

  // Bascule entre l’inventaire actif et les équipements archivés.
  function toggleArchivedView() {
    setShowArchived((current) => !current);
    setLoading(true);
    setEquipmentPage(null);
    setError(null);
    setNotice(null);
    setQuery("");
    setCategoryId("");
    setLocationId("");
    setActiveTab("Tous");
    setPage(1);
  }

  // Convertit les erreurs d’accès en déconnexion et les autres en message visible.
  function getRequestError(cause: unknown, fallback: string): string | null {
    if (cause instanceof ApiError && cause.status === 401) {
      clearSession();
      return null;
    }
    return cause instanceof Error ? cause.message : fallback;
  }

  // Ouvre un formulaire vierge pour créer un équipement.
  function openCreateForm() {
    setEditorError(null);
    setNotice(null);
    setEditor({ mode: "create" });
  }

  // Charge les détails complets requis par le formulaire de modification.
  async function openEditForm(equipment: Equipment) {
    if (loadingEditorId) return;
    setLoadingEditorId(equipment.id);
    setError(null);
    setNotice(null);
    try {
      const details = await requestApi<EquipmentDetails>(
        `/api/equipments/${equipment.id}`,
      );
      if (!details) {
        throw new Error("L’API n’a pas renvoyé la fiche de l’équipement.");
      }
      setEditorError(null);
      setEditor({ mode: "edit", equipment: details });
    } catch (cause: unknown) {
      const message = getRequestError(
        cause,
        "Impossible de charger la fiche de l’équipement.",
      );
      if (message) setError(message);
    } finally {
      setLoadingEditorId(null);
    }
  }

  // Récupère la fiche complète avant d’ouvrir son panneau de consultation.
  async function openDetailsForm(equipment: Equipment) {
    if (loadingDetailsId) return;
    setLoadingDetailsId(equipment.id);
    setError(null);
    try {
      const details = await requestApi<EquipmentDetails>(
        `/api/equipments/${equipment.id}`,
      );
      if (!details) {
        throw new Error("L’API n’a pas renvoyé la fiche de l’équipement.");
      }
      setDetailTarget(details);
    } catch (cause: unknown) {
      const message = getRequestError(
        cause,
        "Impossible de charger les détails de l’équipement.",
      );
      if (message) setError(message);
    } finally {
      setLoadingDetailsId(null);
    }
  }

  // Charge la fiche complète avant d’ouvrir l’éditeur des caractéristiques.
  async function openCharacteristicsForm(equipment: Equipment) {
    if (loadingCharacteristicsId) return;
    setLoadingCharacteristicsId(equipment.id);
    setCharacteristicsError(null);
    setError(null);
    try {
      const details = await requestApi<EquipmentDetails>(
        `/api/equipments/${equipment.id}`,
      );
      if (!details) {
        throw new Error("L’API n’a pas renvoyé la fiche de l’équipement.");
      }
      setCharacteristicsTarget(details);
    } catch (cause: unknown) {
      const message = getRequestError(
        cause,
        "Impossible de charger les caractéristiques de l’équipement.",
      );
      if (message) setError(message);
    } finally {
      setLoadingCharacteristicsId(null);
    }
  }

  // Remplace les caractéristiques puis actualise l’indicateur de l’inventaire.
  async function saveCharacteristics(
    characteristics: EquipmentCharacteristicInput[],
  ) {
    if (!characteristicsTarget || !canManageEquipment) return;
    setSavingCharacteristics(true);
    setCharacteristicsError(null);
    try {
      const saved = await requestApi<EquipmentDetails>(
        `/api/equipments/${characteristicsTarget.id}/characteristics`,
        {
          method: "PUT",
          body: JSON.stringify({ characteristics }),
        },
      );
      if (!saved) {
        throw new Error("L’API n’a pas confirmé l’enregistrement.");
      }
      setCharacteristicsTarget(null);
      setNotice("Caractéristiques de l’équipement enregistrées.");
      setLoading(true);
      setRefreshVersion((version) => version + 1);
    } catch (cause: unknown) {
      const message = getRequestError(
        cause,
        "Impossible d’enregistrer les caractéristiques.",
      );
      if (message) setCharacteristicsError(message);
    } finally {
      setSavingCharacteristics(false);
    }
  }

  // Valide et normalise les valeurs avant de créer ou modifier l’équipement.
  async function saveEquipment(values: EquipmentFormValues) {
    if (!editor || !canManageEquipment) return;
    setSavingEquipment(true);
    setEditorError(null);
    setError(null);

    const acquisitionPrice = values.acquisitionPrice.trim()
      ? Number(values.acquisitionPrice)
      : null;
    const warrantyMonths = values.warrantyMonths.trim()
      ? Number(values.warrantyMonths)
      : null;
    if (
      (acquisitionPrice !== null && !Number.isFinite(acquisitionPrice)) ||
      (warrantyMonths !== null &&
        (!Number.isInteger(warrantyMonths) || warrantyMonths < 0))
    ) {
      setEditorError("Vérifiez le prix et la durée de garantie saisis.");
      setSavingEquipment(false);
      return;
    }

    const editing = editor.mode === "edit";
    const payload = {
      ...(editing ? { code: values.code.trim() } : {}),
      name: values.name.trim(),
      categoryId: values.categoryId,
      brand: values.brand.trim() || null,
      model: values.model.trim() || null,
      serialNumber: values.serialNumber.trim() || null,
      description: values.description.trim() || null,
      acquisitionDate: values.acquisitionDate || null,
      owner: values.owner.trim() || null,
      acquisitionPrice,
      warrantyMonths,
      operatingStatus: values.operatingStatus,
      departmentId: values.departmentId || null,
      locationId: values.locationId || null,
      comment: values.comment.trim() || null,
    };
    const path = editing
      ? `/api/equipments/${editor.equipment.id}`
      : "/api/equipments";

    try {
      const saved = await requestApi<EquipmentDetails>(path, {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      if (!saved) {
        throw new Error("L’API n’a pas confirmé l’enregistrement.");
      }
      setEditor(null);
      setNotice(editing ? "Équipement modifié." : "Équipement ajouté.");
      setLoading(true);
      if (!editing) {
        setQuery("");
        setCategoryId("");
        setLocationId("");
        setActiveTab("Tous");
        setPage(1);
      }
      setRefreshVersion((version) => version + 1);
    } catch (cause: unknown) {
      const message = getRequestError(
        cause,
        "Impossible d’enregistrer l’équipement.",
      );
      if (message) setEditorError(message);
    } finally {
      setSavingEquipment(false);
    }
  }

  // Archive un équipement sans effacer son historique métier.
  async function archiveEquipment() {
    if (!archiveTarget) return;
    setArchivingEquipment(true);
    setArchiveError(null);
    try {
      const archived = await requestApi<EquipmentDetails>(
        `/api/equipments/${archiveTarget.id}/archive`,
        { method: "POST" },
      );
      if (!archived) {
        throw new Error("L’API n’a pas confirmé l’archivage.");
      }
      setArchiveTarget(null);
      setNotice("Équipement archivé. Son historique est conservé.");
      setLoading(true);
      setEquipmentPage(null);
      setRefreshVersion((version) => version + 1);
    } catch (cause: unknown) {
      const message = getRequestError(
        cause,
        "Impossible d’archiver l’équipement.",
      );
      if (message) setArchiveError(message);
    } finally {
      setArchivingEquipment(false);
    }
  }

  // Rétablit un équipement archivé dans l’inventaire actif.
  async function unarchiveEquipment() {
    if (!unarchiveTarget) return;
    setUnarchivingEquipment(true);
    setUnarchiveError(null);
    try {
      const restored = await requestApi<EquipmentDetails>(
        `/api/equipments/${unarchiveTarget.id}/unarchive`,
        { method: "POST" },
      );
      if (!restored) {
        throw new Error("L’API n’a pas confirmé le désarchivage.");
      }
      setUnarchiveTarget(null);
      setNotice("Équipement désarchivé et rétabli dans l’inventaire actif.");
      setLoading(true);
      setEquipmentPage(null);
      setRefreshVersion((version) => version + 1);
    } catch (cause: unknown) {
      const message = getRequestError(
        cause,
        "Impossible de désarchiver l’équipement.",
      );
      if (message) setUnarchiveError(message);
    } finally {
      setUnarchivingEquipment(false);
    }
  }

  // Traite les actions groupées et conserve les erreurs par équipement.
  async function confirmBulkAction() {
    if (!bulkConfirmAction || selectedEquipment.length === 0) return;
    const action = bulkConfirmAction;
    const actionLabel =
      action === "archive"
        ? "archivé"
        : action === "unarchive"
          ? "restauré"
          : "placé";
    setBulkPending(true);
    setError(null);
    setNotice(null);

    const failed: { id: string; label: string; message: string }[] = [];
    let succeededCount = 0;
    for (const equipment of selectedEquipment) {
      try {
        const result = await requestApi<EquipmentDetails>(
          action === "trash"
            ? `/api/trash/EQUIPMENT/${equipment.id}`
            : `/api/equipments/${equipment.id}/${action}`,
          { method: action === "trash" ? "DELETE" : "POST" },
        );
        if (!result) {
          throw new Error("L’API n’a pas confirmé l’opération.");
        }
        succeededCount += 1;
      } catch (cause: unknown) {
        const message = getRequestError(cause, "L’opération a échoué.");
        failed.push({
          id: equipment.id,
          label: equipment.name,
          message: message ?? "Session expirée. Reconnectez-vous.",
        });
      }
    }

    if (succeededCount > 0) {
      setNotice(
        `${succeededCount} équipement${succeededCount > 1 ? "s" : ""} ${actionLabel}${succeededCount > 1 ? "s" : ""}${action === "trash" ? " dans la corbeille" : ""}.`,
      );
      setEquipmentPage(null);
      setLoading(true);
      setRefreshVersion((version) => version + 1);
    }
    setSelectedEquipmentIds(failed.map(({ id }) => id));
    if (failed.length > 0) {
      setError(
        `Échec pour ${failed.length} équipement${failed.length > 1 ? "s" : ""} : ${failed
          .map(({ label, message }) => `${label} (${message})`)
          .join("; ")}`,
      );
    }
    setBulkConfirmAction(null);
    setBulkAction("");
    setBulkPending(false);
  }

  // Prépare la pagination, les éléments sélectionnés et les références d’édition.
  const total = equipmentPage?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentItems = equipmentPage?.items ?? [];
  const selectedEquipment = currentItems.filter((item) =>
    selectedEquipmentIds.includes(item.id),
  );
  const allCurrentItemsSelected =
    currentItems.length > 0 &&
    currentItems.every((item) => selectedEquipmentIds.includes(item.id));
  const editedEquipment =
    editor?.mode === "edit" ? editor.equipment : null;
  const categoriesForEditor = includeCurrentReference(
    filters.categories,
    editedEquipment?.category ?? null,
  );
  const departmentsForEditor = includeCurrentReference(
    filters.departments,
    editedEquipment?.department ?? null,
  );
  const locationsForEditor = includeCurrentReference(
    filters.locations,
    editedEquipment?.location ?? null,
  );
  const canManageListedEquipment = canManageEquipment;

  // L’inventaire et ses fiches sont accessibles uniquement après connexion.
  if (!token) {
    return (
      <div className="dashboard-content inventory-page">
        <section className="welcome-row">
          <div>
            <div className="eyebrow">GESTION DU PATRIMOINE</div>
            <h1>Inventaire</h1>
            <p>Connectez-vous pour consulter les équipements enregistrés.</p>
          </div>
        </section>
        <section className="panel inventory-auth-prompt">
          <Icon name="box" size={25} />
          <h2>Connexion requise</h2>
          <p>La consultation de l’inventaire est réservée aux utilisateurs authentifiés.</p>
          <Link className="primary-button" href="/login">Se connecter <Icon name="arrow" size={16} /></Link>
        </section>
      </div>
    );
  }

  return (
    <div className="dashboard-content inventory-page">
      {/* Titre de la vue et bascule entre inventaire actif et archives. */}
      <section className="welcome-row inventory-welcome">
        <div>
          <div className="eyebrow">GESTION DU PATRIMOINE</div>
          <h1>{showArchived ? "Équipements archivés" : "Inventaire"}</h1>
          <p>
            {showArchived
              ? "Consultez les équipements archivés et leur historique."
              : "Retrouvez et suivez les équipements enregistrés dans le parc."}
          </p>
        </div>
        <div className="inventory-header-actions">
          <button
            className="secondary-button inventory-archive-toggle"
            aria-label={
              showArchived
                ? "Retourner à l’inventaire actif"
                : "Afficher les équipements archivés"
            }
            onClick={toggleArchivedView}
            type="button"
          >
            <Icon name="box" size={16} />
            <span>
            {showArchived
                ? "Inventaire actif"
                : "Voir les archives"}
            </span>
          </button>
          {canManageEquipment && !showArchived && (
            <button
              className="primary-button inventory-add-button"
              onClick={openCreateForm}
              type="button"
            >
              <Icon name="plus" size={17} />
              Ajouter un équipement
            </button>
          )}
        </div>
      </section>

      {/* Compteurs affichés uniquement dans la vue de l’inventaire actif. */}
      {!showArchived && <section className="inventory-stat-grid" aria-label="Résumé de l’inventaire">
        <article className="inventory-stat"><span className="inventory-stat-mark inventory-mark-total"><Icon name="box" size={17} /></span><div><span>Équipements au total</span><strong>{summary?.equipmentCount ?? "—"}</strong></div><small>statut actif</small></article>
        <article className="inventory-stat"><span className="inventory-stat-mark inventory-mark-available"><span /></span><div><span>Disponibles</span><strong>{summary?.availableCount ?? "—"}</strong></div><small>fonctionnels, non affectés</small></article>
        <article className="inventory-stat"><span className="inventory-stat-mark inventory-mark-assigned"><span /></span><div><span>Affectés</span><strong>{summary?.assignedCount ?? "—"}</strong></div><small>affectation active</small></article>
        <article className="inventory-stat"><span className="inventory-stat-mark inventory-mark-attention"><Icon name="warning" size={17} /></span><div><span>À surveiller</span><strong>{summary ? summary.maintenanceCount + summary.outOfServiceCount : "—"}</strong></div><small>maintenance ou hors service</small></article>
      </section>}

      {/* Recherche, filtres, sélection multiple et résultats paginés. */}
      <section className="panel inventory-panel" id="inventory-list">
        <div className="inventory-panel-heading">
          <div>
            <h2>{showArchived ? "Archives de l’inventaire" : "Liste des équipements"}</h2>
            <p>
              {showArchived
                ? "Les administrateurs peuvent rétablir un équipement dans l’inventaire actif."
                : "Recherchez, filtrez et consultez les fiches du parc."}
            </p>
          </div>
          <span className="inventory-demo-label inventory-api-label"><span className="demo-dot" />{showArchived ? "Archives" : "Données de l’API"}</span>
        </div>

        {/* Les critères de recherche s’appliquent à l’inventaire ou aux archives. */}
        <div className="inventory-toolbar">
          <label className="inventory-search"><Icon name="search" size={17} /><span className="sr-only">Rechercher un équipement</span><input type="search" maxLength={100} value={query} onChange={(event) => { setLoading(true); setError(null); setQuery(event.target.value); setPage(1); }} placeholder={showArchived ? "Rechercher dans les archives…" : "Rechercher par nom, code, marque…"} /></label>
          <label className="inventory-select-wrap"><span className="sr-only">Filtrer par catégorie</span><select aria-label="Filtrer par catégorie" value={categoryId} onChange={(event) => { setLoading(true); setError(null); setCategoryId(event.target.value); setPage(1); }}><option value="">Toutes les catégories</option>{filters.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><Icon name="chevron" size={14} /></label>
          <label className="inventory-select-wrap location-filter"><span className="sr-only">Filtrer par emplacement</span><select aria-label="Filtrer par emplacement" value={locationId} onChange={(event) => { setLoading(true); setError(null); setLocationId(event.target.value); setPage(1); }}><option value="">Tous les emplacements</option>{filters.locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}</select><Icon name="chevron" size={14} /></label>
          <button className="reset-filter-button" type="button" onClick={resetFilters} disabled={!query && !categoryId && !locationId && activeTab === "Tous"}><Icon name="filter" size={16} />Réinitialiser</button>
        </div>

        {/* ADMIN peut appliquer une action à plusieurs équipements de la page. */}
        {canManageListedEquipment && currentItems.length > 0 && (
          <div className="inventory-bulk-actions">
            <span aria-live="polite">
              {selectedEquipment.length} équipement
              {selectedEquipment.length === 1 ? "" : "s"} sélectionné
              {selectedEquipment.length === 1 ? "" : "s"}
            </span>
            <label>
              <span className="sr-only">Action à appliquer à la sélection</span>
              <select
                aria-label="Action à appliquer à la sélection"
                value={bulkAction}
                onChange={(event) =>
                  setBulkAction(event.target.value as EquipmentBulkAction | "")
                }
              >
                <option value="">Choisir une action</option>
                <option value={showArchived ? "unarchive" : "archive"}>
                  {showArchived ? "Désarchiver" : "Archiver"}
                </option>
                <option value="trash">Mettre à la corbeille</option>
              </select>
            </label>
            <button
              type="button"
              className="inventory-bulk-apply"
              disabled={!bulkAction || selectedEquipment.length === 0}
              onClick={() => {
                setError(null);
                setBulkConfirmAction(bulkAction || null);
              }}
            >
              Appliquer à la sélection
            </button>
            {selectedEquipment.length > 0 && (
              <button
                type="button"
                className="inventory-bulk-clear"
                onClick={() => setSelectedEquipmentIds([])}
              >
                Effacer la sélection
              </button>
            )}
          </div>
        )}

        {/* Les onglets de disponibilité ne concernent pas les équipements archivés. */}
        {!showArchived && (
          <div className="inventory-tabs" role="tablist" aria-label="Filtrer par statut">
            {tabs.map((tab) => (
              <button aria-selected={activeTab === tab.label} className={`inventory-tab${activeTab === tab.label ? " inventory-tab-active" : ""}`} key={tab.label} onClick={() => { setLoading(true); setError(null); setActiveTab(tab.label); setPage(1); }} role="tab" type="button">
                {tab.label}<span>{tab.availability && summary ? {
                  AVAILABLE: summary.availableCount,
                  ASSIGNED: summary.assignedCount,
                  MAINTENANCE: summary.maintenanceCount,
                  OUT_OF_SERVICE: summary.outOfServiceCount,
                }[tab.availability] : tab.label === "Tous" ? summary?.equipmentCount ?? "—" : "—"}</span>
              </button>
            ))}
          </div>
        )}

        {notice && <p className="inventory-success" role="status">{notice}</p>}
        {error && <div className="inventory-error" role="alert">{error}</div>}
        {/* Le tableau fournit consultation, sélection et actions par équipement. */}
        <div className="table-scroll">
          <table className={`equipment-table inventory-table${canManageListedEquipment ? " inventory-admin-table" : ""}`}>
            <thead>
              <tr>
                {canManageListedEquipment && (
                  <th scope="col" className="inventory-selection-column">
                    <input
                      type="checkbox"
                      aria-label="Sélectionner tous les équipements de cette page"
                      checked={allCurrentItemsSelected}
                      disabled={loading || bulkPending}
                      onChange={(event) =>
                        setSelectedEquipmentIds(
                          event.target.checked
                            ? currentItems.map((item) => item.id)
                            : [],
                        )
                      }
                    />
                  </th>
                )}
                <th scope="col">ÉQUIPEMENT</th>
                <th scope="col">EMPLACEMENT</th>
                <th scope="col">STATUT</th>
                <th scope="col">DERNIÈRE VÉRIFICATION</th>
                <th scope="col">CODE</th>
                <th scope="col">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {equipmentPage?.items.map((item) => {
                const status = getEquipmentStatus(item);
                return (
                  <tr
                    key={item.id}
                    className={
                      selectedEquipmentIds.includes(item.id)
                        ? "inventory-selected-row"
                        : undefined
                    }
                  >
                    {canManageListedEquipment && (
                      <td className="inventory-selection-column">
                        <input
                          type="checkbox"
                          aria-label={`Sélectionner ${item.name}`}
                          checked={selectedEquipmentIds.includes(item.id)}
                          disabled={loading || bulkPending}
                          onChange={(event) =>
                            setSelectedEquipmentIds(
                              event.target.checked
                                ? [...selectedEquipmentIds, item.id]
                                : selectedEquipmentIds.filter(
                                    (id) => id !== item.id,
                                  ),
                            )
                          }
                        />
                      </td>
                    )}
                    <td>
                      <div className="equipment-name-cell">
                        <div className="equipment-avatar avatar-mint">
                          {item.brand?.slice(0, 2).toUpperCase() ?? "EQ"}
                        </div>
                        <div className="equipment-copy">
                          <strong>{item.name}</strong>
                          <span>
                            {[item.brand, item.category.name]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                          <div className="equipment-characteristics-line">
                            <span
                              className={`equipment-characteristics-status${item.hasCharacteristics ? " is-complete" : " is-pending"}`}
                            >
                              {item.hasCharacteristics
                                ? "Caractéristiques ajoutées"
                                : "À compléter"}
                            </span>
                            {canManageEquipment && !showArchived && (
                              <button
                                className="equipment-characteristics-action"
                                disabled={loadingCharacteristicsId !== null}
                                onClick={() =>
                                  void openCharacteristicsForm(item)
                                }
                                type="button"
                              >
                                {loadingCharacteristicsId === item.id
                                  ? "Chargement…"
                                  : item.hasCharacteristics
                                    ? "Modifier"
                                    : "Ajouter"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td><span className="location-cell"><Icon name="pin" size={14} />{item.location?.name ?? "Non renseigné"}</span></td>
                    <td><span className={`status-pill status-${status.tone}`}><i />{status.label}</span></td>
                    <td className="inventory-last-checked">{formatDate(item.lastVerifiedAt)}</td>
                    <td className="asset-code">{item.code}</td>
                    <td>
                      <div className="inventory-row-actions">
                        <button
                          aria-label={`Consulter ${item.name}`}
                          className="inventory-row-action"
                          disabled={loadingDetailsId !== null}
                          onClick={() => void openDetailsForm(item)}
                          type="button"
                        >
                          {loadingDetailsId === item.id
                            ? "Chargement…"
                            : "Détails"}
                        </button>
                        {canManageListedEquipment &&
                          (showArchived ? (
                            <button
                              aria-label={`Désarchiver ${item.name}`}
                              className="inventory-row-action inventory-row-action-restore"
                              disabled={unarchivingEquipment}
                              onClick={() => {
                                setUnarchiveError(null);
                                setUnarchiveTarget(item);
                              }}
                              type="button"
                            >
                              Désarchiver
                            </button>
                          ) : (
                            <>
                              <button
                                aria-label={`Modifier ${item.name}`}
                                className="inventory-row-action"
                                disabled={loadingEditorId !== null}
                                onClick={() => void openEditForm(item)}
                                type="button"
                              >
                                {loadingEditorId === item.id
                                  ? "Chargement…"
                                  : "Modifier"}
                              </button>
                              <button
                                aria-label={`Archiver ${item.name}`}
                                className="inventory-row-action inventory-row-action-danger"
                                disabled={loadingEditorId !== null}
                                onClick={() => {
                                  setArchiveError(null);
                                  setArchiveTarget(item);
                                }}
                                type="button"
                              >
                                Archiver
                              </button>
                            </>
                          ))}
                        {canManageEquipment && (
                          <TrashRowAction
                            type="EQUIPMENT"
                            id={item.id}
                            onComplete={() => {
                              setSelectedEquipmentIds(
                                selectedEquipmentIds.filter(
                                  (id) => id !== item.id,
                                ),
                              );
                              setNotice("Équipement placé dans la corbeille.");
                              setEquipmentPage(null);
                              setLoading(true);
                              setRefreshVersion((version) => version + 1);
                            }}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && equipmentPage?.items.length === 0 && (
                <tr><td className="inventory-empty" colSpan={canManageListedEquipment ? 7 : 6}>{total === 0 ? (showArchived ? "Aucun équipement archivé." : "Aucun équipement actif n’est enregistré.") : "Aucun équipement ne correspond à ces filtres."}{total > 0 && <button type="button" onClick={resetFilters}>Effacer les filtres</button>}</td></tr>
              )}
              {loading && <tr><td className="inventory-empty" colSpan={canManageListedEquipment ? 7 : 6} role="status">Chargement des équipements…</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="inventory-pagination">
          <span aria-live="polite">{total === 0 ? "Aucun résultat" : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} sur ${total} équipements`}</span>
          <div className="pagination-actions"><button type="button" onClick={() => { setLoading(true); setPage((value) => Math.max(1, value - 1)); }} disabled={page === 1 || loading}>Précédent</button><span>{page} / {pageCount}</span><button type="button" onClick={() => { setLoading(true); setPage((value) => Math.min(pageCount, value + 1)); }} disabled={page >= pageCount || loading}>Suivant</button></div>
        </div>
      </section>
      {/* Modales de fiche, d’édition, d’état administratif et d’action groupée. */}
      {detailTarget && (
        <EquipmentDetailsDialog
          equipment={detailTarget}
          onClose={() => setDetailTarget(null)}
        />
      )}
      {canManageEquipment && characteristicsTarget && (
        <EquipmentCharacteristicsDialog
          characteristics={characteristicsTarget.characteristics}
          equipment={characteristicsTarget}
          error={characteristicsError}
          onClose={() => {
            if (!savingCharacteristics) {
              setCharacteristicsTarget(null);
              setCharacteristicsError(null);
            }
          }}
          onSubmit={saveCharacteristics}
          pending={savingCharacteristics}
        />
      )}
      {canManageEquipment && editor && (
        <EquipmentFormDialog
          categories={categoriesForEditor}
          departments={departmentsForEditor}
          error={editorError}
          initialValues={
            editor.mode === "create"
              ? EMPTY_EQUIPMENT_FORM
              : toEquipmentFormValues(editor.equipment)
          }
          key={
            editor.mode === "create"
              ? "create-equipment"
              : `edit-${editor.equipment.id}`
          }
          locations={locationsForEditor}
          mode={editor.mode}
          onClose={() => {
            if (!savingEquipment) {
              setEditor(null);
              setEditorError(null);
            }
          }}
          onSubmit={saveEquipment}
          pending={savingEquipment}
        />
      )}
      {canManageEquipment && archiveTarget && (
        <EquipmentStatusDialog
          action="archive"
          equipment={archiveTarget}
          error={archiveError}
          onClose={() => {
            if (!archivingEquipment) {
              setArchiveTarget(null);
              setArchiveError(null);
            }
          }}
          onConfirm={archiveEquipment}
          pending={archivingEquipment}
        />
      )}
      {canManageEquipment && unarchiveTarget && (
        <EquipmentStatusDialog
          action="unarchive"
          equipment={unarchiveTarget}
          error={unarchiveError}
          onClose={() => {
            if (!unarchivingEquipment) {
              setUnarchiveTarget(null);
              setUnarchiveError(null);
            }
          }}
          onConfirm={unarchiveEquipment}
          pending={unarchivingEquipment}
        />
      )}
      {canManageEquipment && bulkConfirmAction && (
        <ModalDialog
          labelledBy="inventory-bulk-confirm-title"
          className="inventory-dialog inventory-confirm-dialog"
          onClose={() => {
            if (!bulkPending) setBulkConfirmAction(null);
          }}
        >
          <div className="inventory-confirm-content">
            <div className="inventory-confirm-mark">!</div>
            <h2 id="inventory-bulk-confirm-title">
              {bulkConfirmAction === "archive"
                ? "Archiver la sélection ?"
                : bulkConfirmAction === "unarchive"
                  ? "Désarchiver la sélection ?"
                  : "Mettre la sélection à la corbeille ?"}
            </h2>
            <p>
              Cette action concerne {selectedEquipment.length} équipement
              {selectedEquipment.length === 1 ? "" : "s"} de la page actuelle.
            </p>
            <footer className="inventory-dialog-footer">
              <button
                type="button"
                className="inventory-dialog-cancel"
                disabled={bulkPending}
                onClick={() => setBulkConfirmAction(null)}
              >
                Annuler
              </button>
              <button
                type="button"
                className={
                  bulkConfirmAction !== "unarchive"
                    ? "inventory-danger-button"
                    : "inventory-confirm-button"
                }
                disabled={bulkPending || selectedEquipment.length === 0}
                onClick={() => void confirmBulkAction()}
              >
                {bulkPending ? "Traitement…" : "Confirmer"}
              </button>
            </footer>
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
