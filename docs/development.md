# 開発規約

## 技術スタック(変更不可)

- バックエンド: Go + 標準 `net/http` のみ(Gin/Echo等のWebフレームワークは導入しない)
- DB: SQLite、ドライバは `modernc.org/sqlite`(CGO不要で、Docker・Windows向けに静的バイナリ1つでビルドできるため。`mattn/go-sqlite3` はCGOが要るため不採用)
- フロントエンド: 素のHTML/CSS/JavaScriptのSPA(フレームワーク・ビルドツールなし。画面は自前の小さなルーターで差し替え、画面のJSはビルドせずブラウザのES modulesで読む)

## 方針

- 依頼に無い機能・将来のための抽象化を先取りしない(旧実装が肥大化して完成しなかった反省)
- 個人利用専用。チーム開発・外部公開向けの仕組み(認証・HTTPS・CSRF対策等)は作らない
- 外部依存を追加する前に標準ライブラリで実現できないか検討する

## バックエンド

- 依存の方向は `handler → service → repository` の一方向
- SQLは repository 層に閉じ込め、ビジネスロジックは service 層に置く
- APIはJSON。エラー応答は `{"error": "メッセージ"}` 形式で統一する
- マイグレーションファイルは追加のみ(既存ファイルの変更は禁止)

## フロントエンド

- マウス操作とタッチ操作の両方で使えるようにする
- レスポンシブ対応は画面と遷移が固まるまで行わない

## コード全般

- コメント(docコメント・TODO含む)は日本語で書く。識別子は英語
- テキストファイルの改行はLFにする。LFでは正しく動かないもの(cmd.exeが読む `.bat` など)だけをCRLFにし、`.gitattributes` に指定する

## 動作確認用プレビュー

- プレビューは必ず `preview_start` 経由(`scripts/preview-server.ps1`)で起動し、手で `docker run` しない。スクリプトがDockerfileでイメージを作り、同じworktreeの前回のプレビューのコンテナを止めてから、`DEV_MODE=1` のコンテナを起動する。ホストのGoは使わない
- コンテナ名とイメージのタグは、worktreeのパスから作った `kondate-supporter-preview-<8桁>` と `kondate-supporter:preview-<8桁>` で、worktreeごとに分かれる。別のworktreeのプレビューとは同時に動かせる。消したworktreeのイメージは残るので、溜まったら `docker image ls kondate-supporter` で確かめて消す
- プレビューは `DEV_MODE=1` で、マウントした `web/static` から画面ファイルを配信するため、HTML/JSの変更は再起動なしで反映される。Goコードの変更は `preview_start` し直す
- `scripts/*.ps1` は日本語コメントを含むため、UTF-8 BOM付きで保存する(Windows PowerShell 5.1はBOMなしをANSIで読み、行末が壊れて直後の行までコメント扱いになる)
- 開発用のサーバー(`make run`、`:8082`、`data/kondate.db`)とは分けてあり、プレビューは `data/` をマウントして `data/kondate-preview.db` を使う。ポートは `:8081` が空いていればそれを、埋まっていれば空きポートを使い(`.claude/launch.json` の `autoPort`)、コンテナの8080番をそのポートで公開する。実際のポートは `preview_start` の結果で確かめる
- `preview_stop` はスクリプトのプロセスを止めるだけなので、スクリプトが起動時に別のプロセスで見張りを立て、プロセスが終わったらコンテナを消す。それでもコンテナが残ったときは `docker ps --filter name=kondate-supporter-preview` で確かめる
- ファイルの保存先(レシピ画像など)を足すときは、プレビュー側も開発用と分ける(旧実装で分けておらず事故があった)
- 確認が終わったら `preview_stop` で必ず止める(残ったサーバーがポートとメモリを占め続けるため)
