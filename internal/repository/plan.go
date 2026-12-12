package repository

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"

	"kondate-supporter/internal/model"
)

type PlanRepository struct {
	db *sql.DB
}

func NewPlanRepository(db *sql.DB) *PlanRepository {
	return &PlanRepository{db: db}
}

// planColumns はmodel.Planの各フィールドに対応するSELECT/RETURNING列。
// 末尾の2つ(markerの後)は、削除状態の材料(名前・番号順)と追加した材料(保存した順)のJSON配列で、無ければ"[]"。scanPlanが読む。
const planColumns = `id, date, meal, recipe_id, memo, servings, marker,
	(SELECT json_group_array(json_object('name', r.name, 'occurrence', r.occurrence) ORDER BY r.name, r.occurrence)
		FROM plan_removed_ingredients r WHERE r.plan_id = plans.id),
	(SELECT json_group_array(json_object('name', a.name, 'quantity', a.quantity, 'format', a.format,
			'reference_quantity', a.reference_quantity, 'reference_format', a.reference_format) ORDER BY a.position)
		FROM plan_added_ingredients a WHERE a.plan_id = plans.id)`

func scanPlan(row interface{ Scan(...any) error }) (model.Plan, error) {
	var e model.Plan
	var removed, added string
	if err := row.Scan(&e.ID, &e.Date, &e.Meal, &e.RecipeID, &e.Memo, &e.Servings, &e.Marker, &removed, &added); err != nil {
		return e, err
	}
	if err := json.Unmarshal([]byte(removed), &e.IngredientChanges.Removed); err != nil {
		return e, err
	}
	err := json.Unmarshal([]byte(added), &e.IngredientChanges.Added)
	return e, err
}

// List は毎日と候補と、from〜to(両端を含む)の日付に置いた行を返す。毎日、候補の順で、その後は日付順、
// 同じ日付の中は朝・昼・夜の順、同じエリアの中は並び順。0件のときは空スライスを返す。
func (r *PlanRepository) List(ctx context.Context, from, to string) ([]model.Plan, error) {
	rows, err := r.db.QueryContext(ctx,
		`SELECT `+planColumns+` FROM plans
		WHERE date IS NULL OR date BETWEEN ? AND ?
		ORDER BY date IS NOT NULL, date,
			CASE meal WHEN 'candidate' THEN 0 WHEN 'breakfast' THEN 1 WHEN 'lunch' THEN 2 WHEN 'dinner' THEN 3 END,
			position, id`, from, to)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	plans := []model.Plan{}
	for rows.Next() {
		e, err := scanPlan(rows)
		if err != nil {
			return nil, err
		}
		plans = append(plans, e)
	}
	return plans, rows.Err()
}

// Get は行idを返す。メモ・目印の行もそのまま返す。行が無ければErrNotFoundを返す。
func (r *PlanRepository) Get(ctx context.Context, id int64) (model.Plan, error) {
	e, err := scanPlan(r.db.QueryRowContext(ctx,
		`SELECT `+planColumns+` FROM plans WHERE id = ?`, id))
	if errors.Is(err, sql.ErrNoRows) {
		return e, ErrNotFound
	}
	return e, err
}

// Add はdateとmealのエリアの0始まりのindex番目にレシピを置き、置いた行を返す。indexが件数以上なら末尾に置く。
// dateがnilなら毎日(mealもnil)か候補(mealがcandidate)。レシピが無ければErrNotFoundを返す。
// 並び順を表すpositionは連番とは限らないので、index番目の行のpositionを探し、それ以降を1つずつずらして入れる。
func (r *PlanRepository) Add(ctx context.Context, date, meal *string, recipeID int64, index int) (model.Plan, error) {
	var e model.Plan
	err := inTx(ctx, r.db, func(tx *sql.Tx) error {
		pos, err := slotPosition(ctx, tx, date, meal, index, 0)
		if err != nil {
			return err
		}
		e, err = scanPlan(tx.QueryRowContext(ctx,
			`INSERT INTO plans (date, meal, position, recipe_id)
			SELECT ?, ?, ?, id FROM recipes WHERE id = ?
			RETURNING `+planColumns, date, meal, pos, recipeID))
		if errors.Is(err, sql.ErrNoRows) {
			return ErrNotFound
		}
		return err
	})
	return e, err
}

