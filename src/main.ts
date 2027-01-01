import { createGameInstance } from './services/Bootstrapper';

async function main(): Promise<void> {
  const game = await createGameInstance();
  window.addEventListener('resize', () => game.resize(window.innerWidth, window.innerHeight));
  game.start();
  document.getElementById('startup-status')?.remove();
}

main().catch(error => {
  console.error('GravityZero startup failed:', error);
  const status = document.getElementById('startup-status');
  if (status) status.textContent = 'GravityZero could not start. See the browser console for details.';
});
