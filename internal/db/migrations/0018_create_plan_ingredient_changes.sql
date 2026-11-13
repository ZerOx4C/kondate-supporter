CREATE TABLE plan_removed_ingredients (
    plan_id    INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    occurrence INTEGER NOT NULL,
    PRIMARY KEY (plan_id, name, occurrence)
);

CREATE TABLE plan_added_ingredients (
    plan_id            INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    position           INTEGER NOT NULL,
    name               TEXT NOT NULL,
    quantity           REAL,
    format             TEXT NOT NULL,
    reference_quantity REAL,
    reference_format   TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (plan_id, position)
);
