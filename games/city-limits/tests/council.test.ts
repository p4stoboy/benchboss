import { describe, expect, it } from "bun:test";
import { type SeatId, mkSeatId } from "@benchboss/core";
import {
  newSession,
  observe,
  publicFrames,
  sessionLog,
  step,
  verifyPluginReplay,
} from "@benchboss/referee";
import { gameConfig } from "../../tests/config";
import { silence } from "../src/council";
import { required } from "../src/model";
import { plugin } from "../src/plugin";

const sender = mkSeatId(0);
const recipient = mkSeatId(1);
const observer = mkSeatId(2);
const seats = [sender, recipient, observer];
const seed = "sealed";
const letter = { to: recipient, text: "We can lend clinic places." };
const statement = "Have spare doctors, seeking a partner.";
const dispatch = { statement, letters: [letter] };
const diary = "Check the hospital backlog before renewing.";

function session() {
  return newSession({
    game: plugin.makeGame(),
    config: gameConfig(plugin.manifest, "council", seats),
    seed,
    ...plugin,
    defaultAction: plugin.safeDefault,
  });
}
type Session = ReturnType<typeof session>;
function send(s: Session, seat: SeatId, input: unknown) {
  return step(s, { kind: "callTool", tool: "match.council", seat, input });
}
function settleOthers(s: Session) {
  return seats
    .filter((_, index) => s.state.pending[index] === null)
    .reduce((current, seat) => step(current, { kind: "commitDefault", seat }).session, s);
}

