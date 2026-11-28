package handler

import (
	"encoding/json"
	"net/http"

	"kondate-supporter/internal/service"
)

type InventoryHandler struct {
	svc *service.InventoryService
}

func NewInventoryHandler(svc *service.InventoryService) *InventoryHandler {
	return &InventoryHandler{svc: svc}
}

func (h *InventoryHandler) List(w http.ResponseWriter, r *http.Request) {
	items, err := h.svc.List(r.Context())
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, items)
}

// inventoryRequest は在庫1行。キーが無い・nullのときは空文字として扱う(レシピの材料と同じ)。
type inventoryRequest struct {
	Name   string `json:"name"`
	Amount string `json:"amount"`
	Memo   string `json:"memo"`
}

// Replace は在庫を丸ごと置き換え、保存した一覧を返す。
// ボディが配列でない(nullを含む)か要素がnullなら、黙って全部消さないよう400にする。
func (h *InventoryHandler) Replace(w http.ResponseWriter, r *http.Request) {
	var reqs []*inventoryRequest
	if err := json.NewDecoder(r.Body).Decode(&reqs); err != nil || reqs == nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	in := make([]service.InventoryInput, 0, len(reqs))
	for _, q := range reqs {
		if q == nil {
			writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
			return
		}
		in = append(in, service.InventoryInput{Name: q.Name, Amount: q.Amount, Memo: q.Memo})
	}
	items, err := h.svc.Replace(r.Context(), in)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, items)
}
