import { describe, expect, it } from "vitest";
import { msToString } from "@/util/time";

describe("msToString", () => {
  it("formats zero milliseconds as 00:00:00", () => {
    expect(msToString(0)).toEqual({ hour: "00", min: "00", sec: "00" });
  });

  it("formats seconds, minutes, and hours with zero padding", () => {
    expect(msToString(5_000)).toEqual({ hour: "00", min: "00", sec: "05" });
    expect(msToString(65_000)).toEqual({ hour: "00", min: "01", sec: "05" });
    expect(msToString(3_661_000)).toEqual({ hour: "01", min: "01", sec: "01" });
  });
});
