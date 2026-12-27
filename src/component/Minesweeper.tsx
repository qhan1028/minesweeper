/*
 * Created by Lin Liang-Han on 2023-7-11.
 */

import { FC, useCallback, useContext, useEffect, useState } from "react";
import { evaluateGameState, flagCell, initTable, openCell, openSquare, plantMines } from "@/util/table";
import { useLifecycles, useObservable } from "react-use";

import { Cell } from "@/types/cell";
import { DefaultConfig } from "@/types/config";
import { Message } from "@/component/snackbar/Message";
import { MinesweeperContext } from "@/context/MinesweeperContext";
import { SettingDialog } from "@/component/dialog/SettingDialog";
import { Stack } from "@mui/material";
import { State } from "@/types/state";
import { Table } from "@/component/Table";
import { Toolbar } from "@/component/Toolbar";
import classes from "./Minesweeper.module.css";
import { cloneDeep } from "lodash";

export const Minesweeper: FC = () => {
  /** Context */
  const { state$, config$, reqReset$, reqOpenCell$, reqOpenSquare$, reqFlagCell$ } = useContext(MinesweeperContext);
  const { rows, columns, mines } = useObservable(config$, DefaultConfig);

  /** State */
  const [table, setTable] = useState<Cell[][]>([]);

  /** Callback */
  const handleReset = useCallback(() => {
    state$.next(State.INIT);
    reqOpenCell$.next(undefined);
    reqOpenSquare$.next(undefined);
    reqFlagCell$.next(undefined);

    setTable(initTable(rows, columns));
  }, [state$, reqOpenCell$, reqOpenSquare$, reqFlagCell$, rows, columns]);

  /** Lifecycle */
  useLifecycles(
    () => handleReset(),
    () => {
      state$.next(State.INIT);
      reqOpenCell$.next(undefined);
      reqOpenSquare$.next(undefined);
      reqFlagCell$.next(undefined);
    },
  );

  const handleStart = useCallback(
    (initRow: number, initColumn: number) => {
      setTable((oldTable) => {
        const newTable = cloneDeep(oldTable);

        // Plant mines (preventing first picked cell from being a mine)
        plantMines(newTable, mines, initRow, initColumn);

        // Open first cell
        openCell(newTable, initRow, initColumn);

        return newTable;
      });

      state$.next(State.START);
    },
    [mines, state$],
  );

  /** Check playing status */
  useEffect(() => {
    const nextState = evaluateGameState(table, mines);
    if (nextState !== undefined) {
      state$.next(nextState);
    }
  }, [mines, state$, table]);

  /** Subscriptions */
  useEffect(() => {
    const subscriptions = [
      reqReset$.subscribe(() => handleReset()),

      reqOpenCell$.subscribe((rc) => {
        if (!rc) return;
        const [r, c] = rc;

        if (state$.value === State.INIT) {
          handleStart(r, c);
        } else if (state$.value === State.PLAYING) {
          setTable((oldTable) => openCell(cloneDeep(oldTable), r, c));
        }
      }),

      reqOpenSquare$.subscribe((rc) => {
        if (!rc) return;
        const [r, c] = rc;

        if (state$.value === State.PLAYING) {
          setTable((oldTable) => openSquare(cloneDeep(oldTable), r, c));
        }
      }),

      reqFlagCell$.subscribe((rc) => {
        if (!rc) return;
        const [r, c] = rc;

        if (state$.value === State.PLAYING) {
          setTable((oldTable) => flagCell(cloneDeep(oldTable), r, c));
        }
      }),

      state$.subscribe((state) => {
        if (state === State.START) {
          state$.next(State.PLAYING);
        }
      }),

      config$.subscribe(() => handleReset()),
    ];

    return () => {
      subscriptions.forEach((s) => s.unsubscribe());
    };
  }, [handleReset, handleStart, state$, reqOpenCell$, reqReset$, reqFlagCell$, reqOpenSquare$, config$]);

  /** Render */
  return (
    <>
      <Stack className={classes.root}>
        <Toolbar />
        <Table table={table} />
      </Stack>

      <SettingDialog />
      <Message />
    </>
  );
};
