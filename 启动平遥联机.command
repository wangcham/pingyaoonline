#!/bin/zsh
# Run from Finder even when Terminal starts in the home directory.
cd "${0:A:h}" || exit 1
if ! command -v node >/dev/null && [[ -s "$HOME/.nvm/nvm.sh" ]]; then
  source "$HOME/.nvm/nvm.sh"
fi
if ! command -v node >/dev/null || [[ ! -d node_modules/ws || ! -d node_modules/qrcode ]]; then
  echo '请先安装 Node.js 22，在项目目录运行 npm ci 后重试。'
  exit 1
fi
export PORT=4188
admin="http://127.0.0.1:$PORT/admin"
is_running() {
  curl -fsS --max-time 1 "$admin" 2>/dev/null | grep -q '平遥 online · 联机管理'
}
if is_running; then
  open "$admin"
  exit 0
fi
echo '正在启动。首次需要生成街区，请保持终端开启。按 Ctrl+C 可停止。'
node server/main.mjs --lan &
server_pid=$!
trap 'kill -TERM "$server_pid" 2>/dev/null' INT TERM HUP
while kill -0 "$server_pid" 2>/dev/null; do
  if is_running; then
    open "$admin"
    break
  fi
  sleep 1
done
wait "$server_pid"
