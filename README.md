# GravityZero

A browser-based 2D space exploration prototype written in TypeScript, rendered using HTML Canvas 2D and built with Vite.

<img width="1280" height="800" alt="image" src="https://github.com/user-attachments/assets/9e331996-8483-42a3-88b7-b942bc9d5904" />

<img width="1280" height="800" alt="image" src="https://github.com/user-attachments/assets/a55187f2-79a5-43a2-a0c9-db2d13193118" />


## Autonomous AI development

**GravityZero was originally built autonomously by a locally hosted AI coding agent.** The project is part of an experiment in autonomous software engineering, exploring how local large language models can transform a high-level game concept into a playable browser-based prototype.

The AI was responsible for the initial game design, software architecture and implementation, rather than simply assisting with individual code snippets. The objective is to evaluate the creative and technical capabilities of locally running AI agents, including their ability to develop complex interactive applications from natural-language instructions.

The original autonomous build is being refined through subsequent debugging and maintenance, including browser-rendering fixes. This repository documents both the capabilities and current limitations of autonomous AI-driven game development.

## Getting started

Install the locked dependencies from the repository directory and start the development server:

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. Do not double-click the source `index.html`: the browser needs the Vite server to resolve and transform TypeScript modules.

### Controls

- **WASD / arrow keys:** fly the ship.
- **Mouse:** aim / rotate the ship.
- **Touch:** on touch-enabled devices, use the on-screen joystick to move.

The initial rendering repair connects the player, camera, starfield, planets, asteroids, enemy ship visuals and HUD. Combat, mining, survival mechanics and gravity/orbital simulation are not yet integrated into the live game loop.

## Verification and production build

```bash
npm test
npm run build
npm run preview
```

The production build performs strict TypeScript checking before generating the static site in `dist/`. Serve that directory with a web server; the compiled assets use relative URLs so the site can also be deployed under a subdirectory. GitHub Pages deployment is not configured by this repository.
