CREATE TABLE plans_new (
    id        INTEGER PRIMARY KEY,
    date      TEXT,
    meal      TEXT,
    position  INTEGER NOT NULL,
    recipe_id INTEGER REFERENCES recipes(id) ON DELETE CASCADE,
    memo      TEXT,
    servings  INTEGER,
    marker    TEXT,
    CHECK (((recipe_id IS NOT NULL) + (memo IS NOT NULL) + (marker IS NOT NULL)) = 1),
    CHECK (marker IS NULL OR marker IN ('inventory', 'shopping')),
    CHECK (marker IS NULL OR (date IS NOT NULL AND meal IN ('breakfast', 'lunch', 'dinner')))
);

INSERT INTO plans_new (id, date, meal, position, recipe_id, memo, servings)
    SELECT id, date, meal, position, recipe_id, memo, servings FROM plans ORDER BY id;

DROP TABLE plans;
ALTER TABLE plans_new RENAME TO plans;
CREATE INDEX plans_date_meal_position ON plans(date, meal, position);
CREATE UNIQUE INDEX plans_marker ON plans(marker) WHERE marker IS NOT NULL;
