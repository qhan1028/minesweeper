import { describe, expect, it } from "vitest";
import {
  evaluateGameState,
  flagCell,
  i2rc,
  i2square,
  initTable,
  openCell,
  openSquare,
  plantMines,
  rc2i,
  rc2square,
  shuffle,
} from "@/util/table";
import { State } from "@/types/state";

const createSeededRandom = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

describe("coordinate helpers", () => {
  it("converts between 1D indices and 2D row/column coordinates", () => {
    const toRC = i2rc(3, 4);
    const toI = rc2i(3, 4);

    expect(toRC(0)).toEqual([0, 0]);
    expect(toRC(5)).toEqual([1, 1]);
    expect(toRC(11)).toEqual([2, 3]);
    expect(toRC(-1)).toBeUndefined();
    expect(toRC(12)).toBeUndefined();

    expect(toI(0, 0)).toBe(0);
    expect(toI(1, 1)).toBe(5);
    expect(toI(2, 3)).toBe(11);
    expect(toI(-1, 0)).toBeUndefined();
    expect(toI(3, 0)).toBeUndefined();
    expect(toI(0, 4)).toBeUndefined();
  });

  it("computes surrounding squares clamped to board boundaries", () => {
    expect(rc2square(3, 3)(0, 0)).toEqual([
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ]);
    expect(rc2square(3, 3)(1, 1)).toHaveLength(9);
    expect(i2square(3, 3)(0)).toEqual([0, 1, 3, 4]);
    expect(i2square(3, 3)(99)).toEqual([]);
  });
});

describe("board generation and mine placement", () => {
  it("initializes a board with expected dimensions and default cell values", () => {
    const table = initTable(4, 5);

    expect(table).toHaveLength(4);
    table.forEach((row, r) => {
      expect(row).toHaveLength(5);
      row.forEach((cell, c) => {
        expect(cell).toEqual({
          row: r,
          column: c,
          surroundingMines: 0,
          surroundingFlags: 0,
        });
      });
    });
  });

  it("shuffles without mutating the input array", () => {
    const original = [0, 1, 2, 3, 4, 5, 6, 7];
    const shuffled = shuffle(original, createSeededRandom(42));

    expect(original).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(shuffled).toHaveLength(original.length);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(original);
    expect(shuffled).not.toEqual(original);
  });

  it("places exact mine count, keeps the first clicked cell safe, and computes surrounding mine counts", () => {
    const rows = 5;
    const columns = 6;
    const mines = 8;
    const safeRow = 2;
    const safeColumn = 3;

    const table = initTable(rows, columns);
    plantMines(table, mines, safeRow, safeColumn, createSeededRandom(1234));

    const mineCells = table.flat().filter((cell) => cell.isMine);
    expect(mineCells).toHaveLength(mines);
    expect(table[safeRow][safeColumn].isMine).toBeFalsy();

    // Verify surroundingMines matches actual adjacent mine count for every cell
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < columns; c += 1) {
        const expectedAdjacentMines = rc2square(rows, columns)(r, c).filter(
          ([nr, nc]) => !(nr === r && nc === c) && table[nr][nc].isMine,
        ).length;
        expect(table[r][c].surroundingMines).toBe(expectedAdjacentMines);
      }
    }
  });

  it("never places a mine on the safe cell even when filling all other cells", () => {
    const table = initTable(3, 3);
    plantMines(table, 8, 1, 1, createSeededRandom(99));

    expect(table[1][1].isMine).toBeFalsy();
    expect(table[1][1].surroundingMines).toBe(8);
    expect(table.flat().filter((c) => c.isMine)).toHaveLength(8);
  });
});

