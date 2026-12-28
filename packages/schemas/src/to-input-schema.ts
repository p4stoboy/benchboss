import { z } from "zod";

// These game inputs have no schema ceiling. Zod 4's int() adds a safe-integer
// bound, which would change whether out-of-board coordinates consume a retry.
export const nonNegativeIntegerInput = z
  .number()
  .min(0)
  .refine(Number.isInteger)
  .meta({ type: "integer" });

function isClosed(schema: unknown): boolean {
  return schema instanceof z.ZodObject && schema.def.catchall instanceof z.ZodNever;
}

export function toInputSchema(schema: z.ZodType): Record<string, unknown> {
  if (
    !isClosed(schema) &&
    !(schema instanceof z.ZodDiscriminatedUnion && schema.options.every(isClosed))
  ) {
    throw Error("toInputSchema requires closed object inputs; schema is not strict");
  }
  const json = z.toJSONSchema(schema, {
    target: "draft-07",
    io: "input",
    override({ zodSchema, jsonSchema }) {
      // A discriminator makes the branches disjoint. Retain the protocol's
      // anyOf representation, including nested actions and recorded offers.
      if (zodSchema instanceof z.ZodDiscriminatedUnion && jsonSchema.oneOf) {
        jsonSchema.anyOf = jsonSchema.oneOf;
        delete jsonSchema.oneOf;
      }
    },
  });
  // Zod attaches a non-enumerable Standard Schema adapter. Only plain
  // enumerable JSON may cross the referee's observation boundary.
  return { ...json };
}
