import { Router } from "express";
import { auth } from "../../../middlewares/auth";
import { ReviewController } from "./review.controller";

const router = Router();

router.get("/product/:productId", ReviewController.getProductReviews);
router.post("/", auth(), ReviewController.createReview);

export const ReviewRoutes = router;
