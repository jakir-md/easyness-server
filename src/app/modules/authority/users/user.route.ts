import { Router } from "express";
import { verifyAdmin } from "../../../middlewares/auth";
import { UserManagementController } from "./user.controller";

const router = Router();

router.get("/", verifyAdmin, UserManagementController.getAllUsers);
router.patch("/:id/role", verifyAdmin, UserManagementController.updateUserRole);
router.patch(
  "/:id/status",
  verifyAdmin,
  UserManagementController.updateUserStatus,
);

export const UserManagementRoutes = router;
