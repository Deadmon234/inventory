# Diagramme des cas d'utilisation

```mermaid
flowchart LR
    ADMIN((Administrateur))
    RESPONSABLE((Responsable))
    SUPERVISEUR((Superviseur))
    AGENT((Agent))
    TECHNICIEN((Technicien))

    subgraph AUTH["Authentification"]
        UC1["Se connecter"]
        UC2["Se deconnecter"]
        UC3["Reinitialiser le mot de passe"]
    end

    subgraph INVENTORY["Inventaire"]
        UC4["Consulter l'inventaire"]
        UC5["Ajouter un equipement"]
        UC6["Modifier un equipement"]
        UC7["Archiver un equipement"]
        UC8["Rechercher et filtrer"]
        UC9["Consulter la fiche et l'historique"]
    end

    subgraph REFERENCES["Donnees de reference"]
        UC10["Gerer les categories"]
        UC11["Gerer les departements"]
        UC12["Gerer les employes"]
        UC13["Gerer les localisations"]
        UC14["Gerer les utilisateurs et roles"]
    end

    subgraph ASSIGN["Affectations"]
        UC15["Affecter une ressource"]
        UC16["Restituer une ressource"]
        UC17["Consulter les affectations"]
    end

    subgraph INCIDENT["Incidents"]
        UC18["Declarer une panne"]
        UC19["Suivre un incident"]
        UC20["Diagnostiquer un incident"]
        UC21["Cloturer un incident"]
    end

    subgraph MAINT["Maintenance"]
        UC22["Creer une intervention"]
        UC23["Enregistrer le diagnostic"]
        UC24["Enregistrer les actions et pieces"]
        UC25["Mettre l'equipement a jour"]
    end

    subgraph REPORT["Pilotage"]
        UC26["Consulter le tableau de bord"]
        UC27["Generer un rapport"]
        UC28["Exporter en PDF ou Excel"]
        UC29["Consulter les journaux d'activite"]
    end

    ADMIN --> UC1
    ADMIN --> UC5
    ADMIN --> UC6
    ADMIN --> UC7
    ADMIN --> UC10
    ADMIN --> UC11
    ADMIN --> UC12
    ADMIN --> UC13
    ADMIN --> UC14
    ADMIN --> UC15
    ADMIN --> UC16
    ADMIN --> UC29

    RESPONSABLE --> UC4
    RESPONSABLE --> UC15
    RESPONSABLE --> UC17
    RESPONSABLE --> UC19
    RESPONSABLE --> UC26
    RESPONSABLE --> UC27
    RESPONSABLE --> UC28

    SUPERVISEUR --> UC4
    SUPERVISEUR --> UC8
    SUPERVISEUR --> UC17
    SUPERVISEUR --> UC18
    SUPERVISEUR --> UC19
    SUPERVISEUR --> UC27

    AGENT --> UC9
    AGENT --> UC17
    AGENT --> UC18
    AGENT --> UC19
    AGENT --> UC16

    TECHNICIEN --> UC4
    TECHNICIEN --> UC18
    TECHNICIEN --> UC20
    TECHNICIEN --> UC21
    TECHNICIEN --> UC22
    TECHNICIEN --> UC23
    TECHNICIEN --> UC24
    TECHNICIEN --> UC25

    UC18 -. "creer" .-> UC19
    UC20 -. "inclure" .-> UC22
    UC22 -. "inclure" .-> UC23
    UC22 -. "inclure" .-> UC24
    UC24 -. "declencher" .-> UC25
    UC15 -. "historiser" .-> UC9
    UC16 -. "historiser" .-> UC9
    UC27 -. "inclure" .-> UC28

    ADMIN -.-> UC1
    RESPONSABLE -.-> UC1
    SUPERVISEUR -.-> UC1
    AGENT -.-> UC1
    TECHNICIEN -.-> UC1
```

## Cas d'utilisation prioritaires

1. Authentification et controle des permissions.
2. Enregistrement d'un equipement.
3. Affectation et restitution avec historique.
4. Declaration et traitement d'un incident.
5. Intervention de maintenance.
6. Tableau de bord et rapports.
