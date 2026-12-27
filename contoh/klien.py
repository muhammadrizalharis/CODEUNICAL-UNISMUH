"""Klien API kecil, hanya dengan pustaka bawaan Python. Alamat aplikasi bisa diganti lewat variabel ALAMAT."""
import getpass
import json
import os
import sys
import urllib.error
import urllib.request
from http.cookiejar import CookieJar

ALAMAT = os.environ.get("ALAMAT", "http://localhost:8000")


class Klien:
    def __init__(self, pengguna: str):
        self.pembuka = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))
        sandi = getpass.getpass("Kata sandi: ") if sys.stdin.isatty() else sys.stdin.readline().rstrip("\n")
        self.minta("/auth/login", {"username": pengguna, "password": sandi})

    def minta(self, jalur: str, isi: dict | None = None) -> str:
        """GET bila `isi` kosong, selain itu POST. Berhenti dengan pesan dari server bila ditolak."""
        permintaan = urllib.request.Request(
            f"{ALAMAT}/api{jalur}",
            data=None if isi is None else json.dumps(isi).encode(),
            headers={"X-Requested-With": "codeunical", "Content-Type": "application/json"},
        )
        try:
            with self.pembuka.open(permintaan, timeout=30) as jawaban:
                return jawaban.read().decode()
        except urllib.error.HTTPError as galat:
            sys.exit(json.loads(galat.read())["detail"])
