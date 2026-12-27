#!/usr/bin/env bash
# Salin basis data tanpa menghentikan aplikasi. Pakai: ./scripts/cadangkan.sh [FOLDER]
set -euo pipefail
cd "$(dirname "$0")/.."

folder="${1:-cadangan}"
umask 077
mkdir -p "$folder"

# Cadangan dalam detik yang sama tidak boleh menimpa yang sudah ada.
while berkas="$folder/codeunical-$(date +%Y%m%d-%H%M%S).db"; [ -e "$berkas" ]; do sleep 1; done

trap 'rm -f "$berkas.sementara"' EXIT
docker compose exec -T codeunical node server/src/cli.js cadangkan >"$berkas.sementara"
mv "$berkas.sementara" "$berkas"
echo "Tersimpan: $berkas ($(du -h "$berkas" | cut -f1))"
