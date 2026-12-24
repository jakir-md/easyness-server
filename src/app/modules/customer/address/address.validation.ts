import { z } from "zod";

export const CreateAddressDto = z.object({
  label: z.string().trim().min(1).max(40).default("Home"),
  recipientName: z.string().trim().min(2, "Recipient name is required").max(80),
  phone: z.string().trim().min(7, "Phone number is required").max(25),
  street: z.string().trim().min(4, "Street address is required").max(200),
  city: z.string().trim().min(2, "City is required").max(80),
  postalCode: z.string().trim().min(3, "Postal code is required").max(20),
  country: z.string().trim().min(2).max(60).default("Bangladesh"),
  isDefault: z.boolean().optional().default(false),
});

export const UpdateAddressDto = CreateAddressDto.partial();
