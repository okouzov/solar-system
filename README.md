# Orrery — Solar System Simulation

An interactive 3D simulation of the solar system built with [Three.js](https://threejs.org/). No build step, no external dependencies — plain static files, self-contained (Three.js is vendored in `vendor/`).

**Live demo:** https://okouzov.github.io/solar-system/

## Features

- Real Keplerian orbits for all 8 planets and Pluto, computed from J2000 orbital elements (eccentricity, inclination, node and perihelion angles)
- Adjustable time flow: from real time up to years per second, with presets and pause
- Earth's Moon, Saturn's rings with the Cassini division, a 3,200-particle asteroid belt
- ~17,000-star background with a Milky Way band and nebulae, bloom post-processing
- Procedural canvas textures — no image assets
- Glassmorphism HUD: click any body to fly to it and follow it as it orbits

Distances are gently compressed and planet sizes exaggerated so the whole system is visible in one view; orbital shapes, periods and axial tilts are real.

## Run locally

Any static server works:

```
python -m http.server 8123
```

Then open http://localhost:8123.

## Controls

- **Drag** to orbit, **scroll** to zoom
- **Click** a planet (in the scene, its label, or the list) to fly to and follow it
- **Space** to pause, **Esc** to deselect
