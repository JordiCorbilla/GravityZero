import { test, expect } from 'vitest'
import { createWorld } from '../src/flight/model'
import { interact, trade } from '../src/flight/economy'
import { step } from '../src/flight/simulation'

test('world: the launch station and its docking zone must be clear of celestial bodies', () => {
  for(const seed of [2,12,345]) {
    const w=createWorld(seed)
    for(const b of w.bodies) {
      const clearance=Math.hypot(b.x-w.station.x,b.y-w.station.y)-b.r
      expect(clearance, b.kind+' overlaps the station docking approach').toBeGreaterThan(85)
    }
  }
})

test('simulation: fly to ore and back under engine power and dock without teleporting', () => {
  const w=createWorld(12)
  interact(w)
  trade(w,'accept')
  interact(w)
  for(let i=0;i<360 && w.x<100;i++) step(w,new Set(['KeyW','Space']),1/60)
  expect(w.x).toBeGreaterThanOrEqual(100)
  for(let i=0;i<3;i++) interact(w)
  expect(w.mined).toBeGreaterThanOrEqual(3)
  for(let i=0;i<480 && Math.hypot(w.x,w.y)>70;i++) step(w,new Set(['KeyS','Space']),1/60)
  interact(w)
  expect(w.docked, 'Ship must be able to fly back inside docking range after mining').toBe(true)
  expect(w.phase).toBe('play')
  trade(w,'sell')
  trade(w,'upgrade')
  expect(w.level).toBe(2)
})
