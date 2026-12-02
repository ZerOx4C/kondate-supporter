# ビルドステージ。ホストにGoの環境が無くても、composeからbuildするだけでイメージが作れるようにする。
FROM golang:1.26 AS build
WORKDIR /src

# 依存だけを先に取得し、ソースを変えたときもこの層のキャッシュを使えるようにする。
COPY go.mod go.sum ./
RUN go mod download

COPY . .
# GOOS・GOARCHは指定せず、ビルドしたPCに合わせる。リンカフラグはMakefileのRELEASE_LDFLAGSと同じ。
# ログは標準エラーへ出して docker logs で見るので、windowsgui タグは付けない。
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/kondate-supporter ./cmd/server

# 実行ステージ。静的バイナリ1つで動くので、バイナリだけを入れる。
FROM scratch
COPY --from=build /out/kondate-supporter /kondate-supporter

# DBはcompose側で /data にマウントしたフォルダへ置く。フォルダは起動時にアプリが作る。
ENV KONDATE_DB_PATH=/data/kondate.db
EXPOSE 8080

# マウントを忘れたときに匿名ボリュームが溜まらないよう、VOLUMEは書かない。USERも指定せず、rootのままにする。
ENTRYPOINT ["/kondate-supporter"]
