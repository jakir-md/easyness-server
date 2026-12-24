import { Request, Response } from "express";
import httpStatus from "http-status";
import { EnvVars } from "../../../../config/env";
import catchAsync from "../../../../shared/catchAsync";
import pick from "../../../../shared/pick";
import sendResponse from "../../../../shared/sendResponse";
import { OrderPaymentService } from "./orderPayment.service";

const handleSslSuccess = catchAsync(async (req: Request, res: Response) => {
  const transactionId =
    (req.body?.tran_id as string) || (req.query?.transactionId as string);
  const valId = (req.body?.val_id as string) || (req.query?.val_id as string);
  const orderId = (req.query?.orderId as string) || (req.body?.value_a as string);

  const verification = await OrderPaymentService.verifyAndMarkOrderPaid(
    transactionId,
    valId,
    req.body,
  );

  if (!verification.verified) {
    return res.redirect(
      `${EnvVars.SSL_ORDER_FAIL_FRONTEND_URL}?transactionId=${encodeURIComponent(transactionId || "")}&orderId=${encodeURIComponent(orderId || "")}&reason=${encodeURIComponent(verification.reason || "Verification failed")}`,
    );
  }

  return res.redirect(
    `${EnvVars.SSL_ORDER_SUCCESS_FRONTEND_URL}?transactionId=${encodeURIComponent(transactionId)}&orderId=${encodeURIComponent(verification.order?.id || orderId || "")}&orderNumber=${encodeURIComponent(verification.order?.orderNumber || "")}`,
  );
});

const handleSslFail = catchAsync(async (req: Request, res: Response) => {
  const transactionId =
    (req.body?.tran_id as string) || (req.query?.transactionId as string);
  const orderId = (req.query?.orderId as string) || (req.body?.value_a as string);

  if (transactionId) {
    await OrderPaymentService.markPaymentFailedOrCancelled(
      transactionId,
      "FAILED",
      req.body,
    );
  }

  return res.redirect(
    `${EnvVars.SSL_ORDER_FAIL_FRONTEND_URL}?transactionId=${encodeURIComponent(transactionId || "")}&orderId=${encodeURIComponent(orderId || "")}`,
  );
});

const handleSslCancel = catchAsync(async (req: Request, res: Response) => {
  const transactionId =
    (req.body?.tran_id as string) || (req.query?.transactionId as string);
  const orderId = (req.query?.orderId as string) || (req.body?.value_a as string);

  if (transactionId) {
    await OrderPaymentService.markPaymentFailedOrCancelled(
      transactionId,
      "CANCELLED",
      req.body,
    );
  }

  return res.redirect(
    `${EnvVars.SSL_ORDER_CANCEL_FRONTEND_URL}?transactionId=${encodeURIComponent(transactionId || "")}&orderId=${encodeURIComponent(orderId || "")}`,
  );
});

const handleSslIpn = catchAsync(async (req: Request, res: Response) => {
  const transactionId = req.body?.tran_id as string;
  const valId = req.body?.val_id as string;
  const status = String(req.body?.status || "").toUpperCase();

  if (transactionId && valId && (status === "VALID" || status === "VALIDATED")) {
    await OrderPaymentService.verifyAndMarkOrderPaid(
      transactionId,
      valId,
      req.body,
    );
  }

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "IPN processed",
    data: null,
  });
});

const getAllPayments = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ["status", "searchTerm"]);
  const paginationOptions = pick(req.query, ["page", "limit"]);
  const result = await OrderPaymentService.getAllPaymentsAdmin(
    filters,
    paginationOptions,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Payments retrieved successfully",
    meta: result.meta,
    data: {
      stats: result.stats,
      payments: result.data,
    },
  });
});

export const OrderPaymentController = {
  handleSslSuccess,
  handleSslFail,
  handleSslCancel,
  handleSslIpn,
  getAllPayments,
};
