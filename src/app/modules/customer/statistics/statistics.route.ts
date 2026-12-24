import { Router } from "express";
import { auth, verifyAdmin, verifySeller } from "../../../middlewares/auth";
import { StatisticsController } from "./statistics.controller";

const router = Router();

router.get("/customer", auth(), StatisticsController.getCustomerStats);
router.get("/seller", verifySeller, StatisticsController.getSellerStats);
router.get("/admin", verifyAdmin, StatisticsController.getAdminStats);

export const StatisticsRoutes = router;
