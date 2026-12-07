CREATE SEQUENCE "equipment_inventory_code_seq" AS BIGINT;

SELECT setval(
    '"equipment_inventory_code_seq"',
    COALESCE(
        MAX((substring("code" FROM '^PEEX-([0-9]{1,18})$'))::BIGINT),
        0
    ) + 1,
    false
)
FROM "equipments";
