/** N'autorise que les pages d'administration, pour éviter une redirection ouverte. */
export function safeNextPath(value: string | null | undefined): string {
  if (!value) {
    return "/admin";
  }

  try {
    const url = new URL(value, "http://biram.local");

    if (url.origin !== "http://biram.local") {
      return "/admin";
    }

    if (url.pathname !== "/admin" && !url.pathname.startsWith("/admin/")) {
      return "/admin";
    }

    return `${url.pathname}${url.search}`;
  } catch {
    return "/admin";
  }
}
