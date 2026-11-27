package com.markethub.dao;

import com.markethub.jdbc.DatabaseManager;
import com.markethub.jdbc.SqlAuditLog;
import com.markethub.model.User;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

public class UserDao {

    public User findByEmail(String email) throws SQLException {
        String sql = "SELECT * FROM users WHERE LOWER(email) = LOWER(?)";
        long start = System.currentTimeMillis();
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, email.trim());
            try (ResultSet rs = ps.executeQuery()) {
                SqlAuditLog.recordQuery(sql, List.of(email), System.currentTimeMillis() - start, null);
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    public User findById(String id) throws SQLException {
        String sql = "SELECT * FROM users WHERE id = ?";
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    public User findFirstByRole(String role) throws SQLException {
        String sql = "SELECT * FROM users WHERE role = ? LIMIT 1";
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, role);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    public List<User> findAll(String role, String status) throws SQLException {
        StringBuilder sql = new StringBuilder("SELECT * FROM users WHERE 1=1");
        List<String> params = new ArrayList<>();
        if (role != null && !role.isBlank()) {
            sql.append(" AND role = ?");
            params.add(role);
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND status = ?");
            params.add(status);
        }
        sql.append(" ORDER BY created_at DESC");

        List<User> list = new ArrayList<>();
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) ps.setString(i + 1, params.get(i));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) list.add(mapRow(rs));
            }
        }
        return list;
    }

    public User create(User user) throws SQLException {
        if (user.getId() == null || user.getId().isBlank()) {
            user.setId("user_" + System.currentTimeMillis());
        }
        if (user.getCreatedAt() == null) {
            user.setCreatedAt(Instant.now().toString());
        }
        String sql = """
                INSERT INTO users (id, name, email, role, phone, avatar, status, business_name, business_bio, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, user.getId());
            ps.setString(2, user.getName());
            ps.setString(3, user.getEmail());
            ps.setString(4, user.getRole() != null ? user.getRole() : "buyer");
            ps.setString(5, user.getPhone());
            ps.setString(6, user.getAvatar());
            ps.setString(7, user.getStatus() != null ? user.getStatus() : "active");
            ps.setString(8, user.getBusinessName());
            ps.setString(9, user.getBusinessBio());
            ps.setString(10, user.getCreatedAt());
            ps.executeUpdate();
            SqlAuditLog.recordQuery(sql, List.of(user.getId(), user.getEmail(), user.getRole()), 1, null);
        }
        return user;
    }

    public User update(String id, User updates) throws SQLException {
        User existing = findById(id);
        if (existing == null) return null;

        String name = updates.getName() != null ? updates.getName() : existing.getName();
        String role = updates.getRole() != null ? updates.getRole() : existing.getRole();
        String status = updates.getStatus() != null ? updates.getStatus() : existing.getStatus();
        String phone = updates.getPhone() != null ? updates.getPhone() : existing.getPhone();
        String businessName = updates.getBusinessName() != null ? updates.getBusinessName() : existing.getBusinessName();

        String sql = "UPDATE users SET name = ?, role = ?, status = ?, phone = ?, business_name = ? WHERE id = ?";
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, name);
            ps.setString(2, role);
            ps.setString(3, status);
            ps.setString(4, phone);
            ps.setString(5, businessName);
            ps.setString(6, id);
            ps.executeUpdate();
        }
        return findById(id);
    }

    public boolean delete(String id) throws SQLException {
        String sql = "DELETE FROM users WHERE id = ?";
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    private User mapRow(ResultSet rs) throws SQLException {
        User u = new User();
        u.setId(rs.getString("id"));
        u.setName(rs.getString("name"));
        u.setEmail(rs.getString("email"));
        u.setRole(rs.getString("role"));
        u.setPhone(rs.getString("phone"));
        u.setAvatar(rs.getString("avatar"));
        u.setStatus(rs.getString("status"));
        u.setBusinessName(rs.getString("business_name"));
        u.setBusinessBio(rs.getString("business_bio"));
        u.setCreatedAt(rs.getString("created_at"));
        return u;
    }
}
