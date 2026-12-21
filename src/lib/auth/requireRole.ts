import { getRequestEvent } from "$app/server";
import { Tools } from "$lib/auth/tools";
import { ok, fail, type Result } from "$lib/responses";
import type { Profile } from "$lib/auth/types";

// Server-side authorization for admin remote functions.
//
// The admin layout's redirect is a UX convenience and does NOT protect remote
// functions: SvelteKit dispatches /_app/remote/* before any route load runs, so
// a remote function can be called by anyone who knows its id. Every admin
// remote function must call this.
//
// Roles come from `Tools` in $lib/auth/tools, which is the single source of
// truth for which role can use which tool.
export function requireRole(toolId: string): Result<Profile> {
  const profile = getRequestEvent().locals.profile;
  if (!profile) {
    return fail("Not signed in.");
  }

  const tool = Tools.find((t) => t.id === toolId);
  if (!tool) {
    // Programmer error: a tool id that isn't in the Tools registry.
    return fail(`Unknown tool: ${toolId}`);
  }

  if (!tool.roles.includes(profile.role)) {
    return fail("Not authorized.");
  }

  return ok(profile);
}
