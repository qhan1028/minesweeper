# Minesweeper

A classic Minesweeper web application built with Next.js, React, TypeScript, Material UI, and RxJS.

**Live Demo:** [https://minesweeper-roan.vercel.app](https://minesweeper-roan.vercel.app)

## Features

- **First-click safety:** Mines are placed after your first move so the initial cell is always safe.
- **Classic gameplay:** Left-click to reveal cells with automatic flood-fill for empty regions, right-click to flag suspected mines, and double-click revealed numbers to chord-open surrounding cells once matching flags are placed.
- **Customizable board:** Configure rows (1–25), columns (1–50), and mine count via the settings dialog.
- **Live timer & status feedback:** Digital elapsed timer, emoji status indicator, mine visibility toggle, and win/loss snackbar notifications.

## Tech Stack

- **Framework:** Next.js (App Router) & React
- **Language:** TypeScript (`strict` mode)
- **UI:** Material UI (`@mui/material`, `@mui/icons-material`) & Emotion
- **State / Events:** RxJS (`BehaviorSubject` / `Subject`)
- **Testing & Quality:** Vitest, React Testing Library, ESLint, Prettier

## Getting Started

### Prerequisites

- Node.js 22+
- Yarn 1.x

### Install Dependencies

```bash
yarn install
```

### Local Development

```bash
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

| Command          | Description                                   |
| ---------------- | --------------------------------------------- |
| `yarn dev`       | Start the Next.js development server          |
| `yarn build`     | Create an optimized production build          |
| `yarn start`     | Run the production server                     |
| `yarn lint`      | Run ESLint across the project                 |
| `yarn typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `yarn test`      | Run the Vitest unit test suite                |

## License

This project is licensed under the [MIT License](LICENSE).
