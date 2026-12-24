import { z } from "zod";

export const UpdateShopStorefrontDto = z.object({
  shopName: z.string().trim().min(2, "Shop name must be at least 2 characters").max(100),
  shopSlug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Shop URL slug may only contain lowercase letters, numbers, and hyphens")
    .optional(),
  shopBio: z.string().trim().max(400).optional().nullable(),
  shopLogoUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
  shopBannerUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
  shopBannerTitle: z.string().trim().max(120).optional().nullable(),
  shopBannerSubtitle: z.string().trim().max(260).optional().nullable(),
});
