import axios from "axios";
import httpStatus from "http-status";
import { EnvVars } from "../../../config/env";
import ApiError from "../../errors/ApiError";
import { ISSLCommerzOrder } from "./sslCommerz.interface";

const sslPaymentInitOrder = async (payload: ISSLCommerzOrder) => {
  if (!EnvVars.SSL_STORE_ID || !EnvVars.SSL_STORE_PASS) {
    throw new ApiError(
      httpStatus.SERVICE_UNAVAILABLE,
      "SSLCommerz Sandbox credentials (SSL_STORE_ID / SSL_STORE_PASS) are not configured on the server",
    );
  }

  try {
    const query = `transactionId=${encodeURIComponent(payload.transactionId)}&orderId=${encodeURIComponent(payload.orderId)}&amount=${encodeURIComponent(payload.amount)}`;

    const data = {
      store_id: EnvVars.SSL_STORE_ID,
      store_passwd: EnvVars.SSL_STORE_PASS,
      total_amount: payload.amount,
      currency: "BDT",
      tran_id: payload.transactionId,
      success_url: `${EnvVars.SSL_ORDER_SUCCESS_BACKEND_URL}?${query}&status=success`,
      fail_url: `${EnvVars.SSL_ORDER_FAIL_BACKEND_URL}?${query}&status=fail`,
      cancel_url: `${EnvVars.SSL_ORDER_CANCEL_BACKEND_URL}?${query}&status=cancel`,
      ipn_url: EnvVars.SSL_IPN_URL,
      shipping_method: "Courier",
      product_name: `Easyness Order ${payload.orderNumber}`,
      product_category: "Boutique Goods",
      product_profile: "general",
      cus_name: payload.name,
      cus_email: payload.email,
      cus_add1: payload.street,
      cus_add2: payload.city,
      cus_city: payload.city,
      cus_state: payload.city,
      cus_postcode: payload.postalCode || "1200",
      cus_country: "Bangladesh",
      cus_phone: payload.phoneNumber,
      ship_name: payload.name,
      ship_add1: payload.street,
      ship_city: payload.city,
      ship_state: payload.city,
      ship_postcode: payload.postalCode || "1200",
      ship_country: "Bangladesh",
      value_a: payload.orderId,
      value_b: payload.userId,
      value_c: payload.orderNumber,
    };

    const response = await axios({
      method: "POST",
      url: EnvVars.SSL_PAYMENT_API,
      data,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    if (response.data?.status !== "SUCCESS" || !response.data?.GatewayPageURL) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        response.data?.failedreason || "Failed to initiate SSLCommerz session",
      );
    }

    return response.data;
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      err?.message || "Payment gateway initialization error",
    );
  }
};

/**
 * Server-side SSLCommerz validation API check.
 * Must pass before marking an order as PAID.
 */
const validateSslPayment = async (valId: string) => {
  const url = `${EnvVars.SSL_VALIDATION_API}?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(EnvVars.SSL_STORE_ID)}&store_passwd=${encodeURIComponent(EnvVars.SSL_STORE_PASS)}&format=json`;
  const response = await axios.get(url);
  return response.data;
};

export const sslService = {
  sslPaymentInitOrder,
  validateSslPayment,
};
