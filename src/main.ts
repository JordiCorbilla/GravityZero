import { Game } from './engine/Game';

const main = async () => {
  const game = new Game({
    width: window.innerWidth ?? 1280,
    height: window.innerHeight ?? 720,
    title: 'GRAVITY ZERO',
    saveKey: 'gravity-zero-save',
  });

  await game.init();

  // Append canvas to DOM and ensure it's visible
  if (game.getCanvas()) {
    document.body.innerHTML = '';
    document.body.appendChild(game.getCanvas());
    document.body.style.margin = '0';
    document.body.style.overflow = 'hidden';
    document.body.style.background = '#000';
  }

  // Start the game loop
  game.start();
};

main();
