"""Gabungkan nilai semua ujian Anda menjadi satu tabel CSV, satu baris untuk tiap mahasiswa.

    python contoh/rekap_nilai.py bayu-demo > rekap.csv
"""
import csv
import io
import json
import sys

from klien import Klien


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    klien = Klien(sys.argv[1])
    ujian = [u for u in json.loads(klien.minta("/exams")) if u["mine"]]
    ujian.reverse()  # dari server urutannya terbaru dulu
    orang: dict[str, dict[str, str]] = {}
    for u in ujian:
        baris = csv.reader(io.StringIO(klien.minta(f"/exams/{u['id']}/csv")))
        next(baris)
        for pengguna, nama, _status, *_soal, jumlah in baris:
            orang.setdefault(pengguna, {"nama": nama})[str(u["id"])] = jumlah

    tulis = csv.writer(sys.stdout, lineterminator="\n")
    tulis.writerow(["nama pengguna", "nama", *(f"{u['title']} ({u['points']:g})" for u in ujian)])
    for pengguna, nilai in sorted(orang.items()):
        tulis.writerow([pengguna, nilai["nama"], *(nilai.get(str(u["id"]), "") for u in ujian)])


if __name__ == "__main__":
    main()
