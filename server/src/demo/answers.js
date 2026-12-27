// @ts-check
/**
 * Jawaban karangan untuk ujian contoh: ada yang benar, setengah benar, salah ketik, tidak pernah selesai, dan
 * dua jawaban yang hanya berbeda nama. Urutannya mengikuti urutan orang di demo.js.
 */

export const WORDS = [
  `function kataTerpanjang(kalimat) {
  const daftar = kalimat.split(' ')
  let hasil = ''
  for (let i = 0; i < daftar.length; i++) {
    if (daftar[i].length > hasil.length) {
      hasil = daftar[i]
    }
  }
  return hasil
}
`,
  `// Pecah dulu menjadi kata
function kataTerpanjang(teks) {
  const potongan = teks.split(' ')
  let juara = ''
  for (let n = 0; n < potongan.length; n++) {
    // simpan bila lebih panjang
    if (potongan[n].length > juara.length) {
      juara = potongan[n];
    }
  }
  return juara;
}
`,
  `function kataTerpanjang(kalimat) {
  return kalimat.split(/\\s+/).reduce((lama, baru) => (baru.length > lama.length ? baru : lama), '')
}
`,
  `function kataTerpanjang(kalimat) {
  const kata = kalimat.split(' ')
  kata.sort((a, b) => b.length - a.length)
  return kata[0]
}
`,
  `function kataTerpanjang(kalimat) {
  let hasil = ''
  let i = 0
  let awal = 0
  while (i <= kalimat.length) {
    if (i === kalimat.length || kalimat[i] === ' ') {
      const kata = kalimat.slice(awal, i)
      if (kata.length >= hasil.length) hasil = kata
      awal = i + 1
    }
    i++
  }
  return hasil
}
`,
]

export const VOTES = [
  `function hitungSuara(suara) {
  const hasil = {}
  for (const nama of suara) {
    if (nama === '') continue
    if (hasil[nama] === undefined) {
      hasil[nama] = 1
    } else {
      hasil[nama] = hasil[nama] + 1
    }
  }
  return hasil
}
`,
  `function hitungSuara(data) {
  const total = {}
  for (const orang of data) {
    if (orang === '') continue
    if (total[orang] === undefined) {
      total[orang] = 1
    } else {
      total[orang] = total[orang] + 1
    }
  }
  return total
}
`,
  `function hitungSuara(suara) {
  const peta = new Map()
  suara.filter(Boolean).forEach((nama) => peta.set(nama, (peta.get(nama) || 0) + 1))
  return Object.fromEntries(peta)
}
`,
  `function hitungSuara(suara) {
  const hasil = {}
  suara.forEach((nama) => {
    hasil[nama] = (hasil[nama] || 0) + 1
  })
  return hasil
}
`,
  `function hitungSuara(suara) {
  const hasil = {}
  for (let i = 0; i < suara.length; i++ {
    hasil[suara[i]]++
  }
  return hasil
}
`,
]

export const DIGITS = [
  `function jumlahAngka(n) {
  let jumlah = 0
  for (const angka of String(Math.abs(n))) {
    jumlah += Number(angka)
  }
  return jumlah
}
`,
  `function jumlahAngka(n) {
  let sisa = n < 0 ? -n : n
  let total = 0
  while (sisa > 0) {
    total += sisa % 10
    sisa = (sisa - (sisa % 10)) / 10
  }
  return total
}
`,
  `const jumlahAngka = (n) => [...String(n)].filter((a) => a !== '-').map(Number).reduce((a, b) => a + b, 0)
`,
  `function jumlahAngka(n) {
  let jumlah = 0
  while (n !== 0) {
    jumlah += n % 10
    n = n / 10
    if (n < 1) n = 1
  }
  return jumlah
}
`,
  null,
]
