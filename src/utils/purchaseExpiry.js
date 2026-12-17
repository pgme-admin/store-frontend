// The purchases list keeps a package marked active after its end date (the row
// is only switched off when it is replaced or revoked), so the website decides
// here whether the access is still running.
export function withExpiredPackagesInactive(purchases, now = Date.now()) {
  if (!purchases?.packages) return purchases;
  return {
    ...purchases,
    packages: purchases.packages.map((p) =>
      p.expires_at && new Date(p.expires_at).getTime() <= now ? { ...p, is_active: false } : p
    ),
  };
}
