import { Router } from "express";
import { verifyAdmin } from "../../../middlewares/auth";
import { OrderPaymentController } from "./orderPayment.controller";

const router = Router();

router.post("/ssl/success", OrderPaymentController.handleSslSuccess);
router.post("/ssl/fail", OrderPaymentController.handleSslFail);
router.post("/ssl/cancel", OrderPaymentController.handleSslCancel);
router.post("/ssl/ipn", OrderPaymentController.handleSslIpn);
router.get("/all", verifyAdmin, OrderPaymentController.getAllPayments);

export const OrderPaymentRoutes = router;
