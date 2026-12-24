import { z } from "zod";

const linkUrlSchema = z
  .string()
  .trim()
  .min(1, "Link URL is required")
  .refine(
    (val) =>
      val.startsWith("/") ||
      val.startsWith("http://") ||
      val.startsWith("https://"),
    "Link must start with '/', 'http://', or 'https://'",
  );

export const CreateBannerDto = z.object({
  title: z.string().trim().min(2, "Banner title is required").max(140),
  subtitle: z.string().trim().max(280).optional().nullable(),
  imageUrl: z.string().trim().url("A valid banner image URL is required"),
  linkUrl: linkUrlSchema.default("/products"),
  ctaLabel: z.string().trim().min(1).max(40).default("Shop Now"),
  position: z.enum(["HERO", "PROMO_BOTTOM"]).default("HERO"),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().optional().default(true),
});

export const UpdateBannerDto = CreateBannerDto.partial();
