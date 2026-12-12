package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"math"
	"net/http"
	"regexp"
	"strconv"
	"strings"

	"kondate-supporter/internal/model"
	"kondate-supporter/internal/service"
)

type RecipeHandler struct {
	svc *service.RecipeService
}

func NewRecipeHandler(svc *service.RecipeService) *RecipeHandler {
	return &RecipeHandler{svc: svc}
}

type recipeRequest struct {
	Name string `json:"name"`
	// Bodiesは無い・nullのときは空として扱い、本文を全部外す。
	Bodies []*bodyRequest `json:"bodies"`
	// Servingsは小数第1位までの数のリテラルだけを受け付けるため、生のまま受けて自分で読む。無い・nullのときは0。
	Servings json.RawMessage `json:"servings"`
	// Tagsは無い・nullのときは空として扱い、タグを全部外す。
	Tags []string `json:"tags"`
	// Ingredientsも無い・nullのときは空として扱い、材料を全部外す。
	Ingredients []ingredientRequest `json:"ingredients"`
}

// bodyRequest は本文1件のJSON。idは無い・nullなら新しい本文。textは必須。
type bodyRequest struct {
	ID   *int64  `json:"id"`
	Text *string `json:"text"`
}

// bodyInputs は本文のJSONを保存する形に変える。nullの要素やtextの無い要素があればfalseを返す。
func bodyInputs(reqs []*bodyRequest) ([]model.BodyInput, bool) {
	out := make([]model.BodyInput, len(reqs))
	for i, b := range reqs {
		if b == nil || b.Text == nil {
			return nil, false
		}
		out[i] = model.BodyInput{ID: b.ID, Text: *b.Text}
	}
	return out, true
}

// ingredientRequest は材料1行のJSON。amountは量の文字列、reference_amountは参考量の文字列(無い・nullなら空)。
type ingredientRequest struct {
	Name            string `json:"name"`
	Amount          string `json:"amount"`
	ReferenceAmount string `json:"reference_amount"`
}

func ingredientInputs(reqs []ingredientRequest) []service.IngredientInput {
	out := make([]service.IngredientInput, len(reqs))
	for i, ing := range reqs {
		out[i] = service.IngredientInput{Name: ing.Name, Amount: ing.Amount, ReferenceAmount: ing.ReferenceAmount}
	}
	return out
}

// importItemRequest は取り込む1件のJSON。title以外は省略・null可。
// cooked_countは整数のリテラルだけを受け付けるため、生のまま受けて自分で読む。
type importItemRequest struct {
	Title       string          `json:"title"`
	Body        string          `json:"body"`
	Tags        []string        `json:"tags"`
	CookedCount json.RawMessage `json:"cooked_count"`
}

var errImportItemFormat = errors.New("形式が不正です")

// maxImportSize は取り込みのボディの上限(5MB)。
const maxImportSize = 5 << 20

// maxImageSize はアップロードできる画像の上限(2MB)。
const maxImageSize = 2 << 20

// recipeResponse はレシピのJSON応答。画像のURLはルーティングを知るhandlerで組み立てる。
// 埋め込んだRecipeのbodiesは、浅い階層のBodiesで上書きする(image_urlを足すため)。
type recipeResponse struct {
	model.Recipe
	Bodies   []bodyResponse `json:"bodies"`
	ImageURL *string        `json:"image_url"`
}

type bodyResponse struct {
	ID       int64   `json:"id"`
	Text     string  `json:"text"`
	ImageURL *string `json:"image_url"`
}

func toRecipeResponse(rec model.Recipe) recipeResponse {
	res := recipeResponse{Recipe: rec, Bodies: make([]bodyResponse, len(rec.Bodies))}
	if rec.HasImage {
		url := fmt.Sprintf("/api/recipes/%d/image?v=%d", rec.ID, rec.ImageVersion)
		res.ImageURL = &url
	}
	for i, b := range rec.Bodies {
		res.Bodies[i] = bodyResponse{ID: b.ID, Text: b.Text}
		if b.HasImage {
			url := fmt.Sprintf("/api/recipes/%d/bodies/%d/image?v=%d", rec.ID, b.ID, b.ImageVersion)
			res.Bodies[i].ImageURL = &url
		}
	}
	return res
}

