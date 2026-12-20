package handler

import (
	"io/fs"
	"net/http"
)

// devModeStyle は開発モードの画面の背景に敷く模様のCSS。
const devModeStyle = "body { background: #fff url(\"dev-mode.svg\") repeat; }\n"

// spaPaths はSPAの殻(index.html)の中で表示する画面のパス(`/` もクイックサマリの殻として別に登録する)。web/static/router.js の routes と同じものを並べる。
// 再読み込み・直接開く・新しいタブで開くときも、殻を返してルーターに画面を出させる。
var spaPaths = []string{"/quick-summary", "/inventory", "/recipes", "/recipe", "/stats", "/import", "/plans", "/summary"}

// movedPages はSPAへ移した画面の旧URLと、移った先のパス。旧URLのブックマークや開いたままのタブから来ても新しい画面を出す。
var movedPages = map[string]string{
	"/quick-summary.html": "/quick-summary",
	"/inventory.html":     "/inventory",
	"/recipes.html":       "/recipes",
	"/recipe.html":        "/recipe",
	"/stats.html":         "/stats",
	"/import.html":        "/import",
	"/plans.html":         "/plans",
	"/summary.html":       "/summary",
}

// NewRouter はルーティングを登録したhttp.Handlerを返す。
func NewRouter(staticFS fs.FS, staticETags map[string]string, recipes *RecipeHandler, plans *PlanHandler, settings *IngredientSettingHandler, prepTodos *PrepTodoHandler, inventory *InventoryHandler, devMode bool) http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	mux.HandleFunc("GET /dev-mode.css", devModeCSS(devMode))
	mux.HandleFunc("GET /api/recipes", recipes.List)
	mux.HandleFunc("POST /api/recipes", recipes.Create)
	mux.HandleFunc("POST /api/recipes/import", recipes.Import)
	mux.HandleFunc("GET /api/recipes/{id}", recipes.Get)
	mux.HandleFunc("PUT /api/recipes/{id}", recipes.Update)
	mux.HandleFunc("DELETE /api/recipes/{id}", recipes.Delete)
	mux.HandleFunc("POST /api/recipes/{id}/cooked", recipes.IncrementCooked)
	mux.HandleFunc("DELETE /api/recipes/{id}/cooked", recipes.DecrementCooked)
	mux.HandleFunc("PUT /api/recipes/{id}/image", recipes.PutImage)
	mux.HandleFunc("DELETE /api/recipes/{id}/image", recipes.DeleteImage)
	mux.HandleFunc("GET /api/recipes/{id}/image", recipes.GetImage)
	mux.HandleFunc("PUT /api/recipes/{id}/bodies/{body_id}/image", recipes.PutBodyImage)
	mux.HandleFunc("DELETE /api/recipes/{id}/bodies/{body_id}/image", recipes.DeleteBodyImage)
	mux.HandleFunc("GET /api/recipes/{id}/bodies/{body_id}/image", recipes.GetBodyImage)
	mux.HandleFunc("GET /api/tags", recipes.ListTags)
	mux.HandleFunc("GET /api/ingredient-names", recipes.ListIngredientNames)
	mux.HandleFunc("GET /api/ingredient-settings", settings.List)
	mux.HandleFunc("PUT /api/ingredient-settings/unit", settings.UpdateUnit)
	mux.HandleFunc("PUT /api/ingredient-settings/sort-order", settings.UpdateSortOrders)
	mux.HandleFunc("PUT /api/ingredient-settings/hidden", settings.UpdateHidden)
	mux.HandleFunc("GET /api/prep-todos", prepTodos.List)
	mux.HandleFunc("PUT /api/prep-todos", prepTodos.Replace)
	mux.HandleFunc("POST /api/prep-todos/{id}/check", prepTodos.Check)
	mux.HandleFunc("DELETE /api/prep-todos/{id}/check", prepTodos.Uncheck)
	mux.HandleFunc("GET /api/inventory", inventory.List)
	mux.HandleFunc("PUT /api/inventory", inventory.Replace)
	mux.HandleFunc("GET /api/plans", plans.List)
	mux.HandleFunc("GET /api/plans/{id}", plans.Get)
	mux.HandleFunc("POST /api/plans", plans.Create)
	mux.HandleFunc("POST /api/plans/swap", plans.Swap)
	mux.HandleFunc("PUT /api/plans/{id}", plans.Move)
	mux.HandleFunc("PUT /api/plans/{id}/memo", plans.UpdateMemo)
	mux.HandleFunc("PUT /api/plans/{id}/servings", plans.UpdateServings)
	mux.HandleFunc("PUT /api/plans/{id}/ingredient-changes", plans.UpdateIngredientChanges)
	mux.HandleFunc("DELETE /api/plans/{id}", plans.Delete)
	mux.HandleFunc("GET /api/plan-markers", plans.Markers)
	mux.Handle("GET /{$}", shellHandler(staticFS, staticETags))
	for _, p := range spaPaths {
		mux.Handle("GET "+p, shellHandler(staticFS, staticETags))
	}
	for old, p := range movedPages {
		mux.HandleFunc("GET "+old, redirectTo(p))
	}
	mux.Handle("GET /", staticHandler(staticFS, staticETags))

	return mux
}

// devModeCSS は開発モードの背景の模様を指定するCSSを返す。開発モードでないときは、画面を開くたびに
// 読み込みエラーがコンソールに出ないよう、中身が空のCSSを200で返す。
func devModeCSS(devMode bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/css; charset=utf-8")
		if devMode {
			_, _ = w.Write([]byte(devModeStyle))
		}
	}
}

// redirectTo はクエリを残したまま path へ移す。
func redirectTo(path string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		target := path
		if r.URL.RawQuery != "" {
			target += "?" + r.URL.RawQuery
		}
		http.Redirect(w, r, target, http.StatusFound)
	}
}
