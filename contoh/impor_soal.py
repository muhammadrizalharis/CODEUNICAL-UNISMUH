"""Tambahkan soal dari berkas JSON ke akun pengajar Anda. Contoh bentuknya ada di contoh/soal.json.

    python contoh/impor_soal.py bayu-demo contoh/soal.json

Tiap kasus ditulis [argumen, hasil]. Yang di "contoh" terlihat mahasiswa, yang di "tersembunyi" tidak.
"""
import json
import sys
from pathlib import Path

from klien import Klien


def bentuk_api(soal: dict) -> dict:
    def kasus(daftar: list, tersembunyi: bool) -> list[dict]:
        return [
            {"args": json.dumps(masukan), "expected": json.dumps(hasil), "hidden": tersembunyi}
            for masukan, hasil in daftar
        ]

    nama = soal["fungsi"]
    return {
        "title": soal["judul"],
        "description": soal["deskripsi"],
        "function_name": nama,
        "starter": soal.get("kode_awal", f"function {nama}() {{\n}}\n"),
        "solution": soal.get("jawaban", ""),
        "cases": kasus(soal["contoh"], False) + kasus(soal["tersembunyi"], True),
    }


def main() -> None:
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    klien = Klien(sys.argv[1])
    for berkas in map(Path, sys.argv[2:]):
        for soal in json.loads(berkas.read_text(encoding="utf-8")):
            hasil = json.loads(klien.minta("/problems", bentuk_api(soal)))
            print(f"Soal {hasil['id']}: {hasil['title']}")


if __name__ == "__main__":
    main()