// AddMemo はdateとmealのエリアの0始まりのindex番目にメモを置き、置いた行を返す。置く位置の決め方はAddと同じ。
func (r *PlanRepository) AddMemo(ctx context.Context, date, meal *string, memo string, index int) (model.Plan, error) {
	var e model.Plan
	err := inTx(ctx, r.db, func(tx *sql.Tx) error {
		pos, err := slotPosition(ctx, tx, date, meal, index, 0)
		if err != nil {
			return err
		}
		e, err = scanPlan(tx.QueryRowContext(ctx,
			`INSERT INTO plans (date, meal, position, memo) VALUES (?, ?, ?, ?)
			RETURNING `+planColumns, date, meal, pos, memo))
		return err
	})
	return e, err
}

// AddMarker はdateとmealの帯の0始まりのindex番目に種類markerの目印を置き、置いた行を返す。
// 同じ種類の既存の行は、日付によらず同じトランザクションで先に消す。置く位置の決め方はAddと同じ。
func (r *PlanRepository) AddMarker(ctx context.Context, date, meal *string, marker string, index int) (model.Plan, error) {
	var e model.Plan
	err := inTx(ctx, r.db, func(tx *sql.Tx) error {
		if _, err := tx.ExecContext(ctx, `DELETE FROM plans WHERE marker = ?`, marker); err != nil {
			return err
		}
		pos, err := slotPosition(ctx, tx, date, meal, index, 0)
		if err != nil {
			return err
		}
		e, err = scanPlan(tx.QueryRowContext(ctx,
			`INSERT INTO plans (date, meal, position, marker) VALUES (?, ?, ?, ?)
			RETURNING `+planColumns, date, meal, pos, marker))
		return err
	})
	return e, err
}

