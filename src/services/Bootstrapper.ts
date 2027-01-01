import { Game } from '../engine/Game';
import { Player } from '../entities/Player';
import { UniverseGenerator } from './UniverseGeneration';

/** Single startup path: initialize the systems, then register the world. */
export async function createGameInstance(): Promise<Game> {
  const game = new Game({
    width: window.innerWidth,
    height: window.innerHeight,
    title: 'GRAVITY ZERO',
    saveKey: 'gravity-zero-save',
  });
  await game.init();
  const player = new Player({ x: -500, y: 300 });
  const universe = new UniverseGenerator();
  game.addEntities(universe.generateUniverse());
  game.setPlayer(player);
  return game;
}
