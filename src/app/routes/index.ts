import express from "express";
import { BannerRoutes } from "../modules/authority/banner/banner.routes";
import { CategoryRoutes } from "../modules/authority/category/category.routes";
import { UserManagementRoutes } from "../modules/authority/users/user.route";
import { AddressRoutes } from "../modules/customer/address/address.routes";
import { AuthRoutes } from "../modules/customer/auth/auth.routes";
import { CartRoutes } from "../modules/customer/cart/cart.route";
import { OrderRoutes } from "../modules/customer/order/order.routes";
import { OrderPaymentRoutes } from "../modules/customer/orderPayment/orderPayment.route";
import { ProductRoutes } from "../modules/customer/product/product.routes";
import { ReviewRoutes } from "../modules/customer/review/review.routes";
import { ShopRoutes } from "../modules/customer/shop/shop.routes";
import { StatisticsRoutes } from "../modules/customer/statistics/statistics.route";
import { UploadRoutes } from "../modules/upload/upload.routes";

export const router = express.Router();

const routes = [
  { path: "/auth", route: AuthRoutes },
  { path: "/manage-users", route: UserManagementRoutes },
  { path: "/categories", route: CategoryRoutes },
  { path: "/banners", route: BannerRoutes },
  { path: "/shops", route: ShopRoutes },
  { path: "/products", route: ProductRoutes },
  { path: "/cart", route: CartRoutes },
  { path: "/address", route: AddressRoutes },
  { path: "/order", route: OrderRoutes },
  { path: "/order-payment", route: OrderPaymentRoutes },
  { path: "/reviews", route: ReviewRoutes },
  { path: "/statistics", route: StatisticsRoutes },
  { path: "/uploads", route: UploadRoutes },
];

routes.forEach((route) => router.use(route.path, route.route));