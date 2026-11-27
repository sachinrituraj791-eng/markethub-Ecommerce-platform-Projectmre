package com.markethub.dao;

import com.markethub.jdbc.DatabaseManager;
import com.markethub.model.Notification;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class NotificationDao {

    public List<Notification> findByRecipient(String recipientId) throws SQLException {
        String sql = (recipientId != null && !recipientId.isBlank())
                ? "SELECT * FROM notifications WHERE recipient_id = ? OR recipient_id = 'all' ORDER BY created_at DESC"
                : "SELECT * FROM notifications ORDER BY created_at DESC";
        List<Notification> list = new ArrayList<>();
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            if (recipientId != null && !recipientId.isBlank()) {
                ps.setString(1, recipientId);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Notification n = new Notification();
                    n.setId(rs.getString("id"));
                    n.setRecipientId(rs.getString("recipient_id"));
                    n.setTitle(rs.getString("title"));
                    n.setMessage(rs.getString("message"));
                    n.setType(rs.getString("type"));
                    n.setRead(rs.getBoolean("is_read"));
                    n.setLinkId(rs.getString("link_id"));
                    n.setCreatedAt(rs.getString("created_at"));
                    list.add(n);
                }
            }
        }
        return list;
    }

    public Notification create(String recipientId, String title, String message, String type, String linkId) throws SQLException {
        Notification n = new Notification();
        n.setId("notif_" + UUID.randomUUID().toString().substring(0, 8));
        n.setRecipientId(recipientId);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type != null ? type : "order");
        n.setRead(false);
        n.setLinkId(linkId);
        n.setCreatedAt(Instant.now().toString());

        String sql = "INSERT INTO notifications (id, recipient_id, title, message, type, is_read, link_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, n.getId());
            ps.setString(2, n.getRecipientId());
            ps.setString(3, n.getTitle());
            ps.setString(4, n.getMessage());
            ps.setString(5, n.getType());
            ps.setBoolean(6, false);
            ps.setString(7, n.getLinkId());
            ps.setString(8, n.getCreatedAt());
            ps.executeUpdate();
        }
        return n;
    }

    public void markAsRead(String id, String recipientId) throws SQLException {
        try (Connection conn = DatabaseManager.getInstance().getConnection()) {
            if (id != null && !id.isBlank()) {
                try (PreparedStatement ps = conn.prepareStatement("UPDATE notifications SET is_read = TRUE WHERE id = ?")) {
                    ps.setString(1, id);
                    ps.executeUpdate();
                }
            } else if (recipientId != null && !recipientId.isBlank()) {
                try (PreparedStatement ps = conn.prepareStatement("UPDATE notifications SET is_read = TRUE WHERE recipient_id = ?")) {
                    ps.setString(1, recipientId);
                    ps.executeUpdate();
                }
            }
        }
    }
}
