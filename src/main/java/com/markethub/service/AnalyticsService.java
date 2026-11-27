package com.markethub.service;

import com.markethub.jdbc.DatabaseManager;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class AnalyticsService {

    public Map<String, Object> getSellerSalesSummary(String sellerId, int days) throws SQLException {
        String sql = """
                SELECT DATE(o.created_at) AS order_date,
                       COUNT(DISTINCT o.id) AS order_count,
                       SUM(oi.quantity) AS units_sold,
                       SUM(oi.price * oi.quantity) AS revenue
                FROM orders o
                JOIN order_items oi ON o.id = oi.order_id
                WHERE oi.seller_id = ? AND o.status <> 'cancelled'
                GROUP BY DATE(o.created_at)
                ORDER BY order_date DESC
                LIMIT ?
                """;
        List<Map<String, Object>> dailyPoints = new ArrayList<>();
        double totalRevenue = 0.0;
        int totalOrders = 0;

        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, sellerId);
            ps.setInt(2, Math.max(1, Math.min(90, days)));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    double rev = rs.getDouble("revenue");
                    int count = rs.getInt("order_count");
                    totalRevenue += rev;
                    totalOrders += count;

                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("date", rs.getString("order_date"));
                    row.put("orders", count);
                    row.put("units", rs.getInt("units_sold"));
                    row.put("revenue", rev);
                    dailyPoints.add(row);
                }
            }
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("sellerId", sellerId);
        summary.put("days", days);
        summary.put("totalRevenue", totalRevenue);
        summary.put("totalOrders", totalOrders);
        summary.put("dailyTrends", dailyPoints);
        return summary;
    }
}
