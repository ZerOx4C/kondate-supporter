package repository

import (
	"context"
	"database/sql"

	"kondate-supporter/internal/model"
)

type IngredientSettingRepository struct {
	db *sql.DB
}

func NewIngredientSettingRepository(db *sql.DB) *IngredientSettingRepository {
	return &IngredientSettingRepository{db: db}
}

// List は材料名ごとの設定を名前順に返す。0件のときは空スライスを返す。
func (r *IngredientSettingRepository) List(ctx context.Context) ([]model.IngredientSetting, error) {
	rows, err := r.db.QueryContext(ctx, `SELECT name, unit FROM ingredient_settings ORDER BY name`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	settings := []model.IngredientSetting{}
	for rows.Next() {
		var s model.IngredientSetting
		if err := rows.Scan(&s.Name, &s.Unit); err != nil {
			return nil, err
		}
		settings = append(settings, s)
	}
	return settings, rows.Err()
}

// SaveUnit は材料名の集計の単位を保存する。設定の行が無ければ作る。
func (r *IngredientSettingRepository) SaveUnit(ctx context.Context, name, unit string) (model.IngredientSetting, error) {
	var s model.IngredientSetting
	err := r.db.QueryRowContext(ctx,
		`INSERT INTO ingredient_settings (name, unit) VALUES (?, ?)
		ON CONFLICT(name) DO UPDATE SET unit = excluded.unit
		RETURNING name, unit`, name, unit).Scan(&s.Name, &s.Unit)
	return s, err
}
