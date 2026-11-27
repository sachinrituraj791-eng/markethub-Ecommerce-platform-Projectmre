package com.markethub.dao;

import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;
import com.markethub.jdbc.DatabaseManager;
import com.markethub.jdbc.SqlAuditLog;
import com.markethub.model.Order;
import com.markethub.model.OrderItem;
import com.markethub.payment.PaymentGatewayProcessor;

import java.lang.reflect.Type;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public class OrderDao {
    private static final Gson GSON = new Gson();
    private static final Type MAP_TYPE = new TypeToken<Map<String, Object>>() {}.getType();
    private static final Type HISTORY_TYPE = new TypeToken<List<Map<String, String>>>() {}.getType();

    public Order findById(String orderId) throws SQLException {
        try (Connection conn = DatabaseManager.getInstance().getConnection()) {
            return fetchCompleteOrder(conn, orderId);
        }
    }

    public List<Order> findAll(String buyerId, String sellerId, String status) throws SQLException {
        StringBuilder sql = new StringBuilder("SELECT * FROM orders WHERE 1=1");
        List<String> params = new ArrayList<>();
        if (buyerId != null && !buyerId.isBlank()) {
            sql.append(" AND buyer_id = ?");
            params.add(buyerId);
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND status = ?");
            params.add(status);
        }
        sql.append(" ORDER BY created_at DESC");

        List<Order> orders = new ArrayList<>();
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setString(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Order order = mapOrderRow(conn, rs);
                    if (sellerId == null || sellerId.isBlank() || order.getSellerIds().contains(sellerId)) {
                        orders.add(order);
                    }
                }
            }
        }
        return orders;
    }

    /**
     * Places an order inside a strict ACID JDBC transaction:
     * validates stock, atomically decrements product stock, authorizes payment,
     * inserts orders + order_items + notifications.
     */
    public Order createOrder(Order requestOrder, Map<String, Object> paymentPayload) throws SQLException {
        if (requestOrder.getItems() == null || requestOrder.getItems().isEmpty()) {
            throw new IllegalArgumentException("Order must contain at least one item");
        }

        return DatabaseManager.getInstance().executeInTransaction((conn, txId) -> {
            String orderId = (requestOrder.getId() != null && !requestOrder.getId().isBlank())
                    ? requestOrder.getId()
                    : "ORD-" + (10000 + Math.abs(UUID.randomUUID().hashCode() % 90000));

            String checkSql = "SELECT id, name, stock, price, original_price, seller_id, seller_name, images FROM products WHERE id = ?";
            String updateStockSql = "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?";

            double subtotal = 0.0;
            Set<String> sellerIds = new LinkedHashSet<>();
            List<OrderItem> validatedItems = new ArrayList<>();

            try (PreparedStatement checkPs = conn.prepareStatement(checkSql);
                 PreparedStatement stockPs = conn.prepareStatement(updateStockSql)) {
                for (OrderItem reqItem : requestOrder.getItems()) {
                    checkPs.setString(1, reqItem.getProductId());
                    try (ResultSet rs = checkPs.executeQuery()) {
                        if (!rs.next()) {
                            throw new SQLException("Product not found: " + reqItem.getProductId());
                        }
                        int availableStock = rs.getInt("stock");
                        int requestedQty = Math.max(1, reqItem.getQuantity());
                        String prodName = rs.getString("name");

                        if (availableStock < requestedQty) {
                            throw new SQLException("Insufficient stock for \"" + prodName + "\". Available: " + availableStock + ", Requested: " + requestedQty);
                        }

                        stockPs.setInt(1, requestedQty);
                        stockPs.setString(2, reqItem.getProductId());
                        stockPs.setInt(3, requestedQty);
                        int updated = stockPs.executeUpdate();
                        if (updated == 0) {
                            throw new SQLException("Concurrent stock update conflict for " + prodName);
                        }
                        SqlAuditLog.recordQuery(updateStockSql, List.of(requestedQty, reqItem.getProductId(), requestedQty), 1, txId);

                        double unitPrice = rs.getDouble("price");
                        subtotal += unitPrice * requestedQty;
                        String sellerId = rs.getString("seller_id");
                        sellerIds.add(sellerId);

                        OrderItem item = new OrderItem();
                        item.setId("oi_" + UUID.randomUUID().toString().substring(0, 8));
                        item.setOrderId(orderId);
                        item.setProductId(reqItem.getProductId());
                        item.setSellerId(sellerId);
                        item.setSellerName(rs.getString("seller_name"));
                        item.setName(prodName);
                        item.setPrice(unitPrice);
                        item.setOriginalPrice(rs.getDouble("original_price"));
                        item.setQuantity(requestedQty);
                        item.setImage(reqItem.getImage());
                        validatedItems.add(item);
                    }
                }
            }

            double discount = Math.max(0.0, requestOrder.getDiscount());
            double shipping = subtotal > 1500.0 ? 0.0 : 99.0;
            double tax = Math.round(subtotal * 0.05);
            double total = Math.max(0.0, subtotal + shipping + tax - discount);

            PaymentGatewayProcessor.PaymentReceipt receipt = PaymentGatewayProcessor.process(
                    requestOrder.getPaymentMethod(), total, paymentPayload
            );
            if (!receipt.success()) {
                throw new SQLException("Payment authorization failed: " + receipt.message());
            }

            String now = Instant.now().toString();
            String estDelivery = LocalDate.now().plusDays(4).toString();
            List<Map<String, String>> history = List.of(
                    Map.of("status", "placed", "timestamp", now,
                           "note", "Order placed via " + receipt.method().toUpperCase() + " (" + receipt.transactionRef() + ")")
            );

            String insertOrderSql = """
                    INSERT INTO orders
                    (id, buyer_id, buyer_name, buyer_email, subtotal, shipping, tax, discount, total,
                     status, payment_method, payment_status, transaction_ref, address_json, status_history_json, estimated_delivery, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """;
            try (PreparedStatement orderPs = conn.prepareStatement(insertOrderSql)) {
                orderPs.setString(1, orderId);
                orderPs.setString(2, requestOrder.getBuyerId());
                orderPs.setString(3, requestOrder.getBuyerName());
                orderPs.setString(4, requestOrder.getBuyerEmail());
                orderPs.setDouble(5, subtotal);
                orderPs.setDouble(6, shipping);
                orderPs.setDouble(7, tax);
                orderPs.setDouble(8, discount);
                orderPs.setDouble(9, total);
                orderPs.setString(10, "placed");
                orderPs.setString(11, receipt.method());
                orderPs.setString(12, receipt.paymentStatus());
                orderPs.setString(13, receipt.transactionRef());
                orderPs.setString(14, GSON.toJson(requestOrder.getShippingAddress()));
                orderPs.setString(15, GSON.toJson(history));
                orderPs.setString(16, estDelivery);
                orderPs.setString(17, now);
                orderPs.executeUpdate();
                SqlAuditLog.recordQuery(insertOrderSql, List.of(orderId, requestOrder.getBuyerId(), total), 1, txId);
            }

            String insertItemSql = """
                    INSERT INTO order_items (id, order_id, product_id, seller_id, seller_name, name, price, original_price, quantity, image)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """;
            try (PreparedStatement itemPs = conn.prepareStatement(insertItemSql)) {
                for (OrderItem item : validatedItems) {
                    itemPs.setString(1, item.getId());
                    itemPs.setString(2, orderId);
                    itemPs.setString(3, item.getProductId());
                    itemPs.setString(4, item.getSellerId());
                    itemPs.setString(5, item.getSellerName());
                    itemPs.setString(6, item.getName());
                    itemPs.setDouble(7, item.getPrice());
                    itemPs.setDouble(8, item.getOriginalPrice());
                    itemPs.setInt(9, item.getQuantity());
                    itemPs.setString(10, item.getImage());
                    itemPs.addBatch();
                }
                itemPs.executeBatch();
            }

            return fetchCompleteOrder(conn, orderId);
        });
    }

    public Order updateStatus(String orderId, String newStatus, String note) throws SQLException {
        return DatabaseManager.getInstance().executeInTransaction((conn, txId) -> {
            Order existing = fetchCompleteOrder(conn, orderId);
            if (existing == null) return null;

            List<Map<String, String>> history = new ArrayList<>(existing.getStatusHistory());
            String now = Instant.now().toString();
            history.add(Map.of(
                    "status", newStatus,
                    "timestamp", now,
                    "note", note != null && !note.isBlank() ? note : "Status updated to " + newStatus.toUpperCase()
            ));

            if ("cancelled".equalsIgnoreCase(newStatus) && !"cancelled".equalsIgnoreCase(existing.getStatus())) {
                String restockSql = "UPDATE products SET stock = stock + ? WHERE id = ?";
                try (PreparedStatement restockPs = conn.prepareStatement(restockSql)) {
                    for (OrderItem item : existing.getItems()) {
                        restockPs.setInt(1, item.getQuantity());
                        restockPs.setString(2, item.getProductId());
                        restockPs.addBatch();
                    }
                    restockPs.executeBatch();
                }
                String cancelSql = "UPDATE orders SET status = ?, status_history_json = ?, cancellation_reason = ?, cancelled_at = ?, refund_status = 'processed' WHERE id = ?";
                try (PreparedStatement ps = conn.prepareStatement(cancelSql)) {
                    ps.setString(1, newStatus);
                    ps.setString(2, GSON.toJson(history));
                    ps.setString(3, note != null ? note : "Cancelled by user");
                    ps.setString(4, now);
                    ps.setString(5, orderId);
                    ps.executeUpdate();
                }
            } else {
                String updateSql = "UPDATE orders SET status = ?, status_history_json = ? WHERE id = ?";
                try (PreparedStatement ps = conn.prepareStatement(updateSql)) {
                    ps.setString(1, newStatus);
                    ps.setString(2, GSON.toJson(history));
                    ps.setString(3, orderId);
                    ps.executeUpdate();
                }
            }

            return fetchCompleteOrder(conn, orderId);
        });
    }

    private Order fetchCompleteOrder(Connection conn, String orderId) throws SQLException {
        String sql = "SELECT * FROM orders WHERE id = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, orderId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapOrderRow(conn, rs);
                }
            }
        }
        return null;
    }

    private Order mapOrderRow(Connection conn, ResultSet rs) throws SQLException {
        Order order = new Order();
        String orderId = rs.getString("id");
        order.setId(orderId);
        order.setBuyerId(rs.getString("buyer_id"));
        order.setBuyerName(rs.getString("buyer_name"));
        order.setBuyerEmail(rs.getString("buyer_email"));
        order.setSubtotal(rs.getDouble("subtotal"));
        order.setShipping(rs.getDouble("shipping"));
        order.setTax(rs.getDouble("tax"));
        order.setDiscount(rs.getDouble("discount"));
        order.setTotal(rs.getDouble("total"));
        order.setStatus(rs.getString("status"));
        order.setPaymentMethod(rs.getString("payment_method"));
        order.setPaymentStatus(rs.getString("payment_status"));
        order.setTransactionRef(rs.getString("transaction_ref"));
        order.setEstimatedDelivery(rs.getString("estimated_delivery"));
        order.setCancellationReason(rs.getString("cancellation_reason"));
        order.setCancelledAt(rs.getString("cancelled_at"));
        order.setRefundStatus(rs.getString("refund_status"));
        order.setCreatedAt(rs.getString("created_at"));

        order.setShippingAddress(GSON.fromJson(rs.getString("address_json"), MAP_TYPE));
        order.setStatusHistory(GSON.fromJson(rs.getString("status_history_json"), HISTORY_TYPE));

        List<OrderItem> items = new ArrayList<>();
        Set<String> sellerIds = new LinkedHashSet<>();
        String itemsSql = "SELECT * FROM order_items WHERE order_id = ?";
        try (PreparedStatement ips = conn.prepareStatement(itemsSql)) {
            ips.setString(1, orderId);
            try (ResultSet irs = ips.executeQuery()) {
                while (irs.next()) {
                    OrderItem item = new OrderItem();
                    item.setId(irs.getString("id"));
                    item.setOrderId(orderId);
                    item.setProductId(irs.getString("product_id"));
                    item.setSellerId(irs.getString("seller_id"));
                    item.setSellerName(irs.getString("seller_name"));
                    item.setName(irs.getString("name"));
                    item.setPrice(irs.getDouble("price"));
                    item.setOriginalPrice(irs.getDouble("original_price"));
                    item.setQuantity(irs.getInt("quantity"));
                    item.setImage(irs.getString("image"));
                    items.add(item);
                    sellerIds.add(item.getSellerId());
                }
            }
        }
        order.setItems(items);
        order.setSellerIds(new ArrayList<>(sellerIds));
        return order;
    }
}
