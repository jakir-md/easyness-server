import { z } from "zod";

export const CreateReviewDto = z.object({
  productId: z.string().min(1, "Product ID is required"),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "Review must be at least 5 characters").max(600),
});
