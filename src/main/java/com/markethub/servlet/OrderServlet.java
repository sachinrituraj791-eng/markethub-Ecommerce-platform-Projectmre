package com.markethub.servlet;

import com.markethub.dao.NotificationDao;
import com.markethub.dao.OrderDao;
import com.markethub.model.Order;
import com.markethub.service.CsvExportService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class OrderServlet extends JsonServletSupport {
    private final OrderDao orderDao = new OrderDao();
    private final NotificationDao notificationDao = new NotificationDao();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            String pathInfo = req.getPathInfo();
            if ("/export".equalsIgnoreCase(pathInfo)) {
                String sellerId = req.getParameter("sellerId");
                String mode = req.getParameter("mode");
                List<Order> orders = orderDao.findAll(null, sellerId, req.getParameter("status"));
                String csv = "itemized".equalsIgnoreCase(mode)
                        ? CsvExportService.exportItemizedCsv(orders)
                        : CsvExportService.exportSummaryCsv(orders);
                res.setContentType("text/csv; charset=UTF-8");
                res.setHeader("Content-Disposition", "attachment; filename=\"markethub-orders.csv\"");
                res.getWriter().write(csv);
                return;
            }

            String id = extractPathId(req);
            if (id != null) {
                Order order = orderDao.findById(id);
                if (order == null) {
                    sendError(res, HttpServletResponse.SC_NOT_FOUND, "Order not found: " + id);
                    return;
                }
                sendJson(res, order);
                return;
            }

            List<Order> orders = orderDao.findAll(
                    req.getParameter("buyerId"),
                    req.getParameter("sellerId"),
                    req.getParameter("status")
            );
            sendJson(res, orders);
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            Map<String, Object> body = readBody(req, Map.class);
            Order orderReq = GSON.fromJson(GSON.toJson(body), Order.class);
            Map<String, Object> paymentDetails = (Map<String, Object>) body.get("paymentDetails");
            Order created = orderDao.createOrder(orderReq, paymentDetails);

            notificationDao.create(
                    created.getBuyerId(),
                    "Order Confirmed: " + created.getId(),
                    "Your order of ₹" + Math.round(created.getTotal()) + " has been placed successfully.",
                    "order",
                    created.getId()
            );
            sendJson(res, HttpServletResponse.SC_CREATED, created);
        } catch (IllegalArgumentException ex) {
            sendError(res, HttpServletResponse.SC_BAD_REQUEST, ex.getMessage());
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_BAD_REQUEST, ex.getMessage());
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    protected void doPut(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            String id = extractPathId(req);
            if (id == null) {
                sendError(res, HttpServletResponse.SC_BAD_REQUEST, "Order ID is required");
                return;
            }
            Map<String, Object> body = readBody(req, Map.class);
            String status = body.get("status") != null ? String.valueOf(body.get("status")) : null;
            String note = body.get("note") != null ? String.valueOf(body.get("note")) : null;
            if (status == null || status.isBlank()) {
                sendError(res, HttpServletResponse.SC_BAD_REQUEST, "Target order status is required");
                return;
            }

            Order updated = orderDao.updateStatus(id, status, note);
            if (updated == null) {
                sendError(res, HttpServletResponse.SC_NOT_FOUND, "Order not found: " + id);
                return;
            }

            notificationDao.create(
                    updated.getBuyerId(),
                    "Order " + updated.getId() + " is now " + status.toUpperCase(),
                    note != null ? note : "Shipment status updated to " + status,
                    "order",
                    updated.getId()
            );
            sendJson(res, updated);
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }
}
