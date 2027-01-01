"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, tags } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { slugify } from "@/lib/slug";
import type { ActionResult } from "@/lib/articles/actions";

const nameSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(80),
  description: z.string().trim().max(300).optional(),
});

// Categories are in the site's menu, so a new one is public at once. A tag only
// shows once an article with it is published, so every writer can add one.

export async function createCategory(input: unknown): Promise<ActionResult> {
  const user = await requireRole(["super_admin"]);
  const parsed = nameSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const [category] = await db
    .insert(categories)
    .values({
      name: parsed.data.name,
      slug: slugify(parsed.data.name, "category"),
      description: parsed.data.description || null,
    })
    .onConflictDoNothing()
    .returning();
  if (!category) return { error: "There is already a category with that name." };

  await logActivity({ action: "category.created", actor: user, target: category });
  revalidatePath("/studio/categories");
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const user = await requireRole(["super_admin"]);
  let category;
  try {
    [category] = await db.delete(categories).where(eq(categories.id, id)).returning();
  } catch {
    return { error: "Move or delete its articles first — a category in use can't be removed." };
  }
  if (category) await logActivity({ action: "category.deleted", actor: user, target: category });
  revalidatePath("/studio/categories");
  return { ok: true };
}

export async function createTag(input: unknown): Promise<ActionResult> {
  const user = await requireRole(STAFF_ROLES);
  const parsed = nameSchema.pick({ name: true }).safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const [tag] = await db
    .insert(tags)
    .values({ name: parsed.data.name, slug: slugify(parsed.data.name, "tag") })
    .onConflictDoNothing()
    .returning();
  if (!tag) return { error: "There is already a tag with that name." };

  await logActivity({ action: "tag.created", actor: user, target: tag });
  revalidatePath("/studio/tags");
  return { ok: true };
}

export async function deleteTag(id: string): Promise<ActionResult> {
  const user = await requireRole(["super_admin"]);
  const [tag] = await db.delete(tags).where(eq(tags.id, id)).returning();
  if (tag) await logActivity({ action: "tag.deleted", actor: user, target: tag });
  revalidatePath("/studio/tags");
  return { ok: true };
}