func (h *RecipeHandler) List(w http.ResponseWriter, r *http.Request) {
	recipes, err := h.svc.List(r.Context())
	if err != nil {
		writeServiceError(w, err)
		return
	}
	res := make([]recipeResponse, len(recipes))
	for i, rec := range recipes {
		res[i] = toRecipeResponse(rec)
	}
	writeJSON(w, http.StatusOK, res)
}

func (h *RecipeHandler) Get(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	rec, err := h.svc.Get(r.Context(), id)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, toRecipeResponse(rec))
}

func (h *RecipeHandler) Create(w http.ResponseWriter, r *http.Request) {
	req, ok := decodeRecipeRequest(w, r)
	if !ok {
		return
	}
	servings, err := parseServingsLiteral(req.Servings)
	if err != nil {
		writeServiceError(w, service.ErrServingsInvalid)
		return
	}
	bodies, ok := bodyInputs(req.Bodies)
	if !ok {
		writeServiceError(w, service.ErrBodiesInvalid)
		return
	}
	rec, err := h.svc.Create(r.Context(), req.Name, bodies, servings, req.Tags, ingredientInputs(req.Ingredients))
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, toRecipeResponse(rec))
}

func (h *RecipeHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	req, ok := decodeRecipeRequest(w, r)
	if !ok {
		return
	}
	servings, err := parseServingsLiteral(req.Servings)
	if err != nil {
		writeServiceError(w, service.ErrServingsInvalid)
		return
	}
	bodies, ok := bodyInputs(req.Bodies)
	if !ok {
		writeServiceError(w, service.ErrBodiesInvalid)
		return
	}
	rec, err := h.svc.Update(r.Context(), id, req.Name, bodies, servings, req.Tags, ingredientInputs(req.Ingredients))
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, toRecipeResponse(rec))
}

// Import はJSON配列のレシピをまとめて登録する。
func (h *RecipeHandler) Import(w http.ResponseWriter, r *http.Request) {
	var raws []json.RawMessage
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxImportSize)).Decode(&raws); err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			writeError(w, http.StatusBadRequest, "リクエストが大きすぎます")
		} else {
			writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		}
		return
	}
	if raws == nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return
	}
	items := make([]service.ImportItem, len(raws))
	for i, raw := range raws {
		items[i] = decodeImportItem(raw)
	}
	n, err := h.svc.Import(r.Context(), items)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, map[string]int{"count": n})
}

// decodeImportItem は取り込む1件を読む。読めなければ理由をErrに入れる。
func decodeImportItem(raw json.RawMessage) service.ImportItem {
	if !bytes.HasPrefix(bytes.TrimSpace(raw), []byte("{")) {
		return service.ImportItem{Err: errImportItemFormat}
	}
	var req importItemRequest
	if err := json.Unmarshal(raw, &req); err != nil {
		return service.ImportItem{Err: errImportItemFormat}
	}
	item := service.ImportItem{Recipe: model.Recipe{Name: req.Title, Bodies: []model.Body{{Text: req.Body}}, Tags: req.Tags}}
	n, err := parseIntLiteral(req.CookedCount)
	if err != nil {
		item.Err = service.ErrCookedCountInvalid
	}
	item.Recipe.CookedCount = n
	return item
}

// parseIntLiteral は生のJSON値を整数として読む。空・nullは0。整数のリテラルでなければエラーを返す。
func parseIntLiteral(raw json.RawMessage) (int64, error) {
	raw = bytes.TrimSpace(raw)
	if len(raw) == 0 || string(raw) == "null" {
		return 0, nil
	}
	return strconv.ParseInt(string(raw), 10, 64)
}

