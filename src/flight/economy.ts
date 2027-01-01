import { World, Rock } from './model';

const STATION_RANGE = 75;
const MINE_RANGE = 80;
const SALVAGE_RANGE = 60;
const CARGO_CAPACITY = 20;

const ORE_PRICES: Record<string, number> = {
  iron: 20,
  titanium: 18,
  crystal: 25,
  fuel: 8,
  rare: 40
};

const FUEL_PRICE_PER_UNIT = 2;
const REPAIR_PRICE_PER_POINT = 3;
const UPGRADE_COST = 50;

function dist(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function totalCargo(w: World): number {
  let sum = 0;
  for (const key of Object.keys(w.cargo)) {
    sum += w.cargo[key];
  }
  return sum;
}

export function setMessage(w: World, msg: string): void {
  w.message = msg;
  w.messageTime = w.time;
}

function findNearestRock(w: World): Rock | null {
  let best: Rock | null = null;
  let bestDist = Infinity;
  for (const rock of w.rocks) {
    if (rock.amount <= 0) continue;
    const d = dist(w.x, w.y, rock.x, rock.y);
    if (d < bestDist) {
      bestDist = d;
      best = rock;
    }
  }
  return best;
}

function findNearestWreck(w: World): number {
  let bestIdx = -1;
  let bestDist = Infinity;
  for (let i = 0; i < w.wrecks.length; i++) {
    if (w.wrecks[i].collected) continue;
    const d = dist(w.x, w.y, w.wrecks[i].x, w.wrecks[i].y);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function nearStation(w: World): boolean {
  return dist(w.x, w.y, w.station.x, w.station.y) <= STATION_RANGE;
}

const DIRECTIONS = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];

function bearing(w: World, tx: number, ty: number): string {
  const ang = Math.atan2(ty - w.y, tx - w.x);
  const idx = Math.round(ang / (Math.PI / 4));
  return DIRECTIONS[((idx % 8) + 8) % 8];
}

export function interact(w: World): void {
  if (w.phase !== 'play') return;

  // Toggle docking at station
  if (nearStation(w)) {
    if (w.docked) {
      w.docked = false;
      setMessage(w, 'Undocked from station');
    } else {
      w.docked = true;
      w.vx = 0;
      w.vy = 0;
      w.omega = 0;
      setMessage(w, 'Docked at station');
    }
    return;
  }

  if (w.docked) return;

  // Try mining nearest rock
  const rock = findNearestRock(w);
  if (rock) {
    const d = dist(w.x, w.y, rock.x, rock.y);
    if (d <= MINE_RANGE + rock.r) {
      if (totalCargo(w) >= CARGO_CAPACITY) {
        setMessage(w, 'Cargo hold full');
        return;
      }
      if (rock.amount <= 0) {
        setMessage(w, 'Rock depleted');
        return;
      }
      rock.amount--;
      w.cargo[rock.ore] = (w.cargo[rock.ore] || 0) + 1;
      w.mined++;
      setMessage(w, `Mined 1 ${rock.ore} (${rock.amount} remaining)`);
      return;
    }
  }

  // Try collecting salvage from wrecks
  const wreckIdx = findNearestWreck(w);
  if (wreckIdx >= 0) {
    const wreck = w.wrecks[wreckIdx];
    const d = dist(w.x, w.y, wreck.x, wreck.y);
    if (d <= SALVAGE_RANGE) {
      let collected = 0;
      for (const key of Object.keys(wreck.salvage)) {
        const amt = wreck.salvage[key];
        if (amt > 0 && totalCargo(w) < CARGO_CAPACITY) {
          w.cargo[key] = (w.cargo[key] || 0) + amt;
          wreck.salvage[key] = 0;
          collected += amt;
        }
      }
      if (collected > 0) {
        wreck.collected = true;
        setMessage(w, `Salvaged ${collected} items from wreck`);
      } else {
        setMessage(w, 'Cargo hold full');
      }
      return;
    }
  }

  // Try collecting loot points
  if (w.loot.length > 0) {
    let closest = -1;
    let closestDist = Infinity;
    for (let i = 0; i < w.loot.length; i++) {
      const d = dist(w.x, w.y, w.loot[i].x, w.loot[i].y);
      if (d < closestDist) {
        closestDist = d;
        closest = i;
      }
    }
    if (closest >= 0 && closestDist <= SALVAGE_RANGE) {
      // Loot gives random resource
      const ores = ['iron', 'titanium', 'crystal', 'fuel'];
      const ore = ores[Math.floor(w.time * 1000) % ores.length];
      if (totalCargo(w) < CARGO_CAPACITY) {
        w.cargo[ore] = (w.cargo[ore] || 0) + 1;
        w.loot.splice(closest, 1);
        setMessage(w, `Collected ${ore} from wreckage`);
      } else {
        setMessage(w, 'Cargo hold full');
      }
      return;
    }
  }

  setMessage(w, 'Nothing in range to interact with');
}

export function trade(w: World, action: string): void {
  if (w.phase !== 'play') return;

  if (!w.docked) {
    setMessage(w, 'Must be docked to trade');
    return;
  }

  switch (action) {
    case 'accept': {
      if (!w.contract) {
        w.contract = true;
        w.mission.accepted = true;
        setMessage(w, 'Contract accepted: Mine 3 ore, destroy 1 pirate, earn 50 credits, upgrade to level 2, return home and jump');
      } else {
        setMessage(w, 'Contract already active');
      }
      break;
    }

    case 'sell': {
      let totalEarned = 0;
      for (const key of Object.keys(w.cargo)) {
        const amt = w.cargo[key];
        if (amt > 0) {
          const price = ORE_PRICES[key] || 5;
          totalEarned += amt * price;
          w.cargo[key] = 0;
        }
      }
      if (totalEarned > 0) {
        w.credits += totalEarned;
        setMessage(w, `Sold cargo for ${totalEarned} credits`);
      } else {
        setMessage(w, 'Nothing to sell');
      }
      break;
    }

    case 'fuel': {
      const needed = 100 - w.fuel;
      if (needed <= 0) {
        setMessage(w, 'Fuel tank full');
        break;
      }
      const cost = Math.ceil(needed * FUEL_PRICE_PER_UNIT);
      if (w.credits >= cost) {
        w.credits -= cost;
        w.fuel = 100;
        setMessage(w, `Refueled for ${cost} credits`);
      } else {
        // Partial refuel
        const affordable = Math.floor(w.credits / FUEL_PRICE_PER_UNIT);
        if (affordable > 0) {
          w.fuel += affordable;
          w.credits -= affordable * FUEL_PRICE_PER_UNIT;
          setMessage(w, `Partial refuel: +${affordable} fuel for ${affordable * FUEL_PRICE_PER_UNIT} credits`);
        } else {
          setMessage(w, 'Not enough credits to refuel');
        }
      }
      break;
    }

    case 'repair': {
      const needed = 100 - w.hull;
      if (needed <= 0) {
        setMessage(w, 'Hull already at maximum');
        break;
      }
      const cost = Math.ceil(needed * REPAIR_PRICE_PER_POINT);
      if (w.credits >= cost) {
        w.credits -= cost;
        w.hull = 100;
        setMessage(w, `Hull repaired for ${cost} credits`);
      } else {
        const affordable = Math.floor(w.credits / REPAIR_PRICE_PER_POINT);
        if (affordable > 0) {
          w.hull += affordable;
          w.credits -= affordable * REPAIR_PRICE_PER_POINT;
          setMessage(w, `Partial repair: +${affordable} hull for ${affordable * REPAIR_PRICE_PER_POINT} credits`);
        } else {
          setMessage(w, 'Not enough credits to repair');
        }
      }
      break;
    }

    case 'upgrade': {
      if (w.level >= 2) {
        setMessage(w, 'Already at maximum level');
        break;
      }
      if (w.credits >= UPGRADE_COST) {
        w.credits -= UPGRADE_COST;
        w.level = 2;
        setMessage(w, `Upgraded to level ${w.level} for ${UPGRADE_COST} credits`);
      } else {
        setMessage(w, `Need ${UPGRADE_COST} credits to upgrade (have ${Math.floor(w.credits)})`);
      }
      break;
    }

    case 'jump': {
      // Check mission completion
      if (!w.contract) {
        setMessage(w, 'No active contract. Accept one first.');
        break;
      }
      const mineOk = w.mission.accepted && w.mined >= w.mission.mineTarget;
      const killOk = w.kills >= w.mission.killTarget;
      const creditOk = w.credits >= 0; // earned credits tracked by having spent or having had them
      const upgradeOk = w.level >= w.mission.upgradeLevel;

      if (!mineOk) {
        setMessage(w, `Mission incomplete: mined ${w.mined}/${w.mission.mineTarget} ore`);
        break;
      }
      if (!killOk) {
        setMessage(w, `Mission incomplete: killed ${w.kills}/${w.mission.killTarget} pirates`);
        break;
      }
      if (!upgradeOk) {
        setMessage(w, `Mission incomplete: need level ${w.mission.upgradeLevel}, have level ${w.level}`);
        break;
      }

      // Win!
      w.phase = 'won';
      w.mission.jumped = true;
      setMessage(w, 'Hyperspace jump successful! You escaped the solar system!');
      break;
    }

    default:
      setMessage(w, `Unknown trade action: ${action}`);
      break;
  }
}

export function objective(w: World): string {
  if (w.phase === 'won') return 'You escaped! Victory!';
  if (w.phase === 'lost') return 'Ship destroyed. Game over.';

  if (!w.contract) {
    return 'Dock at station and accept a contract [E to dock, then Accept]';
  }

  const mineOk = w.mined >= w.mission.mineTarget;
  const killOk = w.kills >= w.mission.killTarget;
  const upgradeOk = w.level >= w.mission.upgradeLevel;

  if (!mineOk) {
    const remaining = w.mission.mineTarget - w.mined;
    if (totalCargo(w) >= CARGO_CAPACITY) {
      return `Cargo hold full (${totalCargo(w)}/${CARGO_CAPACITY}) — dock and sell your ore`;
    }
    const rock = findNearestRock(w);
    if (rock) {
      const d = Math.round(dist(w.x, w.y, rock.x, rock.y));
      return `Mine ${remaining} more ore (${w.mined}/${w.mission.mineTarget}) — nearest ${rock.ore} rock ${d}m ${bearing(w, rock.x, rock.y)}`;
    }
    return `Mine ${remaining} more ore (${w.mined}/${w.mission.mineTarget})`;
  }

  if (!killOk) {
    return `Destroy ${w.mission.killTarget - w.kills} pirate(s) (${w.kills}/${w.mission.killTarget})`;
  }

  // Check if player has enough credits for upgrade (or already upgraded)
  if (!upgradeOk) {
    if (w.credits >= UPGRADE_COST) {
      return 'Dock and upgrade your ship to level 2';
    }
    return `Earn ${UPGRADE_COST - Math.floor(w.credits)} more credits, then upgrade`;
  }

  // All objectives met — return home and jump
  if (!nearStation(w)) {
    return 'Return to station and select Jump to escape!';
  }

  return 'Dock at station and select Jump to escape!';
}
