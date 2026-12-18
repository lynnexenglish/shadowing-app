// Extra websites, such as the staging site, that may call the API and read
// files from Azure storage. They are added to the built-in list.
// Set CORS_EXTRA_ORIGINS to a comma-separated list, for example:
// CORS_EXTRA_ORIGINS=https://staging.example.com,https://other.example.com

export interface ParsedOrigins {
  origins: string[];
  invalid: string[];
}

export function parseExtraOrigins(value: string | undefined): ParsedOrigins {
  const origins: string[] = [];
  const invalid: string[] = [];

  for (const raw of (value ?? "").split(",")) {
    const entry = raw.trim();
    if (!entry) continue;

    let url: URL;
    try {
      url = new URL(entry);
    } catch {
      invalid.push(entry);
      continue;
    }

    // A browser sends only the origin (no path or trailing slash), so
    // "https://site.com/" must become "https://site.com" to match.
    const isWebsite = url.protocol === "https:" || url.protocol === "http:";
    const hasOnlyOrigin =
      url.pathname === "/" && !url.search && !url.hash && !url.username;
    if (!isWebsite || !hasOnlyOrigin) {
      invalid.push(entry);
      continue;
    }

    if (!origins.includes(url.origin)) origins.push(url.origin);
  }

  return { origins, invalid };
}

export function getExtraCorsOrigins(): ParsedOrigins {
  return parseExtraOrigins(process.env.CORS_EXTRA_ORIGINS);
}
