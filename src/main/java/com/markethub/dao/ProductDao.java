package com.markethub.dao;

import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;
import com.markethub.jdbc.DatabaseManager;
import com.markethub.jdbc.SqlAuditLog;
import com.markethub.model.Product;

import java.lang.reflect.Type;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

public class ProductDao {
    private static final Gson GSON = new Gson();
    private static final Type LIST_TYPE = new TypeToken<List<String>>() {}.getType();
    private static final Type MAP_TYPE = new TypeToken<Map<String, String>>() {}.getType();

    public record ProductPage(List<Product> products, int total, int page, int limit, int totalPages) {}

    public Product findById(String id) throws SQLException {
        String sql = "SELECT * FROM products WHERE id = ?";
        long start = System.currentTimeMillis();
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                SqlAuditLog.recordQuery(sql, List.of(id), System.currentTimeMillis() - start, null);
                if (rs.next()) {
                    return mapRow(rs);
                }
                return null;
            }
        }
    }

    public ProductPage findAll(String q, String category, Double minPrice, Double maxPrice,
                               String sortBy, int page, int limit, String sellerId, String status) throws SQLException {
        StringBuilder sql = new StringBuilder("SELECT * FROM products WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (sellerId != null && !sellerId.isBlank()) {
            sql.append(" AND seller_id = ?");
            params.add(sellerId);
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND status = ?");
            params.add(status);
        } else if (sellerId == null || sellerId.isBlank()) {
            sql.append(" AND status = ?");
            params.add("approved");
        }
        if (category != null && !category.isBlank() && !"All".equalsIgnoreCase(category)) {
            sql.append(" AND category = ?");
            params.add(category);
        }
        if (q != null && !q.isBlank()) {
            sql.append(" AND (LOWER(name) LIKE ? OR LOWER(seller_name) LIKE ? OR LOWER(category) LIKE ? OR LOWER(description) LIKE ?)");
            String pattern = "%" + q.trim().toLowerCase() + "%";
            params.add(pattern);
            params.add(pattern);
            params.add(pattern);
            params.add(pattern);
        }
        if (minPrice != null) {
            sql.append(" AND price >= ?");
            params.add(minPrice);
        }
        if (maxPrice != null) {
            sql.append(" AND price <= ?");
            params.add(maxPrice);
        }

        String orderClause = switch (sortBy == null ? "popularity" : sortBy) {
            case "price_asc" -> " ORDER BY price ASC";
            case "price_desc" -> " ORDER BY price DESC";
            case "rating_desc", "rating" -> " ORDER BY rating DESC, reviews_count DESC";
            case "newest" -> " ORDER BY created_at DESC";
            default -> " ORDER BY best_seller DESC, trending DESC, reviews_count DESC";
        };

        String countSql = "SELECT COUNT(*) AS total FROM (" + sql + ") sub";
        int total = 0;

        try (Connection conn = DatabaseManager.getInstance().getConnection()) {
            try (PreparedStatement countPs = conn.prepareStatement(countSql)) {
                bindParams(countPs, params);
                try (ResultSet rs = countPs.executeQuery()) {
                    if (rs.next()) total = rs.getInt("total");
                }
            }

            int safePage = Math.max(1, page);
            int safeLimit = Math.max(1, Math.min(250, limit));
            int offset = (safePage - 1) * safeLimit;

            String pagedSql = sql + orderClause + " LIMIT ? OFFSET ?";
            List<Object> pagedParams = new ArrayList<>(params);
            pagedParams.add(safeLimit);
            pagedParams.add(offset);

            List<Product> results = new ArrayList<>();
            long start = System.currentTimeMillis();
            try (PreparedStatement listPs = conn.prepareStatement(pagedSql)) {
                bindParams(listPs, pagedParams);
                try (ResultSet rs = listPs.executeQuery()) {
                    while (rs.next()) {
                        results.add(mapRow(rs));
                    }
                }
            }
            SqlAuditLog.recordQuery(pagedSql, pagedParams, System.currentTimeMillis() - start, null);

            int totalPages = Math.max(1, (int) Math.ceil((double) total / safeLimit));
            return new ProductPage(results, total, safePage, safeLimit, totalPages);
        }
    }

    public Product insert(Product product) throws SQLException {
        if (product.getId() == null || product.getId().isBlank()) {
            product.setId("prod_" + System.currentTimeMillis());
        }
        if (product.getCreatedAt() == null) {
            product.setCreatedAt(Instant.now().toString());
        }
        String sql = """
                INSERT INTO products
                (id, seller_id, seller_name, name, description, category, images, price, original_price,
                 discount, stock, rating, reviews_count, status, trending, best_seller, specifications, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        List<Object> params = List.of(
                product.getId(),
                product.getSellerId(),
                product.getSellerName(),
                product.getName(),
                product.getDescription() == null ? "" : product.getDescription(),
                product.getCategory(),
                GSON.toJson(product.getImages() == null ? Collections.emptyList() : product.getImages()),
                product.getPrice(),
                product.getOriginalPrice(),
                product.getDiscount(),
                product.getStock(),
                product.getRating(),
                product.getReviewsCount(),
                product.getStatus() == null ? "approved" : product.getStatus(),
                product.isTrending(),
                product.isBestSeller(),
                GSON.toJson(product.getSpecifications() == null ? Collections.emptyMap() : product.getSpecifications()),
                product.getCreatedAt()
        );
        long start = System.currentTimeMillis();
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            bindParams(ps, params);
            ps.executeUpdate();
            SqlAuditLog.recordQuery(sql, params, System.currentTimeMillis() - start, null);
        }
        return product;
    }

    public Product update(String id, Product updates) throws SQLException {
        Product existing = findById(id);
        if (existing == null) return null;

        String name = updates.getName() != null ? updates.getName() : existing.getName();
        String description = updates.getDescription() != null ? updates.getDescription() : existing.getDescription();
        String category = updates.getCategory() != null ? updates.getCategory() : existing.getCategory();
        double price = updates.getPrice() > 0 ? updates.getPrice() : existing.getPrice();
        double originalPrice = updates.getOriginalPrice() > 0 ? updates.getOriginalPrice() : existing.getOriginalPrice();
        int stock = updates.getStock() >= 0 ? updates.getStock() : existing.getStock();
        String status = updates.getStatus() != null ? updates.getStatus() : existing.getStatus();

        String sql = "UPDATE products SET name = ?, description = ?, category = ?, price = ?, original_price = ?, stock = ?, status = ? WHERE id = ?";
        List<Object> params = List.of(name, description, category, price, originalPrice, stock, status, id);
        long start = System.currentTimeMillis();
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            bindParams(ps, params);
            ps.executeUpdate();
            SqlAuditLog.recordQuery(sql, params, System.currentTimeMillis() - start, null);
        }
        return findById(id);
    }

    public boolean delete(String id) throws SQLException {
        String sql = "DELETE FROM products WHERE id = ?";
        long start = System.currentTimeMillis();
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, id);
            int affected = ps.executeUpdate();
            SqlAuditLog.recordQuery(sql, List.of(id), System.currentTimeMillis() - start, null);
            return affected > 0;
        }
    }

    private void bindParams(PreparedStatement ps, List<Object> params) throws SQLException {
        for (int i = 0; i < params.size(); i++) {
            Object v = params.get(i);
            if (v instanceof Integer iv) ps.setInt(i + 1, iv);
            else if (v instanceof Double dv) ps.setDouble(i + 1, dv);
            else if (v instanceof Boolean bv) ps.setBoolean(i + 1, bv);
            else ps.setString(i + 1, v == null ? null : String.valueOf(v));
        }
    }

    private Product mapRow(ResultSet rs) throws SQLException {
        Product p = new Product();
        p.setId(rs.getString("id"));
        p.setSellerId(rs.getString("seller_id"));
        p.setSellerName(rs.getString("seller_name"));
        p.setName(rs.getString("name"));
        p.setDescription(rs.getString("description"));
        p.setCategory(rs.getString("category"));
        p.setPrice(rs.getDouble("price"));
        p.setOriginalPrice(rs.getDouble("original_price"));
        p.setDiscount(rs.getInt("discount"));
        p.setStock(rs.getInt("stock"));
        p.setRating(rs.getDouble("rating"));
        p.setReviewsCount(rs.getInt("reviews_count"));
        p.setStatus(rs.getString("status"));
        p.setTrending(rs.getBoolean("trending"));
        p.setBestSeller(rs.getBoolean("best_seller"));
        p.setCreatedAt(rs.getString("created_at"));

        String imgsJson = rs.getString("images");
        p.setImages(imgsJson != null ? GSON.fromJson(imgsJson, LIST_TYPE) : Collections.emptyList());

        String specsJson = rs.getString("specifications");
        p.setSpecifications(specsJson != null ? GSON.fromJson(specsJson, MAP_TYPE) : Collections.emptyMap());
        return p;
    }
}
