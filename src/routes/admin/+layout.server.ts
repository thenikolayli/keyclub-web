import type { LayoutServerLoad } from "./$types";
import { Tools } from "$lib/auth/tools";
import { redirect } from "@sveltejs/kit";

export const load: LayoutServerLoad = async ({ locals, url }) => {
  if (!locals.profile) {
    // error getting profile OR user is not authenticated
    throw redirect(307, "/signin");
  }

  const tool = Tools.find((t) => t.href === url.pathname);
  if (tool && !tool.roles.includes(locals.profile.role)) {
    throw redirect(307, "/admin");
  }
};