// ListMarkers は置いた目印の行を返す。種類ごとに1行までなので、多くても2行。0件のときは空スライスを返す。
func (r *PlanRepository) ListMarkers(ctx context.Context) ([]model.Plan, error) {
	rows, err := r.db.QueryContext(ctx, `SELECT `+planColumns+` FROM plans WHERE marker IS NOT NULL`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	plans := []model.Plan{}
	for rows.Next() {
		e, err := scanPlan(rows)
		if err != nil {
			return nil, err
		}
		plans = append(plans, e)
	}
	return plans, rows.Err()
}

// slotPosition はdateとmealのエリアの0始まりのindex番目に入れるためのpositionを返す。index番目以降の行は1つずつずらす。
// indexが件数以上なら末尾のpositionを返す。excludeIDの行は並びに数えない(動かす行自身を除くため。Addは0を渡す)。
func slotPosition(ctx context.Context, tx *sql.Tx, date, meal *string, index int, excludeID int64) (int64, error) {
	var pos int64
	err := tx.QueryRowContext(ctx,
		`SELECT position FROM plans WHERE date IS ? AND meal IS ? AND id <> ? ORDER BY position, id LIMIT 1 OFFSET ?`,
		date, meal, excludeID, index).Scan(&pos)
	switch {
	case err == nil:
		_, err = tx.ExecContext(ctx,
			`UPDATE plans SET position = position + 1 WHERE date IS ? AND meal IS ? AND position >= ? AND id <> ?`,
			date, meal, pos, excludeID)
	case errors.Is(err, sql.ErrNoRows):
		err = tx.QueryRowContext(ctx,
			`SELECT COALESCE(MAX(position) + 1, 0) FROM plans WHERE date IS ? AND meal IS ? AND id <> ?`,
			date, meal, excludeID).Scan(&pos)
	}
	return pos, err
}

// Move は行idをdateとmealのエリアのindex番目へ動かし、動かした行を返す。indexは動かす行自身を除いた並びでの位置。
// 同じエリアなら並べ替えになる。行が無ければErrNotFoundを返す。
func (r *PlanRepository) Move(ctx context.Context, id int64, date, meal *string, index int) (model.Plan, error) {
	var e model.Plan
	err := inTx(ctx, r.db, func(tx *sql.Tx) error {
		pos, err := slotPosition(ctx, tx, date, meal, index, id)
		if err != nil {
			return err
		}
		e, err = scanPlan(tx.QueryRowContext(ctx,
			`UPDATE plans SET date = ?, meal = ?, position = ? WHERE id = ? RETURNING `+planColumns,
			date, meal, pos, id))
		if errors.Is(err, sql.ErrNoRows) {
			return ErrNotFound
		}
		return err
	})
	return e, err
}

// Swap は2つのエリア(fromDate・fromMealとtoDate・toMeal)にある行のdateとmealをまとめて入れ替える。
// positionは変えないので、それぞれのエリアの中の並び順は保たれる。片方が空なら、もう片方の行を移すだけになる。
// 1文のUPDATEで、SETの右辺は更新前の値で評価されるため、2つの列を同時に入れ替えられる。
func (r *PlanRepository) Swap(ctx context.Context, fromDate, fromMeal, toDate, toMeal string) error {
	_, err := r.db.ExecContext(ctx,
		`UPDATE plans SET
			date = CASE WHEN date IS ? AND meal IS ? THEN ? ELSE ? END,
			meal = CASE WHEN date IS ? AND meal IS ? THEN ? ELSE ? END
		WHERE (date IS ? AND meal IS ?) OR (date IS ? AND meal IS ?)`,
		fromDate, fromMeal, toDate, fromDate,
		fromDate, fromMeal, toMeal, fromMeal,
		fromDate, fromMeal, toDate, toMeal)
	return err
}

// UpdateMemo はメモの行idの文を書き換え、書き換えた行を返す。行が無いときとレシピ・目印の行のときはErrNotFoundを返す。
func (r *PlanRepository) UpdateMemo(ctx context.Context, id int64, memo string) (model.Plan, error) {
	e, err := scanPlan(r.db.QueryRowContext(ctx,
		`UPDATE plans SET memo = ? WHERE id = ? AND memo IS NOT NULL RETURNING `+planColumns, memo, id))
	if errors.Is(err, sql.ErrNoRows) {
		return e, ErrNotFound
	}
	return e, err
}

// UpdateServings はレシピの行idの献立の人数を書き換え、書き換えた行を返す。servingsがnilならレシピの人数に戻す。
// 行が無いときとメモ・目印の行のときはErrNotFoundを返す。
func (r *PlanRepository) UpdateServings(ctx context.Context, id int64, servings *float64) (model.Plan, error) {
	e, err := scanPlan(r.db.QueryRowContext(ctx,
		`UPDATE plans SET servings = ? WHERE id = ? AND recipe_id IS NOT NULL RETURNING `+planColumns, servings, id))
	if errors.Is(err, sql.ErrNoRows) {
		return e, ErrNotFound
	}
	return e, err
}

// ErrMemoRemoved はメモの行に削除状態の材料を保存しようとしたことを表す。
var ErrMemoRemoved = errors.New("removed ingredients on memo")

// UpdateIngredientChanges はレシピかメモの行idの材料の変更を丸ごと置き換え、置き換えた行を返す。
// addedは並び順どおりに保存する。行が無いときと目印の行のときはErrNotFoundを、
// メモの行でremovedが空でないときはErrMemoRemovedを返す。
func (r *PlanRepository) UpdateIngredientChanges(ctx context.Context, id int64, removed []model.RemovedIngredient, added []model.Ingredient) (model.Plan, error) {
	var e model.Plan
	err := inTx(ctx, r.db, func(tx *sql.Tx) error {
		var isMemo bool
		err := tx.QueryRowContext(ctx,
			`SELECT memo IS NOT NULL FROM plans WHERE id = ? AND (recipe_id IS NOT NULL OR memo IS NOT NULL)`, id).Scan(&isMemo)
		if errors.Is(err, sql.ErrNoRows) {
			return ErrNotFound
		}
		if err != nil {
			return err
		}
		if isMemo && len(removed) > 0 {
			return ErrMemoRemoved
		}
		if _, err := tx.ExecContext(ctx, `DELETE FROM plan_removed_ingredients WHERE plan_id = ?`, id); err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, `DELETE FROM plan_added_ingredients WHERE plan_id = ?`, id); err != nil {
			return err
		}
		for _, rm := range removed {
			if _, err := tx.ExecContext(ctx,
				`INSERT INTO plan_removed_ingredients (plan_id, name, occurrence) VALUES (?, ?, ?)`,
				id, rm.Name, rm.Occurrence); err != nil {
				return err
			}
		}
		for i, ing := range added {
			if _, err := tx.ExecContext(ctx,
				`INSERT INTO plan_added_ingredients (plan_id, position, name, quantity, format, reference_quantity, reference_format) VALUES (?, ?, ?, ?, ?, ?, ?)`,
				id, i, ing.Name, ing.Quantity, ing.Format, ing.ReferenceQuantity, ing.ReferenceFormat); err != nil {
				return err
			}
		}
		e, err = scanPlan(tx.QueryRowContext(ctx, `SELECT `+planColumns+` FROM plans WHERE id = ?`, id))
		return err
	})
	return e, err
}

// Delete は行idを献立から外す。行が無くてもエラーにしない。
func (r *PlanRepository) Delete(ctx context.Context, id int64) error {
	_, err := r.db.ExecContext(ctx, `DELETE FROM plans WHERE id = ?`, id)
	return err
}
