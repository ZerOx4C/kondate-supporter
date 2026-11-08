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
	rows, err := r.db.QueryContext(ctx, `SELECT name, unit, sort_order, hidden FROM ingredient_settings ORDER BY name`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	settings := []model.IngredientSetting{}
	for rows.Next() {
		var s model.IngredientSetting
		if err := rows.Scan(&s.Name, &s.Unit, &s.SortOrder, &s.Hidden); err != nil {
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
		RETURNING name, unit, sort_order, hidden`, name, unit).Scan(&s.Name, &s.Unit, &s.SortOrder, &s.Hidden)
	return s, err
}

// SaveHidden は材料名の集計の非表示を保存する。設定の行が無ければ作る。
func (r *IngredientSettingRepository) SaveHidden(ctx context.Context, name string, hidden bool) (model.IngredientSetting, error) {
	var s model.IngredientSetting
	err := r.db.QueryRowContext(ctx,
		`INSERT INTO ingredient_settings (name, hidden) VALUES (?, ?)
		ON CONFLICT(name) DO UPDATE SET hidden = excluded.hidden
		RETURNING name, unit, sort_order, hidden`, name, hidden).Scan(&s.Name, &s.Unit, &s.SortOrder, &s.Hidden)
	return s, err
}

// SaveSortOrders は材料名ごとの集計の表示順を1トランザクションで保存し、保存した設定を渡した順に返す。
// 設定の行が無ければ作る。0件のときは空スライスを返す。
func (r *IngredientSettingRepository) SaveSortOrders(ctx context.Context, orders []model.IngredientSortOrder) ([]model.IngredientSetting, error) {
	saved := make([]model.IngredientSetting, 0, len(orders))
	err := inTx(ctx, r.db, func(tx *sql.Tx) error {
		for _, o := range orders {
			var s model.IngredientSetting
			if err := tx.QueryRowContext(ctx,
				`INSERT INTO ingredient_settings (name, sort_order) VALUES (?, ?)
				ON CONFLICT(name) DO UPDATE SET sort_order = excluded.sort_order
				RETURNING name, unit, sort_order, hidden`, o.Name, o.SortOrder).Scan(&s.Name, &s.Unit, &s.SortOrder, &s.Hidden); err != nil {
				return err
			}
			saved = append(saved, s)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return saved, nil
}
