import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Minesweeper } from "@/component/Minesweeper";
import { SettingDialog } from "@/component/dialog/SettingDialog";
import { MinesweeperContext, MinesweeperContextProps } from "@/context/MinesweeperContext";
import { ThemeProvider } from "@/theme/ThemeProvider";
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

  it("renders SettingDialog inside ThemeProvider without console errors", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const context = createTestContext({ rows: 9, columns: 9, mines: 10 });
    context.reqOpenSettingDialog$.next(true);

    try {
      render(
        <ThemeProvider>
          <MinesweeperContext.Provider value={context}>
            <SettingDialog />
          </MinesweeperContext.Provider>
        </ThemeProvider>,
      );

      expect(screen.getByText("Settings")).toBeInTheDocument();
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });
});
