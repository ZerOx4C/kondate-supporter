# プレビュー用サーバーの起動スクリプト。
# make run と同じDockerfileでイメージを作り、DEV_MODE=1 のコンテナで起動する。ホストのGoは使わない。
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$docker = (Get-Command docker).Source

# 並行する別のworktreeでも、それぞれのプレビューが動いている。
# コンテナ名をworktreeのパスから作り、ほかのworktreeのプレビューとぶつからないようにする。
$sha = [System.Security.Cryptography.SHA256]::Create()
$hashBytes = $sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($root.ToLowerInvariant()))
$worktreeId = (($hashBytes[0..3] | ForEach-Object { $_.ToString("x2") }) -join "")
$container = "kondate-supporter-preview-$worktreeId"

# 標準エラーへの出力を例外にせず、終了コードだけで成否を見るために、この関数の中だけ Continue にする。
function Remove-Container([string]$name) {
    $ErrorActionPreference = "Continue"
    & $docker rm -f $name 2>&1 | Out-Null
}

# 前回のプレビューのコンテナが残っているとポートとコンテナ名が埋まったままになるので、このworktreeのものだけを止める。
Remove-Container $container

# autoPort で選ばれたポートは環境変数 PORT で渡ってくる。コンテナの中では常に8080番で待ち受け、PORT をホスト側に割り当てる。
$port = if ($env:PORT) { $env:PORT } else { "8081" }

# イメージのタグもworktreeごとに分ける。タグを共有してIDで起動すると、別のworktreeが同時にビルドしてタグを付け替えたときに、
# containerdのイメージストアではタグを外されたイメージが見つからなくなり、起動に失敗した。
$image = "kondate-supporter:preview-$worktreeId"
& $docker build --progress=plain -t $image $root
if ($LASTEXITCODE -ne 0) { throw "docker build に失敗しました(終了コード $LASTEXITCODE)" }

$containerId = (& $docker run -d --rm --name $container -p "${port}:8080" `
    -e DEV_MODE=1 -e KONDATE_DB_PATH=/data/kondate-preview.db `
    -v "$root\data:/data" -v "$root\web\static:/web/static:ro" `
    $image)
if ($LASTEXITCODE -ne 0) { throw "docker run に失敗しました(終了コード $LASTEXITCODE)" }
$containerId = "$containerId".Trim()

# preview_stop はこのスクリプトのプロセスを止めるだけで、コンテナは残る。強制終了では finally も走らない。
# そこで、このスクリプトのプロセスが終わるのを待ってコンテナを消す見張りを、別のプロセスとして起動しておく。
# Start-Process で起動すると、このスクリプトの子になり、プロセスツリーごと止められたときに見張りも止まる。
# WMI経由で起動して親子関係とジョブから切り離す。
# 名前でなくIDで消すのは、すぐに起動し直したときに、新しいコンテナを古い見張りが消さないようにするため。
$watcher = @"
try { Wait-Process -Id $PID -ErrorAction Stop } catch {}
& '$docker' rm -f $containerId *> `$null
"@
$encoded = [Convert]::ToBase64String([System.Text.Encoding]::Unicode.GetBytes($watcher))
$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
    CommandLine = "powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand $encoded"
}
if ($created.ReturnValue -ne 0) {
    Remove-Container $containerId
    throw "コンテナの見張りを起動できませんでした(ReturnValue $($created.ReturnValue))"
}

try {
    # コンテナのログをこのスクリプトの出力に流す。コンテナが止まると戻ってくる。
    $ErrorActionPreference = "Continue"
    & $docker logs -f $containerId
} finally {
    Remove-Container $containerId
}
