CREATE TABLE recipe_bodies_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    text TEXT NOT NULL,
    image_version INTEGER NOT NULL DEFAULT 0,
    image BLOB
);

INSERT INTO recipe_bodies_new (recipe_id, position, text)
    SELECT recipe_id, position, text FROM recipe_bodies ORDER BY recipe_id, position;

DROP TABLE recipe_bodies;
ALTER TABLE recipe_bodies_new RENAME TO recipe_bodies;
CREATE INDEX recipe_bodies_recipe_position ON recipe_bodies (recipe_id, position);
