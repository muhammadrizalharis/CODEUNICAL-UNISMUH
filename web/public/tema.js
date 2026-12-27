// Dijalankan sebelum halaman digambar, supaya tidak berkedip dari gelap ke terang.
// Pilihannya disimpan oleh src/base/theme.ts.
const pilihan = localStorage.getItem('tema')
const terang = pilihan ? pilihan === 'terang' : matchMedia('(prefers-color-scheme: light)').matches
document.documentElement.dataset.tema = terang ? 'terang' : 'gelap'
