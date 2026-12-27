#!/usr/bin/env bash
# Ganti basis data dengan sebuah cadangan. Data sekarang dicadangkan lebih dulu.
# Pakai: ./scripts/pulihkan.sh cadangan/codeunical-....db
set -euo pipefail
berkas="$(realpath "${1:?Tulis berkas cadangannya}")"
cd "$(dirname "$0")/.."

read -rp "Semua data sekarang akan diganti dengan $berkas. Lanjutkan? (ya/tidak) " jawab
[ "$jawab" = ya ] || exit 1

./scripts/cadangkan.sh
docker compose stop codeunical
# Aplikasi tetap dinyalakan lagi walau cadangannya ternyata rusak. Data lama hanya diganti bila cadangannya utuh.
trap 'docker compose start codeunical' EXIT
docker compose run --rm --no-deps -T codeunical node server/src/cli.js pulihkan <"$berkas"
echo "Selesai. Semua orang perlu masuk lagi bila sesinya tidak ada di cadangan."
