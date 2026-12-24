import { Router } from "express";
import { auth } from "../../../middlewares/auth";
import { AddressController } from "./address.controller";

const router = Router();

router.get("/", auth(), AddressController.getMyAddresses);
router.post("/", auth(), AddressController.createAddress);
router.patch("/:id", auth(), AddressController.updateAddress);
router.delete("/:id", auth(), AddressController.deleteAddress);

export const AddressRoutes = router;
