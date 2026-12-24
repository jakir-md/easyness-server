import { z } from "zod";

export const CheckoutDto = z.object({
  addressId: z.string().optional(),
  paymentMethod: z.enum(["SSLCOMMERZ", "COD"]).optional().default("SSLCOMMERZ"),
  shippingName: z.string().trim().min(2).max(80).optional(),
  shippingPhone: z.string().trim().min(7).max(25).optional(),
  shippingStreet: z.string().trim().min(4).max(200).optional(),
  shippingCity: z.string().trim().min(2).max(80).optional(),
  shippingPostalCode: z.string().trim().min(3).max(20).optional(),
  shippingNote: z.string().trim().max(300).optional().nullable(),
});

export const UpdateOrderStatusDto = z.object({
  status: z.enum(["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]),
  trackingNote: z.string().trim().max(260).optional().nullable(),
});
