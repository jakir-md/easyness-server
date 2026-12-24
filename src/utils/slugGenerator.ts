import crypto from "crypto";

export const generateSlug = (text: string, withSuffix = false): string => {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!withSuffix) return base || "item";

  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "item"}-${suffix}`;
};
