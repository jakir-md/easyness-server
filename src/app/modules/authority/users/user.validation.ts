import { z } from "zod";

export const UpdateUserRoleDto = z.object({
  role: z.enum(["CUSTOMER", "SELLER", "ADMIN"]),
});

export const UpdateUserStatusDto = z.object({
  status: z.enum(["ACTIVE", "BLOCKED"]),
});
