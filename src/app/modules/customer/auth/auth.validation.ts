import { z } from "zod";

export const RegisterDto = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100),
  phone: z.string().trim().optional(),
  role: z.enum(["CUSTOMER", "SELLER"]).default("CUSTOMER"),
  shopName: z.string().trim().max(100).optional(),
  shopBio: z.string().trim().max(400).optional(),
});

export const LoginDto = z
  .object({
    step: z
      .enum(["IDENTIFIER", "PASSWORD", "OTP", "REQUEST_OTP"])
      .optional(),
    identifier: z.string().trim().email("Please enter a valid email address").optional(),
    email: z.string().trim().email("Please enter a valid email address").optional(),
    password: z.string().optional(),
    otp: z.string().trim().optional(),
  })
  .refine((data) => Boolean(data.identifier || data.email), {
    message: "Please enter a valid email address",
    path: ["identifier"],
  });

export const GoogleLoginDto = z.object({
  idToken: z.string().min(10, "Google ID token is required"),
});

export const UpdateProfileDto = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  avatarUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
  shopName: z.string().trim().max(100).optional().nullable(),
  shopBio: z.string().trim().max(500).optional().nullable(),
});

export const ChangePasswordDto = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(6, "New password must be at least 6 characters")
    .max(100),
});

export const BecomeSellerDto = z.object({
  shopName: z
    .string()
    .trim()
    .min(2, "Shop name must be at least 2 characters")
    .max(100),
  phone: z.string().trim().min(7, "Please enter a valid business phone").max(30).optional().or(z.literal("")),
  shopBio: z.string().trim().max(400).optional().nullable(),
  shopBannerUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
  shopLogoUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
});
