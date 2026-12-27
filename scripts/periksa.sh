#!/usr/bin/env bash
# Jalankan semua pemeriksaan yang juga dijalankan CI. Pakai sebelum mengirim perubahan.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d node_modules ] || npm ci

echo "==> Tipe"
npm run --silent typecheck

echo "==> Pengujian"
npm test --silent

echo "==> Dokumentasi API sesuai kode"
npm run --silent api -- --periksa

echo "==> Tampilan"
npm run --silent build -- --logLevel warn

echo "==> Skrip"
for berkas in scripts/*.sh; do bash -n "$berkas"; done
python3 -c 'import ast, sys; [ast.parse(open(b).read()) for b in sys.argv[1:]]' contoh/*.py

echo "==> Dependensi"
npm audit --audit-level=low

echo "Semua pemeriksaan lulus."
