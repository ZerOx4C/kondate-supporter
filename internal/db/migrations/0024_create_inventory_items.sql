CREATE TABLE inventory_items (
    position INTEGER NOT NULL PRIMARY KEY,
    name     TEXT NOT NULL,
    quantity REAL,
    format   TEXT NOT NULL,
    memo     TEXT NOT NULL DEFAULT ''
);
