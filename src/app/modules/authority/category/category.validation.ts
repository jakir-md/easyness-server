import { z } from "zod";

export const CreateCategoryDto = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters").max(60),
  description: z.string().trim().max(300).optional().nullable(),
  imageUrl: z.string().trim().url("Must be a valid URL").optional().nullable().or(z.literal("")),
  isActive: z.boolean().optional().default(true),
});

export const UpdateCategoryDto = CreateCategoryDto.partial();
