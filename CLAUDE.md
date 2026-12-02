# kondate-supporter

家庭内LAN限定・個人利用の献立管理ツール。RaspberryPi Zero(ARMv6・低メモリ)で常時稼働させ、PC・スマホ・タブレットのブラウザから使う。
旧実装(`../kondate-supporter-old`、参照用)は一度に大きく作ろうとして完成しなかった。その反省から、機能は小さく区切って1つずつ完成させる。

## ドキュメントの役割

情報は1箇所にだけ書き、他からはリンクする。必要になった時だけ読む。開発の進め方(作業の手順・役割分担・コミットの作法)はこのリポジトリに書かない。開発フローを替えても資料がそのまま通用するようにするため。

| ファイル | 内容 | 読むタイミング |
|---|---|---|
| CLAUDE.md | 概要・ドキュメントの案内・プロジェクト設定(常時読込のため最小限) | 常時 |
| [docs/architecture.md](docs/architecture.md) | コード構成・DB・API・画面の現状と設計判断 | 設計・実装時 |
| [docs/development.md](docs/development.md) | 技術制約・実装規約・動作確認用プレビュー | 設計・実装・依存追加の検討時 |
| [README.md](README.md) | 人間向けの概要・ビルド・デプロイ手順 | デプロイ時 |

## プロジェクト設定

| 項目 | 内容 |
|---|---|
| 設計ドキュメント | [docs/architecture.md](docs/architecture.md)。現状は1〜4節、設計判断は5節「設計判断」の該当する見出しの下に書く |
| 開発規約 | [docs/development.md](docs/development.md) |
| 検証コマンド | `go build ./...` と `go vet ./...` |
| 動作確認 | 画面に関わる変更は `preview_start`(`.claude/launch.json`)で起動して確かめ、終わったら `preview_stop` で止める。詳細は [docs/development.md](docs/development.md) の「動作確認用プレビュー」 |
| 並行時の制約 | 下記 |

並行時の制約:

- previewは `:8081` 固定で、`scripts/preview-server.ps1` が起動時に既存のpreviewプロセスを止める。ポートが重ならないよう直すまでは、previewで動作確認するタスクを同時に1つだけ動かす
- `internal/db/migrations/` の4桁連番を足すタスクは、同時に1つだけ動かす
