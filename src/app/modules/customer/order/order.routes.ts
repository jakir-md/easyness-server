import { Router } from "express";
import { auth, verifyAdmin, verifySeller } from "../../../middlewares/auth";
import { OrderController } from "./order.controller";

const router = Router();

router.post("/checkout", auth(), OrderController.checkout);
router.post("/:id/retry-payment", auth(), OrderController.retryPayment);
router.get("/my-orders", auth(), OrderController.getMyOrders);
router.get("/seller-orders", verifySeller, OrderController.getSellerOrders);
router.get("/all", verifyAdmin, OrderController.getAllOrders);
router.get("/:id", auth(), OrderController.getOrderById);
router.patch("/:id/status", auth(), OrderController.updateOrderStatus);

export const OrderRoutes = router;
