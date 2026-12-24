import { z } from "zod";

export const CreateProductDto = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(140),
  categoryId: z.string().min(1, "Category is required"),
  shortDescription: z.string().trim().max(260).optional().nullable(),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  price: z.coerce.number().positive("Price must be greater than 0"),
  compareAtPrice: z.coerce.number().positive().optional().nullable(),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative"),
  sku: z.string().trim().max(60).optional().nullable(),
  images: z
    .array(z.string().trim().url("Each image must be a valid URL"))
    .min(1, "At least one product image is required")
    .max(6),
  featured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const UpdateProductDto = CreateProductDto.partial();
