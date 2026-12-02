# PEEX Inventory - Conception UML

Ce dossier derive les livrables UML et de modelisation des donnees du cahier des charges PEEX Inventory.

## Livrables

- [Diagramme de cas d'utilisation](./use-cases.md)
- [Diagramme de classes](./class-diagram.md)
- [Modele conceptuel de donnees](./mcd.md)
- [Modele logique de donnees](./mld.md)
- [Script PostgreSQL](../../database/schema.sql)

## Hypotheses metier validees avec PEEX Exchange

1. Les cinq droits sont `ADMIN`, `RESPONSABLE`, `SUPERVISEUR`, `AGENT` et `TECHNICIEN`.
2. Les permissions fines exprimees comme « selon droit » seront representees par des permissions configurables.
3. Les statuts des interventions et des equipements sont conserves comme des enumerations applicatives.
4. Les affectations aux departements et aux localisations utilisent `beneficiaryType`, sans affectation directe a un employe pour ces cas.
5. Une affectation active peut etre identifiee par `returnedAt IS NULL` et `status = ACTIVE`.
