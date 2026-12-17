import { describe, expect, it } from "vitest";
import { J_MAX, MILESTONES as M } from "@/config/journey";
import { friendOnlineAt, leaveAt, routeAt, snapshot, stateAt, ticksAt, whoAt, type MessageState } from "@/lib/state/machine";

const ORDER: MessageState[] = ["draft", "sealed", "inTransit", "onServer", "queued", "delivered", "decrypted", "read"];
const rank = (s: MessageState, secondLeg: boolean) => (s === "inTransit" && secondLeg ? 4.5 : ORDER.indexOf(s));

describe("state machine", () => {
  it("walks the states in order for both online settings", () => {
    for (const override of [null, true, false] as const) {
      let prev = -1;
      for (let j = 0; j <= J_MAX; j += 0.001) {
        const s = stateAt(j, override);
        const r = rank(s, j >= M.serverReceived);
        expect(r).toBeGreaterThanOrEqual(prev);
        prev = r;
      }
    }
  });

  it("changes state exactly at the milestones", () => {
    expect(stateAt(M.seal - 1e-6, null)).toBe("draft");
    expect(stateAt(M.seal, null)).toBe("sealed");
    expect(stateAt(M.depart, null)).toBe("inTransit");
    expect(stateAt(M.serverReceived, null)).toBe("onServer");
    expect(stateAt(M.queued, null)).toBe("queued");
    expect(stateAt(M.leaveShelf, null)).toBe("inTransit");
    expect(stateAt(M.delivered, null)).toBe("delivered");
    expect(stateAt(M.decrypted, null)).toBe("decrypted");
    expect(stateAt(M.read, null)).toBe("read");
  });

  it("never queues when your friend is online", () => {
    for (let j = 0; j <= J_MAX; j += 0.005) expect(stateAt(j, true)).not.toBe("queued");
    expect(stateAt(M.leaveOnline, true)).toBe("inTransit");
  });

  it("derives ticks and who from the same milestones as the state", () => {
    expect(ticksAt(0)).toBe("none");
    expect(ticksAt(M.send)).toBe("clock");
    expect(ticksAt(M.serverReceived)).toBe("sent");
    expect(ticksAt(M.delivered)).toBe("delivered");
    expect(ticksAt(M.read)).toBe("read");
    expect(whoAt(M.seal - 0.01)).toBe("you");
    expect(whoAt(M.seal)).toBe("nobody");
    expect(whoAt(M.decrypted)).toBe("both");
  });

  it("keeps ticks, who and state consistent everywhere", () => {
    for (const override of [null, true, false] as const) {
      for (let j = 0; j <= J_MAX; j += 0.002) {
        const s = snapshot(j, override);
        if (s.state === "draft") expect(s.who).toBe("you");
        if (["sealed", "inTransit", "onServer", "queued", "delivered"].includes(s.state)) expect(s.who).toBe("nobody");
        if (s.state === "decrypted" || s.state === "read") expect(s.who).toBe("both");
        if (s.state === "onServer" || s.state === "queued") expect(s.ticks).toBe("sent");
        if (s.state === "delivered" || s.state === "decrypted") expect(s.ticks).toBe("delivered");
        if (s.state === "read") expect(s.ticks).toBe("read");
        expect(s.carrier).toBe(s.who === "nobody" ? "capsule" : "slip");
      }
    }
  });

  it("moves along the route monotonically and lands at the right stops", () => {
    for (const override of [null, true, false] as const) {
      let prev = 0;
      for (let j = 0; j <= J_MAX; j += 0.002) {
        const r = routeAt(j, override);
        expect(r).toBeGreaterThanOrEqual(prev - 1e-9);
        prev = r;
      }
      expect(routeAt(M.serverReceived, override)).toBe(0.5);
      expect(routeAt(M.delivered, override)).toBe(1);
    }
  });

  it("switched off, keeps your friend offline until late in scene 6, then still delivers", () => {
    expect(friendOnlineAt(M.friendOnline + 0.01, false)).toBe(false);
    expect(stateAt(M.leaveShelf + 0.01, false)).toBe("queued");
    expect(friendOnlineAt(M.friendOnlineLate, false)).toBe(true);
    expect(stateAt(M.leaveLate, false)).toBe("inTransit");
    expect(leaveAt(false)).toBeLessThan(M.arriveFriend);
    expect(stateAt(M.delivered, false)).toBe("delivered");
  });

  it("the friend comes online before the capsule leaves, in every case", () => {
    for (const override of [null, true, false] as const) {
      expect(friendOnlineAt(leaveAt(override), override)).toBe(true);
      const s = snapshot(leaveAt(override) - 0.001, override);
      expect(s.onShelf).toBe(override !== true);
    }
  });

  it("clamps out-of-range progress", () => {
    expect(snapshot(-3, null).sceneIndex).toBe(0);
    expect(snapshot(99, null).sceneIndex).toBe(J_MAX - 1);
    expect(snapshot(99, null).state).toBe("read");
  });
});