// servingsLiteral は人数として読むJSONの数のリテラル。指数表記は受け付けない。
var servingsLiteral = regexp.MustCompile(`^-?(0|[1-9][0-9]*)(?:\.([0-9]+))?$`)

// parseServingsLiteral は生のJSON値を人数として読む。空・nullは0。
// 小数第1位までの数のリテラルでなければエラーを返す(小数第2位以下は0だけを許す)。範囲は検査しない。
func parseServingsLiteral(raw json.RawMessage) (float64, error) {
	raw = bytes.TrimSpace(raw)
	if len(raw) == 0 || string(raw) == "null" {
		return 0, nil
	}
	m := servingsLiteral.FindSubmatch(raw)
	if m == nil || (len(m[2]) > 1 && strings.Trim(string(m[2][1:]), "0") != "") {
		return 0, errServingsLiteral
	}
	v, err := strconv.ParseFloat(string(raw), 64)
	if err != nil {
		return 0, err
	}
	// 小数第1位までの数として表し直し、serviceの検査と同じ値にそろえる。
	return math.Round(v*10) / 10, nil
}

var errServingsLiteral = errors.New("servings is not a number with at most one decimal place")

func (h *RecipeHandler) ListTags(w http.ResponseWriter, r *http.Request) {
	tags, err := h.svc.ListTags(r.Context())
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, tags)
}

func (h *RecipeHandler) ListIngredientNames(w http.ResponseWriter, r *http.Request) {
	names, err := h.svc.ListIngredientNames(r.Context())
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, names)
}

func (h *RecipeHandler) Delete(w http.ResponseWriter, r *http.Request) {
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

func (h *RecipeHandler) IncrementCooked(w http.ResponseWriter, r *http.Request) {
	h.changeRecipe(w, r, h.svc.IncrementCookedCount)
}

func (h *RecipeHandler) DecrementCooked(w http.ResponseWriter, r *http.Request) {
	h.changeRecipe(w, r, h.svc.DecrementCookedCount)
}

// changeRecipe はパスのidのレシピにchangeを適用し、更新後のレシピを200で返す。
func (h *RecipeHandler) changeRecipe(w http.ResponseWriter, r *http.Request, change func(context.Context, int64) (model.Recipe, error)) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	rec, err := change(r.Context(), id)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, toRecipeResponse(rec))
}

// PutImage はリクエストボディのJPEGを画像として保存する。
func (h *RecipeHandler) PutImage(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	data, ok := readJPEG(w, r)
	if !ok {
		return
	}
	rec, err := h.svc.SetImage(r.Context(), id, data)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, toRecipeResponse(rec))
}

// readJPEG はリクエストボディをJPEGとして読む。大きすぎる・JPEGでないときはエラー応答を書いてfalseを返す。
func readJPEG(w http.ResponseWriter, r *http.Request) ([]byte, bool) {
	data, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxImageSize))
	if err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			writeError(w, http.StatusBadRequest, "画像が大きすぎます")
		} else {
			writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		}
		return nil, false
	}
	if http.DetectContentType(data) != "image/jpeg" {
		writeError(w, http.StatusBadRequest, "JPEG画像を送ってください")
		return nil, false
	}
	return data, true
}

// PutBodyImage はリクエストボディのJPEGを本文の画像として保存する。
func (h *RecipeHandler) PutBodyImage(w http.ResponseWriter, r *http.Request) {
	id, bodyID, ok := parseBodyIDs(w, r)
	if !ok {
		return
	}
	data, ok := readJPEG(w, r)
	if !ok {
		return
	}
	rec, err := h.svc.SetBodyImage(r.Context(), id, bodyID, data)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, toRecipeResponse(rec))
}

func (h *RecipeHandler) DeleteBodyImage(w http.ResponseWriter, r *http.Request) {
	id, bodyID, ok := parseBodyIDs(w, r)
	if !ok {
		return
	}
	rec, err := h.svc.DeleteBodyImage(r.Context(), id, bodyID)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, toRecipeResponse(rec))
}

