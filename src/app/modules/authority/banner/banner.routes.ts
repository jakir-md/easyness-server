import { Router } from "express";
import { verifyAdmin } from "../../../middlewares/auth";
import { BannerController } from "./banner.controller";

const router = Router();

router.get("/", BannerController.getBanners);
router.post("/", verifyAdmin, BannerController.createBanner);
router.patch("/:id", verifyAdmin, BannerController.updateBanner);
router.delete("/:id", verifyAdmin, BannerController.deleteBanner);

export const BannerRoutes = router;
