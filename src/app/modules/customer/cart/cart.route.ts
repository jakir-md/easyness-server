import { Router } from "express";
import { auth } from "../../../middlewares/auth";
import { CartController } from "./cart.controller";

const router = Router();

router.get("/", auth(), CartController.getCart);
router.post("/", auth(), CartController.addToCart);
router.patch("/:itemId", auth(), CartController.updateCartItem);
router.delete("/clear", auth(), CartController.clearCart);
router.delete("/:itemId", auth(), CartController.removeCartItem);

export const CartRoutes = router;
