# kondate-supporter

家庭内LAN限定・個人利用の献立管理ツール。Dockerで動かすPCにデプロイして常時稼働させる想定。

以前の実装を `kondate-supporter-old` として退避し、再構築中。

## 現在の機能(v1: レシピ登録)

- レシピ(タイトル+自由テキスト)の登録・一覧・詳細表示・編集・削除

## 必要環境

- Go 1.26 以上
- make(Git Bash または WSL から実行)

## 同梱ライブラリ

CDNは使わず、配布ファイルを無編集のまま `web/static/vendor/` に置いてバイナリに焼き込む。

| ライブラリ | 版 | ライセンス | 置き場所 |
|---|---|---|---|
| Tabler Icons Webfont(`@tabler/icons-webfont`。outline) | 3.49.0 | MIT | `web/static/vendor/tabler-icons/` |

更新するときは、パッケージの `dist/tabler-icons.min.css`・`dist/fonts/tabler-icons.woff2`・`LICENSE` を差し替え、上の版数を書き換える。差し替えたら、`web/static/plans.html` の空の帯・空の毎日・空の候補のアイコンの文字コード(`content`)が、新しい `tabler-icons.min.css` の同じアイコンの値と同じか確かめ、違えば直す。

## セットアップ・開発時の起動

引数なしの `make`(または `make help`)でターゲットの一覧が出る。開発起動は `make run` を明示する。

```bash
make run
```

`http://localhost:8082/` を開く。DBは `data/kondate.db` に自動で作られる。HTML/JSは保存するだけで反映され、Goのコードを変えたときは再起動する。

環境変数で設定を変えられる。

| 変数 | 既定値 | 内容 |
|---|---|---|
| `KONDATE_ADDR` | `:8080` | 待ち受けアドレス。`make run` では `:8082` |
| `KONDATE_DB_PATH` | `data/kondate.db` | SQLiteファイルのパス |
| `DEV_MODE` | (未設定) | `1` のとき画面ファイルをディスクから配信する。`make run` では自動で `1` |

## Windowsでの稼働(Dockerでの稼働に移るまでのつなぎ)

1. `make build-win` を実行すると `bin/kondate-supporter-windows.exe` ができる。動かしている間は上書きできないので、先に止めておく。
2. 任意のフォルダへコピーして実行する。画面はexeに含まれているので、コピーするのはexe1つだけでよい。コンソールウィンドウは出ず、バックグラウンドで動く。
3. 初回起動時のWindowsファイアウォールの確認で「プライベートネットワーク」を許可すると、LAN内のスマホ・タブレットから `http://<PCのIPアドレス>:8080/` で使える。
4. DBは実行時のカレントディレクトリからの `data\kondate.db` に作られる。開発用DBと分けたいときや場所を固定したいときは `KONDATE_DB_PATH` を指定する。
5. 開発用の `make run` は `:8082` で待ち受けるので、このexe(`:8080`)と同時に動かせる。

- **ログ**: DBと同じフォルダの `kondate.log`(既定では `data\kondate.log`)に、起動メッセージ・サーバーエラーの詳細・起動に失敗した理由を追記する。ブラウザで開けないときは、まずこのファイルの末尾を見る(ポート使用中などの理由もここに出る)。
- **止め方**: ウィンドウが無いので、タスクマネージャーの「詳細」タブで `kondate-supporter-windows.exe` を選んで「タスクの終了」を押すか、`taskkill /F /IM kondate-supporter-windows.exe` を実行する。
- **ログオン時の自動起動**: `Win+R` で `shell:startup` を開き、exeのショートカットを置く。ショートカットのプロパティの「作業フォルダー」に、exeを置いたフォルダを指定する(DBとログが毎回同じ場所にできるようにするため)。

## Dockerでの稼働

デプロイ先のPCで、このリポジトリとcompose用リポジトリを兄弟のフォルダに置き、compose側から `build` でイメージを作る。compose用リポジトリに置く `compose.yaml` の例:

```yaml
services:
  kondate-supporter:
    build: ../kondate-supporter
    restart: unless-stopped
    volumes:
      - ./data/kondate-supporter:/data
    # リバースプロキシと同じネットワークにつなぎ、コンテナの8080番へ転送させる。
    # 直接開いて試すときは ports: ["8080:8080"] を足す。
```

- **DB**: マウントしたフォルダの `kondate.db`。無ければ起動時に空のDBが作られる。
- **DBの差し替え**: コンテナを止める → マウントしたフォルダに `kondate.db` を置く(同じフォルダに `kondate.db-journal` が残っていれば消す)→ 起動する。起動時にマイグレーションが走り、古いDBも今のスキーマに上がる。
- **ログ**: `docker compose logs kondate-supporter` で見る。
- **更新**: このリポジトリを `git pull` してから、compose側で `docker compose up -d --build` を実行する。
