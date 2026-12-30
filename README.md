# kondate-supporter

家庭内で使う、個人利用の献立管理ツール。Dockerで動かすPCにデプロイして常時稼働させる想定。

ログイン機能は無い。インターネットには公開せず、LANかVPNの中からだけつなぐ。

## 現在の機能

- レシピを材料・本文・画像・タグ付きで登録し、探して見る
- 日ごとに献立を組み、要る材料を集計して買い物リストにする
- 在庫を記録する
- レシピをまとめて取り込み、統計を見る

## 必要環境

- Docker(Windows では Docker Desktop)
- make(Git Bash または WSL から実行)

`go build ./...` などでGoのコードを直接確かめるときは、Go 1.26 以上も要る。

## 同梱ライブラリ

CDNは使わず、配布ファイルを無編集のまま `web/static/vendor/` に置いてバイナリに焼き込む。

| ライブラリ | 版 | ライセンス | 置き場所 |
|---|---|---|---|
| Tabler Icons Webfont(`@tabler/icons-webfont`。outline) | 3.49.0 | MIT | `web/static/vendor/tabler-icons/` |

更新するときは、パッケージの `dist/tabler-icons.min.css`・`dist/fonts/tabler-icons.woff2`・`LICENSE` を差し替え、上の版数を書き換える。差し替えたら、`web/static/pages/plans.js` の空の帯・空の毎日・空の候補のアイコンの文字コード(`content`)が、新しい `tabler-icons.min.css` の同じアイコンの値と同じか確かめ、違えば直す。

## セットアップ・開発時の起動

引数なしの `make`(または `make help`)でターゲットの一覧が出る。開発起動は `make run` を明示する。

```bash
make run
```

`make run` は `Dockerfile` でイメージを作り、コンテナを起動する。起動したら `http://localhost:8082/` を開く。DBは `data/kondate.db` に自動で作られる。HTML/JSは保存するだけで反映される。Goのコードを変えたときは、Ctrl+C で止めてから `make run` をやり直す。

アプリの設定は環境変数で変える。`make run` がコンテナに渡すのは `DEV_MODE=1` だけである。

| 変数 | 既定値 | 内容 |
|---|---|---|
| `KONDATE_ADDR` | `:8080` | 待ち受けアドレス。`make run` はコンテナの8080番をPCの8082番で公開する |
| `KONDATE_DB_PATH` | `data/kondate.db` | SQLiteファイルのパス。Dockerのイメージでは `/data/kondate.db` |
| `DEV_MODE` | (未設定) | `1` のとき画面ファイルをディスクから配信する。`make run` では自動で `1` |

## Dockerでの稼働

デプロイ先のPCにこのリポジトリを置き、Docker Composeでイメージを作って起動する。このリポジトリの1つ上のフォルダに置く `compose.yaml` の例:

```yaml
services:
  kondate-supporter:
    build: ./kondate-supporter
    restart: unless-stopped
    ports:
      - "8080:8080"
    volumes:
      - ./data/kondate-supporter:/data
```

`docker compose up -d --build` で起動し、`http://<PCのアドレス>:8080/` を開く。

- **DB**: マウントしたフォルダの `kondate.db`。無ければ起動時に空のDBが作られる。
- **DBの差し替え**: コンテナを止める → マウントしたフォルダに `kondate.db` を置く(同じフォルダに `kondate.db-journal` が残っていれば消す)→ 起動する。起動時にマイグレーションが走り、古いDBも今のスキーマに上がる。
- **ログ**: `docker compose logs kondate-supporter` で見る。
- **更新**: このリポジトリを `git pull` してから、`compose.yaml` のフォルダで `docker compose up -d --build` を実行する。
