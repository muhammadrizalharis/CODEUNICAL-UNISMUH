#!/usr/bin/env bash
# Uji alur lewat peramban, isolasi sandbox, dan percobaan serangan, di container sementara. Data yang sedang dipakai
# tidak tersentuh. Butuh Chromium: npx playwright-core install chromium, atau isi PERAMBAN dengan jalur berkasnya.
#   ./scripts/uji-alur.sh                      semuanya
#   ./scripts/uji-alur.sh e2e/sandbox.test.js  satu berkas saja
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d node_modules ] || npm ci

export COMPOSE_PROJECT_NAME="${NAMA_UJI:-codeunical-etalase-uji}" PORT="${PORT_UJI:-18841}"
export ALAMAT="http://localhost:$PORT" ADMIN=uji-admin SANDI
SANDI="$(head -c 18 /dev/urandom | base64 | tr '+/' '-_')"
trap 'docker compose down --volumes --rmi local --timeout 5 >/dev/null 2>&1' EXIT

docker compose up --build --detach --wait
docker compose exec -T codeunical node server/src/cli.js buat-admin "$ADMIN" "Admin Uji" <<<"$SANDI"

# Percobaan serangan sengaja menghabiskan jatah percobaan masuk. Tiap bagian memakai aplikasi yang baru dinyalakan,
# supaya hitungannya mulai dari nol.
segarkan() { docker compose restart --timeout 5 codeunical && docker compose up --detach --wait; } >/dev/null 2>&1

if [ $# -gt 0 ]; then
  node --test --test-concurrency=1 --test-reporter=spec "$@"
  exit
fi
./scripts/serang.sh
for berkas in e2e/*.test.js; do
  segarkan
  node --test --test-reporter=spec "$berkas"
done
