package service

import (
	"context"

	"kondate-supporter/internal/model"
	"kondate-supporter/internal/repository"
)

type IngredientSettingService struct {
	repo *repository.IngredientSettingRepository
}

func NewIngredientSettingService(repo *repository.IngredientSettingRepository) *IngredientSettingService {
	return &IngredientSettingService{repo: repo}
}

func (s *IngredientSettingService) List(ctx context.Context) ([]model.IngredientSetting, error) {
	return s.repo.List(ctx)
}

func (s *IngredientSettingService) SaveUnit(ctx context.Context, name, unit string) (model.IngredientSetting, error) {
	return s.repo.SaveUnit(ctx, name, unit)
}

func (s *IngredientSettingService) SaveHidden(ctx context.Context, name string, hidden bool) (model.IngredientSetting, error) {
	return s.repo.SaveHidden(ctx, name, hidden)
}

func (s *IngredientSettingService) SaveSortOrders(ctx context.Context, orders []model.IngredientSortOrder) ([]model.IngredientSetting, error) {
	return s.repo.SaveSortOrders(ctx, orders)
}
