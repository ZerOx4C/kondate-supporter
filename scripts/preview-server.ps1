# プレビュー用サーバーの起動スクリプト。
# go run は実行の度に一時ディレクトリへランダムなパスでバイナリを生成するため、
# 起動のたびにWindowsファイアウォールの許可プロンプトが発生し許可ルールも増え続けてしまう。
# 固定パスへ事前ビルドしてから実行することで、ファイアウォールの許可を一度きりで済ませる。
$ErrorActionPreference = "Stop"

$exe = "bin\kondate-supporter-preview.exe"

# 並行する別のworktreeでも、それぞれのプレビューが動いている。
# 前回のプレビュー用サーバーが残っていると、exeの上書きビルドに失敗し、ポートも埋まったまま古い画面を配信し続ける。
# プロセス名だけで止めるとほかのworktreeのプレビューまで止めてしまうので、このworktreeのexeのパスと一致するものだけを止める。
# 開発サーバー(kondate-supporter)とは名前が違うので巻き込まない。
$exeFull = [System.IO.Path]::GetFullPath($exe)
Get-Process kondate-supporter-preview -ErrorAction SilentlyContinue |
    Where-Object { $_.Path -and ($_.Path -ieq $exeFull) } |
    Stop-Process -Force

# autoPort で選ばれたポートは環境変数 PORT で渡ってくる。アプリは PORT を読まないので、KONDATE_ADDR に移す。
if ($env:PORT) {
    $env:KONDATE_ADDR = ":$($env:PORT)"
}

go build -o $exe .\cmd\server
& ".\$exe"
