package service

import (
	"context"
	"errors"
	"strings"

	"kondate-supporter/internal/model"
	"kondate-supporter/internal/repository"
)

// ErrPrepTodoRequestInvalid は前日準備の置き換えに知らないIDや重複したIDがあることを表す。
var ErrPrepTodoRequestInvalid = errors.New("リクエストの形式が不正です")

type PrepTodoService struct {
	repo *repository.PrepTodoRepository
}

func NewPrepTodoService(repo *repository.PrepTodoRepository) *PrepTodoService {
	return &PrepTodoService{repo: repo}
}

func (s *PrepTodoService) List(ctx context.Context) ([]model.PrepTodo, error) {
	return s.repo.List(ctx)
}

// Replace は前日準備を丸ごと置き換える。文は前後の空白を除いて保存し、空になった要素は捨てる。
// 捨てた後に同じIDが2つある、または知らないIDがあればErrPrepTodoRequestInvalidを返す。
func (s *PrepTodoService) Replace(ctx context.Context, items []model.PrepTodoInput) ([]model.PrepTodo, error) {
	kept := make([]model.PrepTodoInput, 0, len(items))
	seen := map[int64]bool{}
	for _, it := range items {
		it.Text = strings.TrimSpace(it.Text)
		if it.Text == "" {
			continue
		}
		if it.ID != nil {
			if seen[*it.ID] {
				return nil, ErrPrepTodoRequestInvalid
			}
			seen[*it.ID] = true
		}
		kept = append(kept, it)
	}
	todos, err := s.repo.Replace(ctx, kept)
	if errors.Is(err, repository.ErrNotFound) {
		return nil, ErrPrepTodoRequestInvalid
	}
	return todos, err
}
