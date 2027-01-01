import { z } from "zod";

/** Ids come from the address bar, and Postgres throws on one that isn't a uuid. */
export function isUuid(id: string): boolean {
  return z.uuid().safeParse(id).success;
}
