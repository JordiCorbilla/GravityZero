import { test, expect } from 'vitest'
import { createWorld, encode, decode } from '../src/flight/model'
import { interact, trade } from '../src/flight/economy'
import { step, damage } from '../src/flight/simulation'

test('world: seeded scenery, starter lane, persistence', () => {
  const w = createWorld(12)
  expect(w.rocks.length).toBeGreaterThanOrEqual(25)
  expect(w.enemies.length).toBeGreaterThanOrEqual(3)
  expect(w.bodies.some(b=>b.kind==='moon')).toBe(true)
  expect(w.rocks).toEqual(createWorld(12).rocks)
  expect(w.rocks).not.toEqual(createWorld(13).rocks)
  w.x=432; w.cargo.crystal=2
  expect(decode(encode(w))).toEqual(w)
})
test('simulation: gravity accelerates free flight toward mass', () => {
  const w=createWorld(2)
  w.assist=false
  w.bodies=[{...w.bodies[0],x:250,y:0,r:10,mu:1000000,kind:'planet'}]
  step(w,new Set(),1/60)
  expect(w.vx).toBeGreaterThan(0)
  expect(Number.isFinite(w.vx)).toBe(true)
})
test('simulation: thrust, rotation, fire, shield and death', () => {
  const w=createWorld(2)
  step(w,new Set(['KeyW','KeyD','Space']),1/60)
  expect(w.shots.some(s=>!s.hostile)).toBe(true)
  expect(w.vx).toBeGreaterThan(0)
  expect(w.angle).not.toBe(0)
  expect(w.fuel).toBeLessThan(100)
  w.time=30
  damage(w,10)
  expect(w.shield).toBeLessThan(50)
  expect(w.hull).toBe(100)
  damage(w,10000)
  expect(w.phase).toBe('lost')
})
test('simulation: pirates move and attack', () => {
  const w=createWorld(12)
  w.time=30
  w.enemies=[{...w.enemies[0],x:240,y:20,cooldown:0}]
  let fired=false
  for(let i=0;i<180;i++){
    step(w,new Set(),1/60)
    fired ||= w.shots.some(s=>s.hostile)
  }
  expect(w.enemies[0].x).not.toBe(240)
  expect(fired).toBe(true)
})
test('economy: campaign requires mining, combat and upgrade before escape', () => {
  const w=createWorld(2)
  interact(w)
  expect(w.docked).toBe(true)
  trade(w,'accept')
  expect(w.contract).toBe(true)
  trade(w,'jump')
  expect(w.phase).toBe('play')
  interact(w)
  w.x=150
  for(let i=0;i<3;i++) interact(w)
  expect(w.cargo.iron).toBe(3)
  expect(w.mined).toBeGreaterThanOrEqual(3)
  w.x=0
  interact(w)
  trade(w,'sell')
  expect(w.credits).toBeGreaterThanOrEqual(50)
  trade(w,'upgrade')
  expect(w.level).toBe(2)
  trade(w,'jump')
  expect(w.phase).toBe('play')
  interact(w)
  w.x=200
  w.enemies=[{...w.enemies[0],x:300,y:0,hp:1}]
  for(let i=0;i<120 && !w.kills;i++) step(w,new Set(['Space']),1/60)
  expect(w.kills).toBeGreaterThan(0)
  w.x=w.y=w.vx=w.vy=0
  interact(w)
  trade(w,'jump')
  expect(w.phase).toBe('won')
})
