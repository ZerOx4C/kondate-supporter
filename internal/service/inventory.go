package service

import (
	"context"
	"fmt"
	"strings"

	"kondate-supporter/internal/model"
	"kondate-supporter/internal/repository"
)

// InventoryError は不正だった在庫の行。Rowは送られた配列での1始まりの行番号(どれも空で捨てた行も数える)。
// Unwrapを持たせないのは、ErrNameRequiredを包んでもレシピ名のエラーとして扱われないようにするため(IngredientErrorと同じ)。
type InventoryError struct {
	Row int
	Err error
}

func (e *InventoryError) Error() string {
	return fmt.Sprintf("在庫%d行目: %s", e.Row, e.Err)
}

// InventoryInput は在庫1行の入力。Amountは量の文字列で、数と書式に分けて保存する。
type InventoryInput struct {
	Name   string
	Amount string
	Memo   string
}

type InventoryService struct {
	repo *repository.InventoryRepository
}

func NewInventoryService(repo *repository.InventoryRepository) *InventoryService {
	return &InventoryService{repo: repo}
}

func (s *InventoryService) List(ctx context.Context) ([]model.InventoryItem, error) {
	return s.repo.List(ctx)
}

// Replace は在庫を丸ごと置き換える。名前・量・メモの前後の空白を除き(メモの途中の改行は残す)、どれも空の行を捨てる。
// 名前が空で量かメモがある行、前の行と同じ名前の行、量が不正な行があれば、先頭の1件を *InventoryError で返し、何も変えない。
func (s *InventoryService) Replace(ctx context.Context, in []InventoryInput) ([]model.InventoryItem, error) {
	out := make([]model.InventoryItem, 0, len(in))
	firstRow := map[string]int{}
	for i, item := range in {
		row := i + 1
		name := strings.TrimSpace(item.Name)
		amount := strings.TrimSpace(item.Amount)
		memo := strings.TrimSpace(item.Memo)
		if name == "" && amount == "" && memo == "" {
			continue
		}
		if name == "" {
			return nil, &InventoryError{Row: row, Err: ErrNameRequired}
		}
		if prev, ok := firstRow[name]; ok {
			return nil, &InventoryError{Row: row, Err: fmt.Errorf("材料名が%d行目と同じです", prev)}
		}
		firstRow[name] = row
		quantity, format, err := parseAmount(amount, ErrAmountTooManyNumbers, ErrAmountTooLarge)
		if err != nil {
			return nil, &InventoryError{Row: row, Err: err}
		}
		out = append(out, model.InventoryItem{Name: name, Quantity: quantity, Format: format, Memo: memo})
	}
	return s.repo.Replace(ctx, out)
}
