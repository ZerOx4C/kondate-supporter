package handler

import (
	"encoding/json"
	"net/http"

	"kondate-supporter/internal/model"
	"kondate-supporter/internal/service"
)

type IngredientSettingHandler struct {
	svc *service.IngredientSettingService
}

func NewIngredientSettingHandler(svc *service.IngredientSettingService) *IngredientSettingHandler {
	return &IngredientSettingHandler{svc: svc}
}

type ingredientSettingUnitRequest struct {
	Name *string `json:"name"`
	Unit *string `json:"unit"`
}

type ingredientSettingHiddenRequest struct {
	Name   *string `json:"name"`
	Hidden *bool   `json:"hidden"`
}

// UpdateHidden は材料名の集計の非表示を保存する。nameは受けたままの文字列で照合する。
func (h *IngredientSettingHandler) UpdateHidden(w http.ResponseWriter, r *http.Request) {
	var req ingredientSettingHiddenRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Name == nil || *req.Name == "" || req.Hidden == nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	s, err := h.svc.SaveHidden(r.Context(), *req.Name, *req.Hidden)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, s)
}

type ingredientSortOrderRequest struct {
	Name      *string `json:"name"`
	SortOrder *int    `json:"sort_order"`
}

// UpdateSortOrders は材料名ごとの集計の表示順をまとめて保存する。値は整数であること以外は検査しない。
func (h *IngredientSettingHandler) UpdateSortOrders(w http.ResponseWriter, r *http.Request) {
	var reqs []ingredientSortOrderRequest
	if err := json.NewDecoder(r.Body).Decode(&reqs); err != nil || reqs == nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	orders := make([]model.IngredientSortOrder, 0, len(reqs))
	for _, q := range reqs {
		if q.Name == nil || *q.Name == "" || q.SortOrder == nil {
			writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
			return
		}
		orders = append(orders, model.IngredientSortOrder{Name: *q.Name, SortOrder: *q.SortOrder})
	}
	saved, err := h.svc.SaveSortOrders(r.Context(), orders)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, saved)
}

func (h *IngredientSettingHandler) List(w http.ResponseWriter, r *http.Request) {
	settings, err := h.svc.List(r.Context())
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, settings)
}

// UpdateUnit は材料名の集計の単位を保存する。nameは受けたままの文字列で照合し、unitの中身は検査しない。
func (h *IngredientSettingHandler) UpdateUnit(w http.ResponseWriter, r *http.Request) {
	var req ingredientSettingUnitRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Name == nil || *req.Name == "" || req.Unit == nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	s, err := h.svc.SaveUnit(r.Context(), *req.Name, *req.Unit)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, s)
}
