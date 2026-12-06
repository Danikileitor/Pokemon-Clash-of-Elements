# Pokémon: Clash of Elements

The first game of this saga.

RPG por turnos estilo Final Fantasy clásico ambientado en el universo Pokémon: sprites pixelart 2D sobre un mundo 3D. La historia gira en torno al choque entre el trío de aves legendarias (Articuno, Moltres y Zapdos) y el trío de segunda generación (Entei, Suicune y Raikou).

Proyecto de fans, gratuito y sin ánimo de lucro. Sprites y retratos de [PMDCollab SpriteCollab](https://sprites.pmdcollab.org/).

## Stack

- Vite + React + TypeScript
- PlayCanvas (`@playcanvas/react`) para el motor 3D
- Supabase como base de datos
- Netlify (hosting + Functions)

## Desarrollo

```bash
npm install
cp .env.example .env.local   # rellena las claves de Supabase
npm run dev
```

Otros comandos: `npm run build`, `npm run preview`, `npm run typecheck`.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `src/engine/` | Escenas y renderizado PlayCanvas |
| `src/battle/` | Lógica de combate por turnos (independiente del render) |
| `src/data/` | Tipos y datos de especies, movimientos y tipos |
| `src/story/` | Historia y diálogos |
| `src/ui/` | Interfaz React (título, cuestionario, menús) |
| `src/game/` | Estado global del juego |
| `src/lib/` | Clientes externos (Supabase, sprites) |
| `netlify/functions/` | Funciones serverless |
| `supabase/migrations/` | Esquema SQL de la base de datos |

## Hoja de ruta

1. Esqueleto del proyecto (hecho)
2. Esquema de Supabase y carga de las 1025 especies
3. Cuestionario del Pokémon inicial (mínimo 10 preguntas de 4 opciones)
4. Sprites animados de PMDCollab como billboards en el mundo 3D
5. Combate por turnos: 4 activos y 4 en reserva
6. Historia, diálogos y reclutamiento de Pokémon
