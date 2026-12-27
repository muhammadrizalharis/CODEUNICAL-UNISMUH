#!/usr/bin/env bash
# Percobaan serangan sederhana terhadap aplikasi yang sedang berjalan. Semuanya harus ditolak.
# Dipanggil oleh uji-alur.sh. ALAMAT, ADMIN, dan SANDI harus sudah diisi. Jangan arahkan ke aplikasi yang dipakai orang.
set -euo pipefail
: "${ALAMAT:?}" "${ADMIN:?}" "${SANDI:?}"

sementara="$(mktemp -d)"
trap 'rm -rf "$sementara"' EXIT
gagal=0

# minta SIAPA METODE JALUR [ISI] [pilihan curl...]: kirim permintaan dengan cookie orang itu, lalu cetak kode statusnya.
# Dengan ASING=1 header wajibnya tidak dikirim, seperti permintaan dari situs lain.
minta() {
  local siapa="$1" metode="$2" jalur="$3" isi="${4:-}"
  shift "$(($# < 4 ? $# : 4))"
  local kepala=(--header 'X-Requested-With: codeunical')
  [ -z "${ASING:-}" ] || kepala=(--header 'Origin: https://jahat.example')
  curl --silent --path-as-is --output "$sementara/isi" --write-out '%{http_code}' --max-time 20 \
    --cookie "$sementara/$siapa" --cookie-jar "$sementara/$siapa" --request "$metode" \
    "${kepala[@]}" --header 'Content-Type: application/json' \
    ${isi:+--data-binary "$isi"} "$@" "$ALAMAT$jalur"
}

# harus NAMA KODE_YANG_DITERIMA KODE
harus() {
  if [[ " $2 " == *" $3 "* ]]; then echo "  ditolak  $1 ($3)"; else echo "  LOLOS    $1: dijawab $3, seharusnya $2" >&2; gagal=1; fi
}

# wajib KODE: persiapan yang harus berhasil. Tanpa ini, penolakan bisa saja terjadi karena salah persiapan.
wajib() {
  [[ "$1" == 20? ]] || { echo "Persiapan gagal ($1): $(cat "$sementara/isi")" >&2; exit 1; }
}

# ambil NAMA: nilai pertama sebuah kunci dari jawaban JSON terakhir.
ambil() { grep -oE "\"$1\":(\"[^\"]*\"|[0-9]+)" "$sementara/isi" | head -1 | sed -E 's/^[^:]*://; s/"//g'; }

daftar() { wajib "$(minta "$1" POST /api/auth/register "{\"username\":\"serang-$1\",\"name\":\"Uji $1\",\"password\":\"kata-sandi-uji\"}")"; }

echo "==> Menyiapkan korban dan penyerang"
wajib "$(minta admin POST /api/auth/login "{\"username\":\"$ADMIN\",\"password\":\"$SANDI\"}")"
for orang in guru guru-lain korban penyerang; do
  daftar "$orang"
  nomor="$(ambil id)"
  if [[ "$orang" == guru* ]]; then wajib "$(minta admin PUT "/api/manage/users/$nomor" '{"role":"teacher","active":true}')"; fi
done
wajib "$(minta guru POST /api/courses '{"name":"Kelas korban"}')"
kelas="$(ambil id)" kode="$(ambil code)"
wajib "$(minta guru POST /api/problems '{"title":"Soal korban","description":"x","function_name":"f","starter":"","solution":"KUNCI-GURU","cases":[{"args":"[1]","expected":"1","hidden":false},{"args":"[2]","expected":"\"KASUS-RAHASIA\"","hidden":true}]}')"
soal="$(ambil id)"
wajib "$(minta guru POST "/api/courses/$kelas/exams" "{\"title\":\"Ujian korban\",\"kind\":\"exam\",\"starts_at\":0,\"ends_at\":4000000000000,\"minutes\":null,\"problems\":[{\"problem_id\":$soal,\"points\":10}]}")"
ujian="$(ambil id)"
wajib "$(minta korban POST /api/courses/join "{\"code\":\"$kode\"}")"
wajib "$(minta korban POST "/api/exams/$ujian/start")"
kerja="$(ambil id)"
wajib "$(minta korban PUT "/api/attempts/$kerja/answers/$soal" '{"code":"JAWABAN-KORBAN","version":0}')"

