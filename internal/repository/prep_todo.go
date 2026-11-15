package repository

import (
	"context"
	"database/sql"
	"errors"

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
	rows, err := r.db.QueryContext(ctx, `SELECT id, text, last_checked_at FROM prep_todos ORDER BY position, id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	todos := []model.PrepTodo{}
	for rows.Next() {
		var t model.PrepTodo
		if err := rows.Scan(&t.ID, &t.Text, &t.LastCheckedAt); err != nil {
			return nil, err
		}
		todos = append(todos, t)
	}
	return todos, rows.Err()
}

// Replace は前日準備を渡した配列に丸ごと置き換え、置き換え後の一覧を渡した順に返す。
// IDのある要素は既存の行の文と並び順を書き換えて残し、無い要素は新しく作り、渡されなかった行は消す。
// チェックの時刻は変えない。知らないIDがあればErrNotFoundを返す(何も変えない)。0件のときは空スライスを返す。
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
				if err := tx.QueryRowContext(ctx,
					`UPDATE prep_todos SET position = ?, text = ? WHERE id = ? RETURNING last_checked_at`,
					i, it.Text, t.ID).Scan(&t.LastCheckedAt); err != nil {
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

// Check は前日準備の1件にチェックを付ける。直前の時刻を previous_checked_at へ移し、last_checked_at を now にして、更新後の1件を返す。
// SETの右辺は更新前の値で計算されるので1文で移せる。行が無ければErrNotFoundを返す。
func (r *PrepTodoRepository) Check(ctx context.Context, id int64, now string) (model.PrepTodo, error) {
	return r.updateChecked(ctx, `UPDATE prep_todos SET previous_checked_at = last_checked_at, last_checked_at = ? WHERE id = ? RETURNING id, text, last_checked_at`, now, id)
}

// Uncheck は前日準備の1件のチェックを外す。last_checked_at を previous_checked_at に戻し、previous_checked_at をNULLにして、更新後の1件を返す。
// 行が無ければErrNotFoundを返す。
func (r *PrepTodoRepository) Uncheck(ctx context.Context, id int64) (model.PrepTodo, error) {
	return r.updateChecked(ctx, `UPDATE prep_todos SET last_checked_at = previous_checked_at, previous_checked_at = NULL WHERE id = ? RETURNING id, text, last_checked_at`, id)
}

func (r *PrepTodoRepository) updateChecked(ctx context.Context, query string, args ...any) (model.PrepTodo, error) {
	var t model.PrepTodo
	err := r.db.QueryRowContext(ctx, query, args...).Scan(&t.ID, &t.Text, &t.LastCheckedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return model.PrepTodo{}, ErrNotFound
	}
	return t, err
}
