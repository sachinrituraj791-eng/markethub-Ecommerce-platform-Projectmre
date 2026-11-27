package com.markethub.servlet;

import com.markethub.filter.LoggingFilter;
import com.markethub.jdbc.DatabaseManager;
import com.markethub.jdbc.SqlAuditLog;
import com.markethub.service.AnalyticsService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class DevInspectorServlet extends JsonServletSupport {
    private final AnalyticsService analyticsService = new AnalyticsService();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();
        try {
            if ("/analytics".equalsIgnoreCase(path)) {
                String sellerId = req.getParameter("sellerId");
                int days = 14;
                try {
                    if (req.getParameter("days") != null) days = Integer.parseInt(req.getParameter("days"));
                } catch (NumberFormatException ignored) {}
                sendJson(res, analyticsService.getSellerSalesSummary(sellerId, days));
                return;
            }

            Map<String, Object> diagnostics = new LinkedHashMap<>();
            diagnostics.put("status", "CONNECTED");
            diagnostics.put("arch", "Jakarta Servlets 6.0 + JDBC + Relational SQL");
            diagnostics.put("recentSqlLogs", SqlAuditLog.getSqlLogs());
            diagnostics.put("recentTransactions", SqlAuditLog.getTransactionLogs());
            diagnostics.put("filterAuditLogs", LoggingFilter.getAuditLogs());
            sendJson(res, diagnostics);
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        Map<String, Object> body = readBody(req, Map.class);
        String sql = body.get("sql") != null ? String.valueOf(body.get("sql")).trim() : "";
        if (sql.isEmpty()) {
            sendError(res, HttpServletResponse.SC_BAD_REQUEST, "SQL statement is required");
            return;
        }
        String upper = sql.toUpperCase();
        if (!upper.startsWith("SELECT")) {
            sendError(res, HttpServletResponse.SC_FORBIDDEN, "Live inspector console only permits read-only SELECT queries");
            return;
        }

        try (Connection conn = DatabaseManager.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            ResultSetMetaData meta = rs.getMetaData();
            int cols = meta.getColumnCount();
            List<Map<String, Object>> rows = new ArrayList<>();
            while (rs.next()) {
                Map<String, Object> row = new LinkedHashMap<>();
                for (int i = 1; i <= cols; i++) {
                    row.put(meta.getColumnLabel(i), rs.getObject(i));
                }
                rows.add(row);
            }
            sendJson(res, Map.of("success", true, "rowCount", rows.size(), "rows", rows));
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_BAD_REQUEST, ex.getMessage());
        }
    }
}
