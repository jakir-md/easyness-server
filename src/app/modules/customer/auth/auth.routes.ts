import express from "express";
import { auth } from "../../../middlewares/auth";
import { AuthController } from "./auth.controller";

const router = express.Router();

router.post("/register", AuthController.register);
router.post("/login", AuthController.login);
router.post("/google-login", AuthController.googleLogin);
router.post("/refresh-token", AuthController.refreshToken);
router.post("/logout", AuthController.logout);
router.get("/me", auth(), AuthController.getMe);
router.patch("/profile", auth(), AuthController.updateProfile);
router.patch("/change-password", auth(), AuthController.changePassword);
router.post("/become-seller", auth("CUSTOMER"), AuthController.becomeSeller);

export const AuthRoutes = router;
