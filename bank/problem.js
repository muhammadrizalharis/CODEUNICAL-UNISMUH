// @ts-check

/**
 * Susun satu soal bank menjadi bentuk yang sama dengan soal buatan pengajar.
 *
 * @param {object} problem
 * @param {string} problem.title
 * @param {string} problem.name nama fungsi yang harus ditulis
 * @param {string} problem.parameters
 * @param {string} problem.description
 * @param {string} problem.solution
 * @param {[args: unknown[], expected: unknown][]} problem.examples kasus yang terlihat mahasiswa
 * @param {[args: unknown[], expected: unknown][]} problem.hidden
 */
export function problem({ title, name, parameters, description, solution, examples, hidden }) {
  /** @param {[unknown[], unknown]} pair @param {boolean} isHidden */
  const testCase = ([args, expected], isHidden) => ({ args: JSON.stringify(args), expected: JSON.stringify(expected), hidden: isHidden })
  return {
    title,
    // Baris yang dipotong supaya muat di berkas ini disambung lagi; baris kosong tetap memisahkan paragraf.
    description: description.trim().replace(/(?<!\n)\n(?!\n)/g, ' '),
    function_name: name,
    starter: `function ${name}(${parameters}) {\n  // Tulis jawaban Anda di sini.\n}\n`,
    solution: `${solution.trim()}\n`,
    cases: [...examples.map((pair) => testCase(pair, false)), ...hidden.map((pair) => testCase(pair, true))],
  }
}
