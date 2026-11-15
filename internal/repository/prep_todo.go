package repository

import (
	"context"
	"database/sql"

	"kondate-supporter/internal/model"
)

type PrepTodoRepository struct {
	db *sql.DB
}

func NewPrepTodoRepository(db *sql.DB) *PrepTodoRepository {
	return &PrepTodoRepository{db: db}
}

// List は前日準備を並び順で返す。0件のときは空スライスを返す。
func (r *PrepTodoRepository) List(ctx context.Context) ([]model.PrepTodo, error) {
	rows, err := r.db.QueryContext(ctx, `SELECT id, text FROM prep_todos ORDER BY position, id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	todos := []model.PrepTodo{}
	for rows.Next() {
		var t model.PrepTodo
		if err := rows.Scan(&t.ID, &t.Text); err != nil {
			return nil, err
		}
		todos = append(todos, t)
	}
	return todos, rows.Err()
}

// Replace は前日準備を渡した配列に丸ごと置き換え、置き換え後の一覧を渡した順に返す。
// IDのある要素は既存の行の文と並び順を書き換えて残し、無い要素は新しく作り、渡されなかった行は消す。
// 知らないIDがあればErrNotFoundを返す(何も変えない)。0件のときは空スライスを返す。
func (r *PrepTodoRepository) Replace(ctx context.Context, items []model.PrepTodoInput) ([]model.PrepTodo, error) {
	saved := make([]model.PrepTodo, 0, len(items))
	err := inTx(ctx, r.db, func(tx *sql.Tx) error {
		existing := map[int64]bool{}
		rows, err := tx.QueryContext(ctx, `SELECT id FROM prep_todos`)
		if err != nil {
			return err
		}
		for rows.Next() {
			var id int64
			if err := rows.Scan(&id); err != nil {
				rows.Close()
				return err
			}
			existing[id] = true
		}
		if err := rows.Err(); err != nil {
			rows.Close()
			return err
		}
		rows.Close()

		kept := map[int64]bool{}
		for _, it := range items {
			if it.ID == nil {
				continue
			}
			if !existing[*it.ID] {
				return ErrNotFound
			}
			kept[*it.ID] = true
		}
		for id := range existing {
			if kept[id] {
				continue
			}
			if _, err := tx.ExecContext(ctx, `DELETE FROM prep_todos WHERE id = ?`, id); err != nil {
				return err
			}
		}
		for i, it := range items {
			t := model.PrepTodo{Text: it.Text}
			if it.ID != nil {
				t.ID = *it.ID
				if _, err := tx.ExecContext(ctx, `UPDATE prep_todos SET position = ?, text = ? WHERE id = ?`, i, it.Text, t.ID); err != nil {
					return err
				}
			} else if err := tx.QueryRowContext(ctx,
				`INSERT INTO prep_todos (position, text) VALUES (?, ?) RETURNING id`, i, it.Text).Scan(&t.ID); err != nil {
				return err
			}
			saved = append(saved, t)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return saved, nil
}
