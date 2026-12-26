// 問題データの整合性: node tests/data.mjs
import { LECTURES } from '../public/static/js/lectures/index.js'
import { EXAM_QUIZ } from '../public/static/js/pages/exam-data.js'
import { readdirSync } from 'node:fs'
let bad = 0, n = 0
const check = (id, items) => items.forEach((q, i) => {
  n++
  const fail = (m) => { bad++; console.log(id, i + 1, m, q.q.slice(0, 60)) }
  if (!q.q || !q.explain) fail('問題文か解説が空')
  const ans = q.kind === 'multi' ? q.answer : [q.answer]
  if (q.kind !== 'input') {
    if (!ans.every((a) => Number.isInteger(a) && a >= 0 && a < q.opts.length)) fail('正解番号が範囲外')
    if (new Set(q.opts).size !== q.opts.length) fail('選択肢の重複')
  } else if (!String(q.answer).length) fail('答えが空')
})
LECTURES.forEach((l) => check('lec' + l.n, l.quiz))
check('exam', EXAM_QUIZ)
const dir = new URL('../public/static/js/pages/', import.meta.url)
for (const f of readdirSync(dir).filter((f) => f.startsWith('exam-data'))) {
  const m = await import(new URL(f, dir))
  for (const [k, v] of Object.entries(m)) if (/QUIZ/.test(k) && v !== EXAM_QUIZ) check(k, v)
}
console.log(`${n} 問を確認、不備 ${bad} 件`)
process.exit(bad ? 1 : 0)
