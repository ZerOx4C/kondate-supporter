CREATE TABLE recipe_bodies (
    recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    text TEXT NOT NULL,
    PRIMARY KEY (recipe_id, position)
);

INSERT INTO recipe_bodies (recipe_id, position, text)
    SELECT id, 0, body FROM recipes WHERE trim(body, ' ' || char(9, 10, 13, 12288)) <> '';

ALTER TABLE recipes DROP COLUMN body;
