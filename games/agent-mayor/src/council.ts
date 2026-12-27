import type { SeatId } from "@benchboss/core";
import { isPlainDataRecord, validateSchema } from "@benchboss/protocol";
import { REGION_SIZE, SITE_CODES } from "./geometry";
import { type World, required } from "./model";
import { type SiteChoice, siteFor } from "./region";

export interface Council {
  site?: SiteChoice;
  statement: string;
  letters: { to: string; text: string }[];
}

export interface CouncilRecord {
  year: number;
  statements: { from: SeatId; text: string }[];
  letters: { from: SeatId; to: string; text: string }[];
}

export const silence = (): Council => ({ statement: "", letters: [] });
export const COUNCIL_SCHEMA = {
  type: "object",
  properties: {
    statement: { type: "string", maxLength: 320 },
    letters: {
      type: "array",
      maxItems: 7,
      items: {
        type: "object",
        properties: {
          to: { type: "string", minLength: 1 },
          text: { type: "string", minLength: 1, maxLength: 320 },
        },
        required: ["to", "text"],
        additionalProperties: false,
      },
    },
  },
  required: ["statement", "letters"],
  additionalProperties: false,
};

const axis = { type: "integer", minimum: 0, maximum: REGION_SIZE - 1 };
export const FOUNDING_SCHEMA = {
  ...COUNCIL_SCHEMA,
  properties: {
    ...COUNCIL_SCHEMA.properties,
    site: {
      anyOf: [
        { enum: SITE_CODES },
        {
          type: "object",
          properties: { x: axis, y: axis },
          required: ["x", "y"],
          additionalProperties: false,
        },
      ],
    },
  },
};
export function validCouncil(world: World, seat: SeatId, input: unknown): input is Council {
  if (
    !isPlainDataRecord(input) ||
    !Array.isArray(input.letters) ||
    !input.letters.every(isPlainDataRecord) ||
    !validateSchema(world.year === 0 ? FOUNDING_SCHEMA : COUNCIL_SCHEMA, input).ok
  )
    return false;
  if (
    input.site !== undefined &&
    !siteFor(
      world.region,
      world.cities.findIndex((c) => c.seat === seat),
      input.site as SiteChoice,
    )
  )
    return false;
  const recipients = input.letters.map((l) => l.to);
  return recipients.every(
    (to, index) =>
      to !== seat && world.cities.some((c) => c.seat === to) && recipients.indexOf(to) === index,
  );
}

// Authenticate senders from seat order, never from player-supplied text or arrival order.
export function deliverCouncil(world: World, submissions: Council[]): CouncilRecord {
  if (submissions.length !== world.cities.length || world.year >= 100)
    throw Error("incomplete or terminal council");
  const result: CouncilRecord = { year: world.year + 1, statements: [], letters: [] };
  for (const { seat: from, id } of world.cities) {
    const input = required(submissions[id]);
    if (!validCouncil(world, from, input)) throw Error("invalid council submission");
    result.statements.push({ from, text: input.statement });
    for (const { to, text } of input.letters) result.letters.push({ from, to, text });
  }
  return result;
}

export function mailFor(council: CouncilRecord, seat: SeatId) {
  return council.letters.filter((letter) => letter.to === seat || letter.from === seat);
}
