import { Router } from "express";
import { verifySeller } from "../../../middlewares/auth";
import { CategoryController } from "./category.controller";

const router = Router();

router.get("/", CategoryController.getAllCategories);
router.get("/seller", verifySeller, CategoryController.getSellerCategories);
router.post("/", verifySeller, CategoryController.createCategory);
router.patch("/:id", verifySeller, CategoryController.updateCategory);
router.delete("/:id", verifySeller, CategoryController.deleteCategory);

export const CategoryRoutes = router;
