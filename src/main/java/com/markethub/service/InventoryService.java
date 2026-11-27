package com.markethub.service;

import com.markethub.dao.NotificationDao;
import com.markethub.dao.ProductDao;
import com.markethub.jdbc.DatabaseManager;
import com.markethub.model.Product;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Monitors seller inventory health, flags low-stock SKUs, and supports
 * transactional stock replenishment.
 */
public class InventoryService {
    private static final int DEFAULT_LOW_STOCK_THRESHOLD = 5;

    private final ProductDao productDao = new ProductDao();
    private final NotificationDao notificationDao = new NotificationDao();

    public List<Product> findLowStockProducts(String sellerId, int threshold) throws SQLException {
        int cutoff = threshold > 0 ? threshold : DEFAULT_LOW_STOCK_THRESHOLD;
        StringBuilder sql = new StringBuilder("SELECT * FROM products WHERE stock <= ?");
        if (sellerId != null && !sellerId.isBlank()) {
            sql.append(" AND seller_id = ?");
        }
        sql.append(" ORDER BY stock ASC");

        List<Product> lowStock = new ArrayList<>();
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            ps.setInt(1, cutoff);
            if (sellerId != null && !sellerId.isBlank()) {
                ps.setString(2, sellerId);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Product p = productDao.findById(rs.getString("id"));
                    if (p != null) lowStock.add(p);
                }
            }
        }
        return lowStock;
    }

    public Map<String, Object> replenishStock(String productId, int additionalUnits) throws SQLException {
        if (additionalUnits <= 0) {
            throw new IllegalArgumentException("Replenishment quantity must be positive");
        }
        return DatabaseManager.getInstance().executeInTransaction((conn, txId) -> {
            String sql = "UPDATE products SET stock = stock + ? WHERE id = ?";
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setInt(1, additionalUnits);
                ps.setString(2, productId);
                int rows = ps.executeUpdate();
                if (rows == 0) {
                    throw new SQLException("Product not found: " + productId);
                }
            }
            Product updated = productDao.findById(productId);
            if (updated != null) {
                notificationDao.create(
                        updated.getSellerId(),
                        "Inventory Replenished",
                        updated.getName() + " stock increased by " + additionalUnits + " (now " + updated.getStock() + ")",
                        "inventory",
                        updated.getId()
                );
            }
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("transactionId", txId);
            result.put("product", updated);
            return result;
        });
    }
}
