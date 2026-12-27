import test from 'node:test'
import assert from 'node:assert/strict'
import { TEAR_PX, STRETCH_FROM, stretch, unstretch, velocityOf, willTear, snapBack, fall } from './tear.js'

test('the paper follows 1:1, then stretches but never past its limit', () => {
  assert.equal(stretch(-20), 0)
  assert.equal(stretch(60), 60)
  assert.ok(stretch(200) > STRETCH_FROM && stretch(200) < 200)
  assert.ok(stretch(1e6) < STRETCH_FROM + 40)
  for (const raw of [0, 60, 120, 150, 400]) assert.ok(Math.abs(unstretch(stretch(raw)) - raw) < 1e-6)
})

test('a flick tears, a nudge does not, and pushing back up cancels', () => {
  assert.equal(willTear(TEAR_PX + 1, 0), true)
  assert.equal(willTear(30, 1000), true) // short, fast flick
  assert.equal(willTear(10, 150), false) // slow nudge
  assert.equal(willTear(100, -600), false) // changed their mind
})

test('speed uses only the last moments, so a pause before letting go counts as still', () => {
  assert.equal(velocityOf([{ y: 0, t: 0 }, { y: 40, t: 40 }], 40), 1000)
  assert.equal(velocityOf([{ y: 0, t: 0 }, { y: 40, t: 40 }], 400), 0)
  assert.equal(velocityOf([{ y: 5, t: 10 }], 10), 0)
})

test('snap-back starts where the paper is, keeps its speed, and settles without a bounce', () => {
  assert.equal(snapBack(60, 300, 0).y, 60)
  assert.ok(snapBack(60, 300, 0.01).y > 60) // still moving down at first
  assert.ok(snapBack(60, -3000, 0.1).y >= 0) // never above the slot
  assert.equal(snapBack(60, 0, 1).done, true)
})

test('the torn paper keeps its speed, only ever falls, and fades out', () => {
  assert.deepEqual(fall(80, 500, 0), { y: 80, opacity: 1, done: false })
  assert.ok(fall(80, -500, 0.05).y > 80)
  const end = fall(80, 500, 1)
  assert.equal(end.done, true)
  assert.equal(end.opacity, 0)
})
