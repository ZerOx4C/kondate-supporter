package handler

import (
	"encoding/json"
	"net/http"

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
