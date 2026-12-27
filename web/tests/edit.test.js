import assert from 'node:assert/strict'
import { test } from 'node:test'
import { apply, closeBracket, enter, tab } from '../src/editor/edit.js'

/** `|` menandai kursor; dua buah menandai bagian yang dipilih. */
function read(marked) {
  const start = marked.indexOf('|')
  const text = marked.replaceAll('|', '')
  const second = marked.indexOf('|', start + 1)
  return { text, start, end: second < 0 ? start : second - 1 }
}

function write({ text, start, end }) {
  return start === end ? `${text.slice(0, start)}|${text.slice(start)}` : `${text.slice(0, start)}|${text.slice(start, end)}|${text.slice(end)}`
}

const after = (marked, change) => {
  const state = read(marked)
  return write(apply(state, change(state)))
}

test('Enter meneruskan indentasi', () => {
  assert.equal(after('  let a = 1|', enter), '  let a = 1\n  |')
  assert.equal(after('if (a) {|', enter), 'if (a) {\n  |')
  assert.equal(after('  f({|})', enter), '  f({\n    |\n  })')
  assert.equal(after('ab|cd|ef', enter), 'ab\n|ef')
  assert.equal(after('|  x', enter), '\n|  x')
  assert.equal(after('\t[|', enter), '\t[\n\t  |')
})

test('Tab dan Shift+Tab', () => {
  const forward = (state) => tab(state, false)
  const back = (state) => tab(state, true)
  assert.equal(after('a|b', forward), 'a  |b')
  assert.equal(after('a|bc|d', forward), 'a  |d')
  assert.equal(after('x\n|a\n\nb|\ny', forward), 'x\n  |a\n\n  b|\ny')
  assert.equal(after('|a\nb\n|c', forward), '  |a\n  b\n|c')
  assert.equal(after('    a|', back), '  a|')
  assert.equal(after(' |a', back), '|a')
  assert.equal(after('|   a', back), '| a')
  assert.equal(after('  |a\n\tb|', back), '|a\nb|')
  assert.equal(after('|', back), '|')
})

test('kurung penutup mundur satu tingkat hanya di awal baris', () => {
  assert.equal(after('{\n    |', (state) => closeBracket(state, '}')), '{\n  }|')
  assert.equal(closeBracket(read('{\n  a|'), '}'), null)
  assert.equal(closeBracket(read('{\n|'), '}'), null)
  assert.equal(closeBracket(read('{\n | |'), '}'), null)
})
