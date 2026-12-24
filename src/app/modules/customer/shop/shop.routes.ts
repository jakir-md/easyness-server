import { Router } from "express";
import { verifySeller } from "../../../middlewares/auth";
import { ShopController } from "./shop.controller";

const router = Router();

router.get("/", ShopController.getAllPublicShops);
router.get("/me/storefront", verifySeller, ShopController.getMyShopStorefront);
router.patch(
  "/me/storefront",
  verifySeller,
  ShopController.updateMyShopStorefront,
);
router.get("/:shopSlug", ShopController.getShopBySlug);

export const ShopRoutes = router;
