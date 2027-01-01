import "server-only";
import { and, count, desc, eq, gt, ilike, inArray, ne, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { articleAuthors, comments, session, user } from "@/db/schema";
import { STAFF_ROLES } from "@/lib/auth/roles";

export const PEOPLE_FILTERS = {
  "": "Everyone",
  staff: "Staff",
  unconfirmed: "Not confirmed",
  suspended: "Suspended",
} as const;

export type PeopleFilter = keyof typeof PEOPLE_FILTERS;

const CONDITIONS: Record<PeopleFilter, SQL | undefined> = {
  "": undefined,
  staff: inArray(user.role, STAFF_ROLES),
  unconfirmed: eq(user.emailVerified, false),
  suspended: eq(user.banned, true),
};

const PAGE_SIZE = 25;

export async function listPeople({
  search,
  filter,
  page,
}: {
  search: string;
  filter: PeopleFilter;
  page: number;
}) {
  // In a search, % and _ would match anything instead of themselves.
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const where = and(
    CONDITIONS[filter],
    search ? or(ilike(user.name, pattern), ilike(user.email, pattern)) : undefined
  );

  const [people, [{ total }]] = await Promise.all([
    db.query.user.findMany({
      where,
      orderBy: [desc(user.createdAt), desc(user.id)],
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    }),
    db.select({ total: count() }).from(user).where(where),
  ]);
  return { people, total, hasMore: page * PAGE_SIZE < total };
}

export async function getPerson(id: string) {
  const person = await db.query.user.findFirst({ where: eq(user.id, id) });
  if (!person) return null;

  const [[devices], [articles], [approvedComments]] = await Promise.all([
    db
      .select({ total: count() })
      .from(session)
      .where(and(eq(session.userId, id), gt(session.expiresAt, new Date()))),
    db.select({ total: count() }).from(articleAuthors).where(eq(articleAuthors.userId, id)),
    db
      .select({ total: count() })
      .from(comments)
      .where(and(eq(comments.userId, id), ne(comments.status, "spam"))),
  ]);
  return {
    ...person,
    devices: devices.total,
    articles: articles.total,
    comments: approvedComments.total,
  };
}
