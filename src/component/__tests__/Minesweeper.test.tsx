import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Minesweeper } from "@/component/Minesweeper";
import { MinesweeperContext, MinesweeperContextProps } from "@/context/MinesweeperContext";
import { Config } from "@/types/config";
import { Message } from "@/types/message";
import { State } from "@/types/state";
import { BehaviorSubject, Subject } from "rxjs";

const createTestContext = (config: Config): MinesweeperContextProps => ({
  state$: new BehaviorSubject<State>(State.INIT),
  config$: new BehaviorSubject<Config>(config),
  reqReset$: new Subject<void>(),
  reqOpenCell$: new BehaviorSubject<[number, number] | undefined>(undefined),
  reqOpenSquare$: new BehaviorSubject<[number, number] | undefined>(undefined),
  reqFlagCell$: new BehaviorSubject<[number, number] | undefined>(undefined),
  reqShowMines$: new BehaviorSubject<boolean>(false),
  reqOpenSettingDialog$: new BehaviorSubject<boolean>(false),
  reqMessage$: new BehaviorSubject<Message | undefined>(undefined),
});

describe("Minesweeper component", () => {
  it("renders the initial board in INIT state and transitions to PLAYING on first click", () => {
    const context = createTestContext({ rows: 3, columns: 3, mines: 1 });

    render(
      <MinesweeperContext.Provider value={context}>
        <Minesweeper />
      </MinesweeperContext.Provider>,
    );

    expect(screen.getByText("😐")).toBeInTheDocument();

    // Open the first cell via context stream (mirrors clicking a cell)
    act(() => {
      context.reqOpenCell$.next([0, 0]);
    });

    expect([State.PLAYING, State.SUCCEED]).toContain(context.state$.value);
  });

  it("resets back to INIT state when the reset button is triggered", () => {
    const context = createTestContext({ rows: 4, columns: 4, mines: 3 });

    render(
      <MinesweeperContext.Provider value={context}>
        <Minesweeper />
      </MinesweeperContext.Provider>,
    );

    act(() => {
      context.reqOpenCell$.next([0, 0]);
    });
    expect(context.state$.value).not.toBe(State.INIT);

    const replayIcon = screen.getByTestId("ReplayIcon");
    fireEvent.click(replayIcon.closest("button")!);

    expect(context.state$.value).toBe(State.INIT);
    expect(screen.getByText("😐")).toBeInTheDocument();
  });
});
