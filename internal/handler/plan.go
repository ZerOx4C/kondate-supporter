package handler

import (
	"bytes"
	"encoding/json"
	"net/http"

	"kondate-supporter/internal/model"
	"kondate-supporter/internal/service"
)

type PlanHandler struct {
	svc *service.PlanService
}

func NewPlanHandler(svc *service.PlanService) *PlanHandler {
	return &PlanHandler{svc: svc}
}

type planRequest struct {
	Date     *string `json:"date"`
	Meal     *string `json:"meal"`
	RecipeID *int64  `json:"recipe_id"`
	Memo     *string `json:"memo"`
	Marker   *string `json:"marker"`
	Index    int     `json:"index"`
}

func (h *PlanHandler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	plans, err := h.svc.List(r.Context(), q.Get("from"), q.Get("to"))
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, plans)
}

func (h *PlanHandler) Get(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	e, err := h.svc.Get(r.Context(), id)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, e)
}

func (h *PlanHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req planRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	// レシピ・メモ・目印のちょうど1つだけを受ける
	n := 0
	for _, set := range []bool{req.RecipeID != nil, req.Memo != nil, req.Marker != nil} {
		if set {
			n++
		}
	}
	if n != 1 || (req.Marker != nil && *req.Marker != service.MarkerInventory && *req.Marker != service.MarkerShopping) {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	var e model.Plan
	var err error
	if req.Marker != nil {
		e, err = h.svc.AddMarker(r.Context(), req.Date, req.Meal, *req.Marker, req.Index)
	} else if req.Memo != nil {
		e, err = h.svc.AddMemo(r.Context(), req.Date, req.Meal, *req.Memo, req.Index)
	} else {
		e, err = h.svc.Add(r.Context(), req.Date, req.Meal, *req.RecipeID, req.Index)
	}
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, e)
}

// Markers は置いた目印を種類ごとに返す。
func (h *PlanHandler) Markers(w http.ResponseWriter, r *http.Request) {
	m, err := h.svc.Markers(r.Context())
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, m)
}

type planMoveRequest struct {
	Date  *string `json:"date"`
	Meal  *string `json:"meal"`
	Index int     `json:"index"`
}

func (h *PlanHandler) Move(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	var req planMoveRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	e, err := h.svc.Move(r.Context(), id, req.Date, req.Meal, req.Index)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, e)
}

type planAreaRequest struct {
	Date *string `json:"date"`
	Meal *string `json:"meal"`
}

type planSwapRequest struct {
	From *planAreaRequest `json:"from"`
	To   *planAreaRequest `json:"to"`
}

// Swap は2つの時間帯のエリアの中身をまとめて入れ替える。
func (h *PlanHandler) Swap(w http.ResponseWriter, r *http.Request) {
	var req planSwapRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.From == nil || req.To == nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	if err := h.svc.Swap(r.Context(), req.From.Date, req.From.Meal, req.To.Date, req.To.Meal); err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusNoContent, nil)
}

type planMemoRequest struct {
	Memo *string `json:"memo"`
}

func (h *PlanHandler) UpdateMemo(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	var req planMemoRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Memo == nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	e, err := h.svc.UpdateMemo(r.Context(), id, *req.Memo)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, e)
}

type planServingsRequest struct {
	Servings json.RawMessage `json:"servings"`
}

// UpdateServings は献立の人数を書き換える。servingsがnullならレシピの人数に戻す。キーが無い要求は形式の誤りにする。
func (h *PlanHandler) UpdateServings(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	var req planServingsRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || len(req.Servings) == 0 {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	var servings *float64
	if string(bytes.TrimSpace(req.Servings)) != "null" {
		n, err := parseServingsLiteral(req.Servings)
		if err != nil {
			writeServiceError(w, service.ErrPlanServingsInvalid)
			return
		}
		servings = &n
	}
	e, err := h.svc.UpdateServings(r.Context(), id, servings)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, e)
}

type planRemovedIngredientRequest struct {
	Name       *string `json:"name"`
	Occurrence *int64  `json:"occurrence"`
}

type planIngredientChangesRequest struct {
	Removed []planRemovedIngredientRequest `json:"removed"`
	Added   []ingredientRequest            `json:"added"`
}

// UpdateIngredientChanges は献立のレシピかメモの行の材料の変更を丸ごと置き換える。removed・addedのキーが無い・nullは空として扱う。
func (h *PlanHandler) UpdateIngredientChanges(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	var req planIngredientChangesRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	removed := make([]model.RemovedIngredient, 0, len(req.Removed))
	for _, rm := range req.Removed {
		if rm.Name == nil || *rm.Name == "" || rm.Occurrence == nil || *rm.Occurrence < 0 {
			writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
			return
		}
		removed = append(removed, model.RemovedIngredient{Name: *rm.Name, Occurrence: *rm.Occurrence})
	}
	e, err := h.svc.UpdateIngredientChanges(r.Context(), id, removed, ingredientInputs(req.Added))
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, e)
}

func (h *PlanHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	if err := h.svc.Delete(r.Context(), id); err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusNoContent, nil)
}
