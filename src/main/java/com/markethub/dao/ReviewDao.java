package com.markethub.dao;

import com.markethub.jdbc.DatabaseManager;
import com.markethub.jdbc.SqlAuditLog;
import com.markethub.model.Review;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class ReviewDao {

    public record ReviewSubmissionResult(Review review, double avgRating, int reviewsCount) {}

    public List<Review> findByProductId(String productId) throws SQLException {
        String sql = "SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC";
        List<Review> list = new ArrayList<>();
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, productId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Review r = new Review();
                    r.setId(rs.getString("id"));
                    r.setProductId(rs.getString("product_id"));
                    r.setBuyerId(rs.getString("buyer_id"));
                    r.setBuyerName(rs.getString("buyer_name"));
                    r.setRating(rs.getInt("rating"));
                    r.setTitle(rs.getString("title"));
                    r.setComment(rs.getString("comment"));
                    r.setVerified(rs.getBoolean("verified"));
                    r.setHelpfulCount(rs.getInt("helpful_count"));
                    r.setCreatedAt(rs.getString("created_at"));
                    list.add(r);
                }
            }
        }
        return list;
    }

    public ReviewSubmissionResult createAndRecalculate(Review review) throws SQLException {
        return DatabaseManager.getInstance().executeInTransaction((conn, txId) -> {
            String id = "rev_" + UUID.randomUUID().toString().substring(0, 8);
            String now = Instant.now().toString();
            review.setId(id);
            review.setCreatedAt(now);
            review.setVerified(true);

            String insertSql = """
                    INSERT INTO reviews (id, product_id, buyer_id, buyer_name, rating, title, comment, verified, helpful_count, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """;
            try (PreparedStatement ps = conn.prepareStatement(insertSql)) {
                ps.setString(1, id);
                ps.setString(2, review.getProductId());
                ps.setString(3, review.getBuyerId());
                ps.setString(4, review.getBuyerName());
                ps.setInt(5, Math.max(1, Math.min(5, review.getRating())));
                ps.setString(6, review.getTitle());
                ps.setString(7, review.getComment());
                ps.setBoolean(8, true);
                ps.setInt(9, 0);
                ps.setString(10, now);
                ps.executeUpdate();
                SqlAuditLog.recordQuery(insertSql, List.of(id, review.getProductId(), review.getRating()), 1, txId);
            }

            double avgRating = review.getRating();
            int count = 1;
            String aggSql = "SELECT ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ?";
            try (PreparedStatement aggPs = conn.prepareStatement(aggSql)) {
                aggPs.setString(1, review.getProductId());
                try (ResultSet rs = aggPs.executeQuery()) {
                    if (rs.next()) {
                        avgRating = rs.getDouble("avg_rating");
                        count = rs.getInt("cnt");
                    }
                }
            }

            String updateProdSql = "UPDATE products SET rating = ?, reviews_count = ? WHERE id = ?";
            try (PreparedStatement updPs = conn.prepareStatement(updateProdSql)) {
                updPs.setDouble(1, avgRating);
                updPs.setInt(2, count);
                updPs.setString(3, review.getProductId());
                updPs.executeUpdate();
                SqlAuditLog.recordQuery(updateProdSql, List.of(avgRating, count, review.getProductId()), 1, txId);
            }

            return new ReviewSubmissionResult(review, avgRating, count);
        });
    }
}
