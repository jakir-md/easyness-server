import { Router } from "express";
import { verifyAdmin, verifySeller } from "../../../middlewares/auth";
import { ProductController } from "./product.controller";

const router = Router();

router.get("/", ProductController.getAllProducts);
router.get("/seller", verifySeller, ProductController.getSellerProducts);
router.get("/admin/all", verifyAdmin, ProductController.getAdminProducts);
router.get("/:slugOrId", ProductController.getProductBySlugOrId);
router.post("/", verifySeller, ProductController.createProduct);
router.patch("/:id", verifySeller, ProductController.updateProduct);
router.delete("/:id", verifySeller, ProductController.deleteProduct);

export const ProductRoutes = router;
