package handler

import (
	"encoding/json"
	"net/http"

	"kondate-supporter/internal/model"
	"kondate-supporter/internal/service"
)

type PrepTodoHandler struct {
	svc *service.PrepTodoService
}

func NewPrepTodoHandler(svc *service.PrepTodoService) *PrepTodoHandler {
	return &PrepTodoHandler{svc: svc}
}

func (h *PrepTodoHandler) List(w http.ResponseWriter, r *http.Request) {
	todos, err := h.svc.List(r.Context())
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, todos)
}

type prepTodoRequest struct {
	ID   *int64  `json:"id"`
	Text *string `json:"text"`
}

// Replace は前日準備を丸ごと置き換える。
func (h *PrepTodoHandler) Replace(w http.ResponseWriter, r *http.Request) {
	var reqs []*prepTodoRequest
	if err := json.NewDecoder(r.Body).Decode(&reqs); err != nil || reqs == nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	items := make([]model.PrepTodoInput, 0, len(reqs))
	for _, q := range reqs {
		if q == nil || q.Text == nil || (q.ID != nil && *q.ID < 1) {
			writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
			return
		}
		items = append(items, model.PrepTodoInput{ID: q.ID, Text: *q.Text})
	}
	todos, err := h.svc.Replace(r.Context(), items)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, todos)
}

// Check は前日準備の1件にチェックを付け、更新後の1件を返す。
func (h *PrepTodoHandler) Check(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	todo, err := h.svc.Check(r.Context(), id)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, todo)
}

// Uncheck は前日準備の1件のチェックを外し、更新後の1件を返す。
func (h *PrepTodoHandler) Uncheck(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	todo, err := h.svc.Uncheck(r.Context(), id)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, todo)
}
