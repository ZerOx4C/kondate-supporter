# 開発起動の入口。Git Bash/WSLのshで実行する前提。

# 引数なしのmakeで開発サーバーが起動しないよう、ターゲットの一覧を出す。
.DEFAULT_GOAL := help

.PHONY: run help

# 開発起動。配置と同じDockerfileでイメージを作ってから起動する。
# DEV_MODE=1 で画面ファイルをディスクから配信するので、web/static をマウントしておけば、HTML/JSの変更はイメージを作り直さなくても反映される。画面の背景には開発用だと分かる模様が出る。
# ホストのポートは8082にして、常駐運用(:8080)やpreview(:8081)と分ける。
# 端末からクリックして開けるよう、起動の直前に開くURLを出す。
DEV_PORT := 8082

run: ## 開発起動(Docker、DEV_MODE=1、:8082)
	docker build -t kondate-supporter:dev .
	@echo "http://localhost:$(DEV_PORT)/"
	docker run --rm --name kondate-supporter-dev -p $(DEV_PORT):8080 -e DEV_MODE=1 -v "$(CURDIR)/data:/data" -v "$(CURDIR)/web/static:/web/static:ro" kondate-supporter:dev

# ターゲット行末尾の「## 説明」を拾って一覧にする。ターゲットを増やしてもここは書き換えない。
help: ## ターゲットの一覧を表示する
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z0-9_-]+:.*## / {printf "  %-10s %s\n", $$1, $$2}' $(MAKEFILE_LIST)