describe("reveal, flood-fill, and chord opening", () => {
  it("flood-fills contiguous zero-mine regions and stops at numbered borders", () => {
    // 4x4 board with a single mine at (3, 3)
    const table = initTable(4, 4);
    table[3][3].isMine = true;
    table[2][2].surroundingMines = 1;
    table[2][3].surroundingMines = 1;
    table[3][2].surroundingMines = 1;

    openCell(table, 0, 0);

    // Every non-mine cell should be revealed, mine stays closed
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (r === 3 && c === 3) {
          expect(table[r][c].isOpened).toBeFalsy();
        } else {
          expect(table[r][c].isOpened).toBe(true);
        }
      }
    }
  });

  it("reveals only the clicked cell when it has surrounding mines", () => {
    const table = initTable(3, 3);
    table[0][0].isMine = true;
    table[0][1].surroundingMines = 1;
    table[1][0].surroundingMines = 1;
    table[1][1].surroundingMines = 1;

    openCell(table, 1, 1);

    expect(table[1][1].isOpened).toBe(true);
    expect(table.flat().filter((c) => c.isOpened)).toHaveLength(1);
  });

  it("ignores out-of-bounds reveal calls safely", () => {
    const table = initTable(2, 2);
    openCell(table, -1, 0);
    openCell(table, 2, 2);

    expect(table.flat().some((c) => c.isOpened)).toBe(false);
  });

  it("opens unflagged neighbors with openSquare while leaving flagged cells closed", () => {
    const table = initTable(3, 3);
    table[0][0].isMine = true;
    table[0][1].surroundingMines = 1;
    table[1][0].surroundingMines = 1;
    table[1][1].surroundingMines = 1;

    openCell(table, 1, 1);
    flagCell(table, 0, 0);
    openSquare(table, 1, 1);

    expect(table[0][0].isOpened).toBeFalsy();
    expect(table[0][0].isFlagged).toBe(true);
    expect(table[0][1].isOpened).toBe(true);
    expect(table[1][0].isOpened).toBe(true);
    expect(table[2][2].isOpened).toBe(true);
  });
});

describe("flagging", () => {
  it("toggles flags and updates surroundingFlags on neighboring cells", () => {
    const table = initTable(3, 3);

    flagCell(table, 1, 1);
    expect(table[1][1].isFlagged).toBe(true);
    expect(table[1][1].surroundingFlags).toBe(0);
    expect(table[0][0].surroundingFlags).toBe(1);
    expect(table[0][1].surroundingFlags).toBe(1);
    expect(table[2][2].surroundingFlags).toBe(1);

    // Unflagging restores neighbor counts to 0
    flagCell(table, 1, 1);
    expect(table[1][1].isFlagged).toBe(false);
    expect(table.flat().every((c) => c.surroundingFlags === 0)).toBe(true);
  });

  it("does not allow flagging an already opened cell", () => {
    const table = initTable(2, 2);
    table[0][0].surroundingMines = 1;

    openCell(table, 0, 0);
    flagCell(table, 0, 0);

    expect(table[0][0].isFlagged).toBeFalsy();
    expect(table[0][1].surroundingFlags).toBe(0);
  });

  it("clears flag and decrements neighbor counts if a flagged cell is opened directly", () => {
    const table = initTable(2, 2);
    table[1][1].isMine = true;
    table[0][0].surroundingMines = 1;
    table[0][1].surroundingMines = 1;
    table[1][0].surroundingMines = 1;

    flagCell(table, 0, 0);
    expect(table[0][1].surroundingFlags).toBe(1);

    openCell(table, 0, 0);
    expect(table[0][0].isOpened).toBe(true);
    expect(table[0][0].isFlagged).toBe(false);
    expect(table[0][1].surroundingFlags).toBe(0);
  });
});

describe("win and loss detection", () => {
  it("returns undefined on an empty or in-progress board", () => {
    expect(evaluateGameState([], 1)).toBeUndefined();

    const table = initTable(2, 2);
    table[1][1].isMine = true;
    table[0][0].surroundingMines = 1;
    table[0][1].surroundingMines = 1;
    table[1][0].surroundingMines = 1;

    expect(evaluateGameState(table, 1)).toBeUndefined();

    openCell(table, 0, 0);
    expect(evaluateGameState(table, 1)).toBeUndefined();
  });

  it("detects loss when a mine cell is opened", () => {
    const table = initTable(2, 2);
    table[1][1].isMine = true;

    openCell(table, 1, 1);
    expect(evaluateGameState(table, 1)).toBe(State.FAILED);
  });

  it("detects victory when all non-mine cells are opened", () => {
    const table = initTable(2, 2);
    table[1][1].isMine = true;
    table[0][0].surroundingMines = 1;
    table[0][1].surroundingMines = 1;
    table[1][0].surroundingMines = 1;

    openCell(table, 0, 0);
    openCell(table, 0, 1);
    openCell(table, 1, 0);

    expect(evaluateGameState(table, 1)).toBe(State.SUCCEED);
  });
});
