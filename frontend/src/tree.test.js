import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildTree, layoutTree, describeMove } from './tree.js'

const run = JSON.parse(readFileSync(new URL('../../sample-run.json', import.meta.url)))

test('tries that share moves share branches; each try gets an outcome leaf', () => {
  const { nodes, columns } = layoutTree(buildTree(run.tries))
  const outcomes = nodes.filter((n) => n.outcome)
  assert.equal(outcomes.length, 3)
  assert.equal(columns, 3)
  // "place_order 1000000" is used by tries 2 and 3 but drawn once
  const big = nodes.filter((n) => n.move === 'place_order 1000000')
  assert.equal(big.length, 1)
  assert.deepEqual(big[0].tryIds, [2, 3])
})

test('moves read as plain English with Indian number format', () => {
  assert.equal(describeMove('place_order 1000000'), 'Order ₹10,00,000')
  assert.equal(describeMove('claim_benefit bulk'), 'Claim bulk discount')
  assert.equal(describeMove('return_items 600000'), 'Return ₹6,00,000')
})
