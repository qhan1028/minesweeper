/*
 * Created by Lin Liang-Han on 2023-7-11.
 */

import { Cell } from "@/types/cell";
import { State } from "@/types/state";

export const i2rc =
  (rows: number, columns: number) =>
  (i: number): [number, number] | undefined => {
    if (i < 0 || i >= rows * columns) return undefined;

    const row = Math.floor(i / columns);
    const column = i % columns;

    return [row, column];
  };

export const rc2i =
  (rows: number, columns: number) =>
  (row: number, column: number): number | undefined => {
    if (row < 0 || row >= rows || column < 0 || column >= columns) return undefined;

    return columns * row + column;
  };

export const i2square =
  (rows: number, columns: number) =>
  (i: number): number[] => {
    const rc = i2rc(rows, columns)(i);
    if (!rc) return [];

    const [row, column] = rc;
    const square: number[] = [];

    rc2square(rows, columns)(row, column).forEach(([r, c]) => {
      const idx = rc2i(rows, columns)(r, c);
      if (typeof idx === "number") square.push(idx);
    });

    return square;
  };

export const rc2square =
  (rows: number, columns: number) =>
  (row: number, column: number): [number, number][] => {
    const square: [number, number][] = [];

    for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r += 1) {
      for (let c = Math.max(0, column - 1); c <= Math.min(columns - 1, column + 1); c += 1) {
        square.push([r, c]);
      }
    }

    return square;
  };

export const initTable = (rows: number, columns: number): Cell[][] =>
  new Array(rows).fill(0).map((_, row) =>
    new Array(columns).fill(0).map((_, column) => ({
      row,
      column,
      surroundingMines: 0,
      surroundingFlags: 0,
    })),
  );

export const shuffle = <T>(items: T[], random: () => number = Math.random): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const plantMines = (
  table: Cell[][],
  mines: number,
  safeRow: number,
  safeColumn: number,
  random: () => number = Math.random,
): Cell[][] => {
  const rows = table.length;
  const columns = rows ? table[0].length : 0;
  if (rows === 0 || columns === 0 || mines <= 0) return table;

  const indexToRowColumn = i2rc(rows, columns);
  const rowColumnToIndex = rc2i(rows, columns);
  const getRowColumnSquare = rc2square(rows, columns);

  const safeIndex = rowColumnToIndex(safeRow, safeColumn);
  const candidateIndices = Array.from(Array(rows * columns).keys()).filter((i) => i !== safeIndex);
  const mineIndices = shuffle(candidateIndices, random).slice(0, Math.min(mines, candidateIndices.length));

  mineIndices.forEach((index) => {
    const rowColumn = indexToRowColumn(index);
    if (!rowColumn) return;

    const [row, column] = rowColumn;
    table[row][column].isMine = true;

    getRowColumnSquare(row, column).forEach(([r, c]) => {
      if (r === row && c === column) return;
      table[r][c].surroundingMines += 1;
    });
  });

  return table;
};

export const openCell = (table: Cell[][], row: number, column: number) => {
  const rows = table.length;
  const columns = rows ? table[0].length : 0;

  // Out of boundary
  if (row < 0 || column < 0 || row >= rows || column >= columns) return table;

  // Get cell
  const cell = table[row][column];

  // Already visited
  if (cell.isOpened) return table;
  cell.isOpened = true;

  // Unflag cell
  if (cell.isFlagged) flagCell(table, row, column);

  // Bump into mine
  if (cell.isMine) return table;

  // No surrounding mines
  if (cell.surroundingMines === 0) {
    rc2square(rows, columns)(row, column).forEach(([r, c]) => openCell(table, r, c));
  }

  return table;
};

export const openSquare = (table: Cell[][], row: number, column: number) => {
  const rows = table.length;
  const columns = rows ? table[0].length : 0;

  // Out of boundary
  if (row < 0 || column < 0 || row >= rows || column >= columns) return table;

  rc2square(rows, columns)(row, column).forEach(([r, c]) => {
    if (!table[r][c].isFlagged) openCell(table, r, c);
  });

  return table;
};

export const flagCell = (table: Cell[][], row: number, column: number) => {
  const rows = table.length;
  const columns = rows ? table[0].length : 0;

  // Out of boundary
  if (row < 0 || column < 0 || row >= rows || column >= columns) return table;

  // Get cell
  const cell = table[row][column];

  // Clear flag if is opened
  if (cell.isOpened && !cell.isFlagged) return table;

  cell.isFlagged = !cell.isFlagged;

  rc2square(rows, columns)(row, column).forEach(([r, c]) => {
    if (r === row && c === column) return;
    table[r][c].surroundingFlags += cell.isFlagged ? 1 : -1;
  });

  return table;
};

export const evaluateGameState = (table: Cell[][], mines: number): State.FAILED | State.SUCCEED | undefined => {
  const rows = table.length;
  const columns = rows ? table[0].length : 0;
  if (rows === 0 || columns === 0) return undefined;

  const { alive, cleared } = table.flat().reduce(
    (s, cell) => ({
      alive: s.alive && !(cell.isMine && cell.isOpened),
      cleared: s.cleared + (!cell.isMine && cell.isOpened ? 1 : 0),
    }),
    { alive: true, cleared: 0 },
  );

  if (!alive) return State.FAILED;
  if (cleared === rows * columns - mines) return State.SUCCEED;
  return undefined;
};