echo "==> Keluar dari folder tampilan"
for jalur in /../../data/codeunical.db /..%2f..%2fdata%2fcodeunical.db /%2e%2e/server/src/main.ts /assets/../../package.json //data/codeunical.db /server/src/main.ts /sandbox/../package.json; do
  harus "$jalur" "400 404" "$(minta tamu GET "$jalur")"
done

echo "==> Permintaan palsu"
harus "host lain" 400 "$(minta tamu GET /api/health '' --header 'Host: jahat.example')"
harus "tanpa header wajib" 403 "$(ASING=1 minta korban POST "/api/attempts/$kerja/submit")"
head -c 3000000 /dev/zero | tr '\0' x >"$sementara/besar"
harus "isi terlalu besar" 413 "$(minta korban PUT "/api/attempts/$kerja/answers/$soal" "@$sementara/besar")"
harus "cookie karangan" 401 "$(minta tamu GET /api/auth/me '' --cookie 'codeunical_session=karangan')"
harus "mendaftar sebagai pengajar" 422 "$(minta tamu POST /api/auth/register '{"username":"serang-naik","name":"X","password":"kata-sandi-uji","role":"teacher"}')"

echo "==> Data orang lain"
for jalur in "courses/$kelas" "exams/$ujian" "attempts/$kerja"; do
  harus "membaca $jalur" 404 "$(minta penyerang GET "/api/$jalur")"
done
harus "mengubah jawaban korban" 404 "$(minta penyerang PUT "/api/attempts/$kerja/answers/$soal" '{"code":"diganti","version":1}')"
harus "mengumpulkan milik korban" 404 "$(minta penyerang POST "/api/attempts/$kerja/submit")"
harus "mulai ujian kelas lain" 404 "$(minta penyerang POST "/api/exams/$ujian/start")"
for jalur in "problems/$soal" "exams/$ujian/grading" "exams/$ujian/csv" "attempts/$kerja/review" "exams/$ujian/similarity?problem=$soal"; do
  harus "pengajar lain membaca $jalur" 404 "$(minta guru-lain GET "/api/$jalur")"
  harus "korban membaca $jalur" 403 "$(minta korban GET "/api/$jalur")"
done
harus "menilai diri sendiri" 403 "$(minta korban PUT "/api/attempts/$kerja/scores/$soal/manual" '{"points":10,"note":""}')"

echo "==> Kasus tersembunyi"
minta korban GET "/api/attempts/$kerja" >/dev/null
if ! grep -q JAWABAN-KORBAN "$sementara/isi"; then echo "  jawaban korban tidak terbaca oleh pemiliknya" >&2; gagal=1; fi
if grep -qE 'KASUS-RAHASIA|KUNCI-GURU' "$sementara/isi"; then echo "  LOLOS    kasus tersembunyi terkirim" >&2; gagal=1; else echo "  ditolak  kasus dan kunci tidak ikut terkirim"; fi

echo "==> Jalur admin"
for jalur in users audit; do
  harus "pengajar membaca $jalur" 403 "$(minta guru GET "/api/manage/$jalur")"
  harus "tamu membaca $jalur" 401 "$(minta tamu GET "/api/manage/$jalur")"
done
harus "mengangkat diri menjadi admin" 403 "$(minta penyerang PUT /api/manage/users/1 '{"role":"admin","active":true}')"

echo "==> Menebak kode dan kata sandi"
for ((i = 0; i < 10; i++)); do minta penyerang POST /api/courses/join "{\"code\":\"TEBAK$i\"}" >/dev/null; done
harus "tebakan kode ke-11" 429 "$(minta penyerang POST /api/courses/join "{\"code\":\"$kode\"}")"
for ((i = 0; i < 5; i++)); do minta tamu POST /api/auth/login "{\"username\":\"serang-korban\",\"password\":\"tebakan-$i\"}" >/dev/null; done
harus "tebakan sandi ke-6" 429 "$(minta tamu POST /api/auth/login '{"username":"serang-korban","password":"kata-sandi-uji"}')"

if [ "$gagal" = 0 ]; then echo "Semua percobaan ditolak."; else echo "Ada percobaan yang lolos." >&2; fi
exit "$gagal"
