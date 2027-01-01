import { Game, Entity } from './engine/Game';
import { InputManager } from './systems/Input';

const main = async () => {
  try {
    // Create game instance
    const game = new Game({
      width: window.innerWidth ?? 1280,
      height: window.innerHeight ?? 720,
      title: 'GRAVITY ZERO',
      saveKey: 'gravity-zero-save',
    });

    await game.init();

    // Handle window resize
    window.addEventListener('resize', () => {
      if (game.getCanvas()) {
        game.resize(window.innerWidth, window.innerHeight);
      }
    });

    // Start the game loop
    game.start();
  } catch (error) {
    console.error('Failed to start game:', error);
    
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.9);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: monospace;
      color: #ff4444;
      padding: 20px;
    `;
    errorDiv.textContent = 'Error initializing game. See console for details.';
    document.body.appendChild(errorDiv);
  }
};

main();