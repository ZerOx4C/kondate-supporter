CREATE TABLE recipes_new (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    cooked_count  INTEGER NOT NULL DEFAULT 0,
    servings      INTEGER NOT NULL DEFAULT 0,
    image_version INTEGER NOT NULL DEFAULT 0,
    image         BLOB
);

INSERT INTO recipes_new (id, name, cooked_count, servings, image_version, image)
    SELECT id, name, cooked_count, servings, image_version, image FROM recipes ORDER BY id;

DROP TABLE recipes;
ALTER TABLE recipes_new RENAME TO recipes;
