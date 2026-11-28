package main

import (
	"io/fs"
	"log"
	"net/http"
	"os"

	"kondate-supporter/internal/config"
	"kondate-supporter/internal/db"
	"kondate-supporter/internal/handler"
	"kondate-supporter/internal/repository"
	"kondate-supporter/internal/service"
	"kondate-supporter/web"
)

func main() {
	cfg := config.Load()
	setupLogOutput(cfg.DBPath)

	conn, err := db.Open(cfg.DBPath)
	if err != nil {
		log.Fatalf("db: %v", err)
	}
	defer conn.Close()
	if err := db.Migrate(conn); err != nil {
		log.Fatalf("migrate: %v", err)
	}

	var staticFS fs.FS
	var staticETags map[string]string // embed配信のときだけ作る。ディスク配信はLast-Modifiedに任せる
	if cfg.DevMode {
		staticFS = os.DirFS("web/static")
	} else {
		staticFS, err = web.StaticFS()
		if err != nil {
			log.Fatalf("static files: %v", err)
		}
		staticETags, err = handler.StaticETags(staticFS)
		if err != nil {
			log.Fatalf("static etags: %v", err)
		}
	}

	recipeRepo := repository.NewRecipeRepository(conn)
	recipeSvc := service.NewRecipeService(recipeRepo)
	recipeHandler := handler.NewRecipeHandler(recipeSvc)

	planRepo := repository.NewPlanRepository(conn)
	planSvc := service.NewPlanService(planRepo)
	planHandler := handler.NewPlanHandler(planSvc)

	settingRepo := repository.NewIngredientSettingRepository(conn)
	settingSvc := service.NewIngredientSettingService(settingRepo)
	settingHandler := handler.NewIngredientSettingHandler(settingSvc)

	prepTodoRepo := repository.NewPrepTodoRepository(conn)
	prepTodoSvc := service.NewPrepTodoService(prepTodoRepo)
	prepTodoHandler := handler.NewPrepTodoHandler(prepTodoSvc)
	inventoryRepo := repository.NewInventoryRepository(conn)
	inventorySvc := service.NewInventoryService(inventoryRepo)
	inventoryHandler := handler.NewInventoryHandler(inventorySvc)

	router := handler.NewRouter(staticFS, staticETags, recipeHandler, planHandler, settingHandler, prepTodoHandler, inventoryHandler, cfg.DevMode)

	log.Printf("listening on %s (db: %s, dev mode: %v)", cfg.Addr, cfg.DBPath, cfg.DevMode)
	if err := http.ListenAndServe(cfg.Addr, router); err != nil {
		log.Fatalf("server: %v", err)
	}
}