// GetBodyImage は本文の画像のバイト列を返す。URLの?v=はブラウザのキャッシュ切り替え用で、値は見ない。
func (h *RecipeHandler) GetBodyImage(w http.ResponseWriter, r *http.Request) {
	id, bodyID, ok := parseBodyIDs(w, r)
	if !ok {
		return
	}
	data, err := h.svc.GetBodyImage(r.Context(), id, bodyID)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeImage(w, data)
}

// parseBodyIDs はパスの{id}と{body_id}を読む。
func parseBodyIDs(w http.ResponseWriter, r *http.Request) (int64, int64, bool) {
	id, ok := parseID(w, r)
	if !ok {
		return 0, 0, false
	}
	bodyID, err := strconv.ParseInt(r.PathValue("body_id"), 10, 64)
	if err != nil || bodyID < 1 {
		writeError(w, http.StatusBadRequest, "IDが不正です")
		return 0, 0, false
	}
	return id, bodyID, true
}

func writeImage(w http.ResponseWriter, data []byte) {
	w.Header().Set("Content-Type", "image/jpeg")
	w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	w.Header().Set("Content-Length", strconv.Itoa(len(data)))
	w.WriteHeader(http.StatusOK)
	w.Write(data)
}

func (h *RecipeHandler) DeleteImage(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	rec, err := h.svc.DeleteImage(r.Context(), id)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, toRecipeResponse(rec))
}

// GetImage は画像のバイト列を返す。URLの?v=はブラウザのキャッシュ切り替え用で、値は見ない。
func (h *RecipeHandler) GetImage(w http.ResponseWriter, r *http.Request) {
	id, ok := parseID(w, r)
	if !ok {
		return
	}
	data, err := h.svc.GetImage(r.Context(), id)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeImage(w, data)
}

// parseID はパスの{id}を読む。不正ならエラー応答を書いてfalseを返す。
func parseID(w http.ResponseWriter, r *http.Request) (int64, bool) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || id < 1 {
		writeError(w, http.StatusBadRequest, "IDが不正です")
		return 0, false
	}
	return id, true
}

func decodeRecipeRequest(w http.ResponseWriter, r *http.Request) (recipeRequest, bool) {
	var req recipeRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "リクエストの形式が不正です")
		return req, false
	}
	return req, true
}

// writeServiceError はserviceのエラーをHTTPステータスに振り分けて書き出す。
func writeServiceError(w http.ResponseWriter, err error) {
	var importErr *service.ImportError
	var ingErr *service.IngredientError
	var invErr *service.InventoryError
	switch {
	case errors.Is(err, service.ErrNameRequired), errors.Is(err, service.ErrServingsInvalid), errors.Is(err, service.ErrImportEmpty),
		errors.Is(err, service.ErrDateInvalid), errors.Is(err, service.ErrPeriodInvalid),
		errors.Is(err, service.ErrMealInvalid), errors.Is(err, service.ErrMemoRequired),
		errors.Is(err, service.ErrPlanServingsInvalid), errors.Is(err, service.ErrSwapSameArea), errors.Is(err, service.ErrMarkerArea),
		errors.Is(err, service.ErrPrepTodoRequestInvalid), errors.Is(err, service.ErrBodiesInvalid), errors.Is(err, service.ErrPlanRequestInvalid):
		writeError(w, http.StatusBadRequest, err.Error())
	case errors.As(err, &importErr), errors.As(err, &ingErr), errors.As(err, &invErr):
		writeError(w, http.StatusBadRequest, err.Error())
	case errors.Is(err, service.ErrNotFound), errors.Is(err, service.ErrImageNotFound), errors.Is(err, service.ErrBodyNotFound),
		errors.Is(err, service.ErrPlanNotFound), errors.Is(err, service.ErrPrepTodoNotFound):
		writeError(w, http.StatusNotFound, err.Error())
	default:
		log.Printf("handler: %v", err)
		writeError(w, http.StatusInternalServerError, "サーバー内部でエラーが発生しました")
	}
}
