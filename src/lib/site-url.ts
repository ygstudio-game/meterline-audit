export function getSiteUrl(reqHeaders?: Headers): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    return `https://${vercelPreview.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  if (reqHeaders) {
    const host =
      reqHeaders.get("x-forwarded-host") ?? reqHeaders.get("host");
    if (host) {
      const proto = reqHeaders.get("x-forwarded-proto") ?? "https";
      return `${proto}://${host}`.replace(/\/+$/, "");
    }
  }

  return "http://localhost:3000";
}