describe("mayoral council", () => {
  it("delivers simultaneous statements and private letters only after everyone commits", () => {
    const start = session();
    const sealed = send(start, sender, dispatch).session;
    const silent = send(start, sender, silence()).session;
    expect(sealed.state.phase).toBe("council");
    expect(observe(sealed, recipient)).toEqual(observe(silent, recipient));
    expect(publicFrames(sealed)).toEqual(publicFrames(silent));
    expect(send(sealed, sender, silence()).output.ok).toBeFalse();

    const opened = settleOthers(sealed);
    expect(opened.state.phase).toBe("plan");
    expect(opened.state.world.year).toBe(0);
    for (const seat of seats) {
      const view = observe(opened, seat);
      expect(view).toMatchObject({
        publicState: { council: { year: 1 } },
        privateState: {
          letters: seat === observer ? [] : [{ from: sender, ...letter }],
        },
      });
      expect(JSON.stringify(view)).toContain(statement);
    }
    expect(JSON.stringify(observe(opened, observer))).not.toContain(letter.text);
    expect(JSON.stringify(publicFrames(opened))).toContain(statement);
    expect(JSON.stringify(publicFrames(opened))).not.toContain(letter.text);
    const nextCouncil = settleOthers(opened);
    expect(JSON.stringify(observe(nextCouncil, recipient))).toContain(letter.text);
    const nextPlan = settleOthers(nextCouncil);
    expect(observe(nextPlan, recipient)).toMatchObject({
      publicState: { council: { year: 6 } },
      privateState: { letters: [] },
    });
    expect(JSON.stringify(observe(nextPlan, recipient))).not.toContain(statement);
  });

  it("rejects duplicate, spoofed, self, unknown and oversized letters without delivery", () => {
    const s = session();
    const limit = "𝚊".repeat(320);
    const maximum = {
      statement: limit,
      letters: [
        { ...letter, text: limit },
        { to: observer, text: limit },
      ],
    };
    expect(send(s, sender, maximum).output.ok).toBeTrue();
    for (const input of [
      { ...dispatch, from: observer },
      { ...dispatch, statement: `${limit}a` },
      { ...dispatch, letters: [letter, letter] },
      { ...dispatch, letters: [{ ...letter, from: observer }] },
      { ...dispatch, letters: [{ ...letter, to: sender }] },
      { ...dispatch, letters: [{ ...letter, to: mkSeatId(8) }] },
      { ...dispatch, letters: [{ ...letter, text: "" }] },
      { ...dispatch, letters: [{ ...letter, text: `${limit}a` }] },
    ]) {
      const rejected = send(s, sender, input);
      expect(rejected.output.ok).toBeFalse();
      expect(rejected.session.state.pending[0]).toBeNull();
    }
    const twice = send(
      send(s, sender, { ...dispatch, letters: [letter, letter] }).session,
      sender,
      { ...dispatch, letters: [letter, letter] },
    );
    expect(twice.session.state.pending[0]).toEqual(silence());
    expect(JSON.stringify(settleOthers(twice.session).state.council)).not.toContain(letter.text);
  });

  it("defaults only missing speakers to silence and leaves the full planning clock", () => {
    const initial = step(session(), { kind: "advanceTime", at: 0 }).session;
    const withMessage = send(initial, sender, dispatch).session;
    const at = required(initial.config.timing.decisionLimitMs ?? undefined);
    const ready = step(withMessage, { kind: "advanceTime", at }).session;
    expect(ready.state.phase).toBe("plan");
    expect(ready.state.council?.statements.map(({ text }) => text)).toEqual([statement, "", ""]);
    expect(observe(ready, recipient)).toMatchObject({
      clock: { deadline: 2 * at },
      legalTools: ["match.plan"],
    });
    const later = step(ready, { kind: "advanceTime", at: 2 * at }).session;
    expect(later.state.phase).toBe("council");
    expect(later.state.world.year).toBe(5);
  });

  it("appends only valid diary entries in opening-year order", () => {
    const first = settleOthers(session());
    const submit = (s: Session, note: string) =>
      step(s, {
        kind: "callTool",
        seat: sender,
        tool: "match.plan",
        input: { kind: "plan", orders: [], message: "", budgets: "auto", diary: note },
      });
    const limit = "𝚊".repeat(1000);
    for (const note of ["", `${limit}a`]) {
      const rejected = submit(first, note);
      expect(rejected.output.ok).toBeFalse();
      expect(rejected.session.state.pending[0]).toBeNull();
    }
    const sealed = submit(first, limit);
    expect(sealed.output.ok).toBeTrue();
    expect(JSON.stringify(observe(sealed.session, observer))).not.toContain(limit);
    const next = settleOthers(settleOthers(sealed.session));
    const later = settleOthers(submit(next, diary).session);
    expect(observe(later, sender)).toMatchObject({
      privateState: {
        diary: [
          { year: 1, text: limit },
          { year: 6, text: diary },
        ],
      },
    });
    expect(observe(later, observer)).toMatchObject({ privateState: { diary: [] } });
  });

  it("publishes company terms, seals replies, and replays the century without leaking diaries", () => {
    const start = step(session(), { kind: "advanceTime", at: 0 }).session;
    const game = plugin.makeGame();
    const { offers } = game.observe(start.state, sender).publicState;
    const offer = required(offers.find((o) => o.requires === null));
    for (const seat of seats) {
      const view = game.observe(start.state, seat);
      expect(view.publicState.offers).toEqual(offers);
      expect(view.privateState).not.toHaveProperty("offer");
    }
    const planning = settleOthers(send(start, sender, dispatch).session);
    expect(game.observe(planning.state, recipient).publicState.offers).toEqual(offers);
    const board = JSON.stringify(plugin.publicView(planning.state));
    expect(board).toContain(offer.id);
    expect(board).toContain(offer.terms);
    const input = {
      kind: "plan",
      budgets: "auto",
      message: "",
      orders: [],
      diary,
      acceptOffer: offer.id,
    };
    const submit = (choice: unknown) =>
      step(planning, { kind: "callTool", seat: sender, tool: "match.plan", input: choice });
    const sealed = submit(input);
    const declined = submit({ kind: "caretaker" });
    expect(sealed.output.ok && declined.output.ok).toBeTrue();
    expect(observe(sealed.session, recipient)).toEqual(observe(declined.session, recipient));
    expect(publicFrames(sealed.session)).toEqual(publicFrames(declined.session));
    const settled = settleOthers(sealed.session);
    expect(observe(settled, sender)).toMatchObject({
      privateState: { diary: [{ year: 1, text: diary }] },
    });
    const city = game
      .observe(settled.state, recipient)
      .publicState.cities.find((c) => c.seat === sender);
    expect(city?.contract).toEqual(offer);
    expect(JSON.stringify(plugin.publicView(settled.state))).toContain(offer.name);
    expect(JSON.stringify(observe(settled, recipient))).not.toContain(diary);
    const later = settleOthers(settleOthers(settled));
    expect(observe(later, sender)).toMatchObject({
      privateState: { diary: [{ year: 1, text: diary }], contract: null },
    });
    const end = step(later, {
      kind: "advanceTime",
      at: 40 * required(start.config.timing.decisionLimitMs ?? undefined),
    }).session;
    expect(end.state.phase).toBe("terminal");
    for (const text of [letter.text, diary]) {
      expect(JSON.stringify(publicFrames(end))).not.toContain(text);
      expect(JSON.stringify(sessionLog(end))).toContain(text);
    }
    expect(
      verifyPluginReplay({ plugin, config: end.config, seed, log: sessionLog(end) }).ok,
    ).toBeTrue();
  }, 30000);
});
