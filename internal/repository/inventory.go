package repository

import (
	"context"
	"database/sql"

	"kondate-supporter/internal/model"
)

type InventoryRepository struct {
	db *sql.DB
}

func NewInventoryRepository(db *sql.DB) *InventoryRepository {
	return &InventoryRepository{db: db}
}

// List は在庫を並び順で返す。0件のときは空スライスを返す。
func (r *InventoryRepository) List(ctx context.Context) ([]model.InventoryItem, error) {
	rows, err := r.db.QueryContext(ctx, `SELECT name, quantity, format, memo FROM inventory_items ORDER BY position`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := []model.InventoryItem{}
	for rows.Next() {
		var it model.InventoryItem
		if err := rows.Scan(&it.Name, &it.Quantity, &it.Format, &it.Memo); err != nil {
			return nil, err
		}
		items = append(items, it)
	}
	return items, rows.Err()
}

// Replace は在庫を渡した配列に丸ごと置き換え(全行を消して渡した順に入れ直す)、渡した配列を返す。
// 0件のときは空スライスを返す。
func (r *InventoryRepository) Replace(ctx context.Context, items []model.InventoryItem) ([]model.InventoryItem, error) {
	err := inTx(ctx, r.db, func(tx *sql.Tx) error {
		if _, err := tx.ExecContext(ctx, `DELETE FROM inventory_items`); err != nil {
			return err
		}
		for i, it := range items {
			if _, err := tx.ExecContext(ctx,
				`INSERT INTO inventory_items (position, name, quantity, format, memo) VALUES (?, ?, ?, ?, ?)`,
				i, it.Name, it.Quantity, it.Format, it.Memo); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	if items == nil {
		items = []model.InventoryItem{}
	}
	return items, nil
}
