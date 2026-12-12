package service

import (
	"context"
	"errors"
	"strings"
	"time"

	"kondate-supporter/internal/model"
	"kondate-supporter/internal/repository"
)

var (
	ErrDateInvalid   = errors.New("日付が不正です")
	ErrPeriodInvalid = errors.New("期間が不正です")
	ErrMealInvalid   = errors.New("時間帯が不正です")

	ErrSwapSameArea = errors.New("入れ替え元と入れ替え先が同じです")

	ErrMemoRequired = errors.New("メモを入力してください")

	ErrPlanServingsInvalid = errors.New("人数は0.1〜99の、小数第1位までの数にしてください")

	ErrPlanNotFound = errors.New("献立に置いたものが見つかりません")

	ErrMarkerArea = errors.New("在庫確認と買い物は日付の朝・昼・夜にだけ置けます")

	// ErrPlanRequestInvalid はメモの行に削除状態の材料を送ったときなど、リクエストの形が行と合わないことを表す。
	ErrPlanRequestInvalid = errors.New("リクエストの形式が不正です")
)

const dateLayout = "2006-01-02"

const (
	mealBreakfast = "breakfast"
	mealLunch     = "lunch"
	mealDinner    = "dinner"

	// mealCandidate は日付の無い行だけが取る、献立の候補を表すmeal。
	mealCandidate = "candidate"

	// MarkerInventory・MarkerShopping は目印の種類。在庫確認と買い物。
	MarkerInventory = "inventory"
	MarkerShopping  = "shopping"
)

// PlanMarkers は置いた目印を種類ごとに持つ。置いていない種類はnil。
type PlanMarkers struct {
	Inventory *model.Plan `json:"inventory"`
	Shopping  *model.Plan `json:"shopping"`
}

type PlanService struct {
	repo *repository.PlanRepository
}

func NewPlanService(repo *repository.PlanRepository) *PlanService {
	return &PlanService{repo: repo}
}

// List は毎日と候補と、from〜toの日付に置いた行を返す。from・toは実在する"YYYY-MM-DD"だけ受け付ける。
func (s *PlanService) List(ctx context.Context, from, to string) ([]model.Plan, error) {
	f, err := time.Parse(dateLayout, from)
	if err != nil {
		return nil, ErrDateInvalid
	}
	t, err := time.Parse(dateLayout, to)
	if err != nil {
		return nil, ErrDateInvalid
	}
	if f.After(t) {
		return nil, ErrPeriodInvalid
	}
	return s.repo.List(ctx, from, to)
}

// Get は置いた行idを返す。メモ・目印の行もそのまま返す。
func (s *PlanService) Get(ctx context.Context, id int64) (model.Plan, error) {
	e, err := s.repo.Get(ctx, id)
	if errors.Is(err, repository.ErrNotFound) {
		return e, ErrPlanNotFound
	}
	return e, err
}

// checkArea はdateとmealの組を検査し、保存するmealを返す。
// 日付の無い行は、mealが無ければ毎日、candidateなら候補で、朝・昼・夜は付けられない。
// 日付の行は朝・昼・夜のどれかが要り、candidateは付けられない。
func checkArea(date, meal *string) (*string, error) {
	if date == nil {
		if meal != nil && *meal != mealCandidate {
			return nil, ErrMealInvalid
		}
		return meal, nil
	}
	if _, err := time.Parse(dateLayout, *date); err != nil {
		return nil, ErrDateInvalid
	}
	if meal == nil {
		return nil, ErrMealInvalid
	}
	switch *meal {
	case mealBreakfast, mealLunch, mealDinner:
		return meal, nil
	}
	return nil, ErrMealInvalid
}

// Add はdateとmealのエリアのindex番目にレシピを置く。dateがnilなら毎日(mealもnil)か候補(mealがcandidate)。
// indexが負なら先頭に置く。
func (s *PlanService) Add(ctx context.Context, date, meal *string, recipeID int64, index int) (model.Plan, error) {
	meal, err := checkArea(date, meal)
	if err != nil {
		return model.Plan{}, err
	}
	if index < 0 {
		index = 0
	}
	e, err := s.repo.Add(ctx, date, meal, recipeID, index)
	return e, convertErr(err)
}

// AddMemo はdateとmealのエリアのindex番目にメモを置く。メモは前後の空白を除いて保存し、空なら置かない。
// 置き先とindexの扱いはAddと同じ。
func (s *PlanService) AddMemo(ctx context.Context, date, meal *string, memo string, index int) (model.Plan, error) {
	meal, err := checkArea(date, meal)
	if err != nil {
		return model.Plan{}, err
	}
	memo = strings.TrimSpace(memo)
	if memo == "" {
		return model.Plan{}, ErrMemoRequired
	}
	if index < 0 {
		index = 0
	}
	return s.repo.AddMemo(ctx, date, meal, memo, index)
}

// AddMarker はdateとmealの帯のindex番目に種類markerの目印を置き、同じ種類の既存の目印を(日付によらず)外す。
// markerはMarkerInventoryかMarkerShoppingで、呼び出し側で検査済みとする。置けるのは日付の朝・昼・夜だけ。
// indexが負なら先頭に置く。
func (s *PlanService) AddMarker(ctx context.Context, date, meal *string, marker string, index int) (model.Plan, error) {
	if date == nil || !isDateMeal(meal) {
		return model.Plan{}, ErrMarkerArea
	}
	if _, err := checkArea(date, meal); err != nil {
		return model.Plan{}, err
	}
	if index < 0 {
		index = 0
	}
	return s.repo.AddMarker(ctx, date, meal, marker, index)
}

// isDateMeal はmealが日付の行の朝・昼・夜のどれかかを返す。
func isDateMeal(meal *string) bool {
	if meal == nil {
		return false
	}
	switch *meal {
	case mealBreakfast, mealLunch, mealDinner:
		return true
	}
	return false
}

// Markers は置いた目印を種類ごとに返す。
func (s *PlanService) Markers(ctx context.Context) (PlanMarkers, error) {
	var m PlanMarkers
	plans, err := s.repo.ListMarkers(ctx)
	if err != nil {
		return m, err
	}
	for i := range plans {
		switch *plans[i].Marker {
		case MarkerInventory:
			m.Inventory = &plans[i]
		case MarkerShopping:
			m.Shopping = &plans[i]
		}
	}
	return m, nil
}

// Move は置いた行idをdateとmealのエリアのindex番目へ動かす。indexは動かす行を除いた並びでの位置で、負なら先頭になる。
func (s *PlanService) Move(ctx context.Context, id int64, date, meal *string, index int) (model.Plan, error) {
	meal, err := checkArea(date, meal)
	if err != nil {
		return model.Plan{}, err
	}
	// 目印の行は毎日・候補へ動かせない。行が無いときはrepo.Moveが見つからない誤りを返す
	if date == nil {
		cur, err := s.repo.Get(ctx, id)
		if err == nil && cur.Marker != nil {
			return model.Plan{}, ErrMarkerArea
		}
		if err != nil && !errors.Is(err, repository.ErrNotFound) {
			return model.Plan{}, err
		}
	}
	if index < 0 {
		index = 0
	}
	e, err := s.repo.Move(ctx, id, date, meal, index)
	if errors.Is(err, repository.ErrNotFound) {
		return e, ErrPlanNotFound
	}
	return e, err
}

// checkDateArea は日付の行の朝・昼・夜のエリアだけを受け付ける。毎日・候補は日付が無いので日付の誤りにする。
func checkDateArea(date, meal *string) error {
	if date == nil {
		return ErrDateInvalid
	}
	_, err := checkArea(date, meal)
	return err
}

// Swap は2つのエリアの中身(レシピ・メモ・目印の全行)をまとめて入れ替える。
// どちらも日付の行の朝・昼・夜だけで、同じエリアどうしは受け付けない。片方が空なら、もう片方の行を移すだけになる。
func (s *PlanService) Swap(ctx context.Context, fromDate, fromMeal, toDate, toMeal *string) error {
	if err := checkDateArea(fromDate, fromMeal); err != nil {
		return err
	}
	if err := checkDateArea(toDate, toMeal); err != nil {
		return err
	}
	if *fromDate == *toDate && *fromMeal == *toMeal {
		return ErrSwapSameArea
	}
	return s.repo.Swap(ctx, *fromDate, *fromMeal, *toDate, *toMeal)
}

// UpdateMemo はメモの行idの文を書き換える。前後の空白を除いて保存し、空なら書き換えない。
func (s *PlanService) UpdateMemo(ctx context.Context, id int64, memo string) (model.Plan, error) {
	memo = strings.TrimSpace(memo)
	if memo == "" {
		return model.Plan{}, ErrMemoRequired
	}
	e, err := s.repo.UpdateMemo(ctx, id, memo)
	if errors.Is(err, repository.ErrNotFound) {
		return e, ErrPlanNotFound
	}
	return e, err
}

// UpdateServings はレシピの行idの献立の人数を書き換える。nilはレシピの人数に戻す。
// 0.1〜99の範囲外や、小数第2位以下を含む数は書き換えない。
func (s *PlanService) UpdateServings(ctx context.Context, id int64, servings *float64) (model.Plan, error) {
	if servings != nil && (*servings < minPlanServings || *servings > maxServings || !isTenths(*servings)) {
		return model.Plan{}, ErrPlanServingsInvalid
	}
	e, err := s.repo.UpdateServings(ctx, id, servings)
	if errors.Is(err, repository.ErrNotFound) {
		return e, ErrPlanNotFound
	}
	return e, err
}

// UpdateIngredientChanges はレシピかメモの行idの材料の変更を丸ごと置き換える。
// addedはレシピの材料と同じ規則で検査し(行番号はaddedでの番号)、removedは同じ組を1つにまとめる。
// 検査の誤りは行の有無より先に返す。メモの行でremovedが空でないときは、行の種類が要るので行の有無の後にErrPlanRequestInvalidを返す。
func (s *PlanService) UpdateIngredientChanges(ctx context.Context, id int64, removed []model.RemovedIngredient, added []IngredientInput) (model.Plan, error) {
	ings, err := normalizeIngredients(added)
	if err != nil {
		return model.Plan{}, err
	}
	seen := map[model.RemovedIngredient]bool{}
	uniq := []model.RemovedIngredient{}
	for _, rm := range removed {
		if !seen[rm] {
			seen[rm] = true
			uniq = append(uniq, rm)
		}
	}
	e, err := s.repo.UpdateIngredientChanges(ctx, id, uniq, ings)
	if errors.Is(err, repository.ErrNotFound) {
		return e, ErrPlanNotFound
	}
	if errors.Is(err, repository.ErrMemoRemoved) {
		return e, ErrPlanRequestInvalid
	}
	return e, err
}

// Delete は置いた行idを献立から外す。レシピは変えない。
func (s *PlanService) Delete(ctx context.Context, id int64) error {
	return s.repo.Delete(ctx, id)
}
