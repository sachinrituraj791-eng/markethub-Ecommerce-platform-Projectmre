package com.markethub.jdbc;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Central JDBC DatabaseManager managing connections, DDL initialization,
 * and ACID transaction boundaries across MySQL and SQLite drivers.
 */
public final class DatabaseManager {
    private static volatile DatabaseManager instance;

    private final String jdbcUrl;
    private final String dbUser;
    private final String dbPassword;

    @FunctionalInterface
    public interface SqlTransactionCallback<T> {
        T execute(Connection conn, String txId) throws SQLException;
    }

    private DatabaseManager() {
        String envUrl = System.getenv("JDBC_DATABASE_URL");
        this.jdbcUrl = (envUrl != null && !envUrl.isBlank())
                ? envUrl
                : "jdbc:sqlite:markethub.db";
        this.dbUser = System.getenv().getOrDefault("JDBC_DB_USER", "root");
        this.dbPassword = System.getenv().getOrDefault("JDBC_DB_PASSWORD", "");
        loadDriver();
        initializeSchema();
    }

    public static DatabaseManager getInstance() {
        if (instance == null) {
            synchronized (DatabaseManager.class) {
                if (instance == null) {
                    instance = new DatabaseManager();
                }
            }
        }
        return instance;
    }

    private void loadDriver() {
        try {
            if (jdbcUrl.startsWith("jdbc:mysql")) {
                Class.forName("com.mysql.cj.jdbc.Driver");
            } else {
                Class.forName("org.sqlite.JDBC");
            }
        } catch (ClassNotFoundException ex) {
            throw new IllegalStateException("JDBC Driver not found for URL: " + jdbcUrl, ex);
        }
    }

    public Connection getConnection() throws SQLException {
        if (jdbcUrl.startsWith("jdbc:sqlite")) {
            return DriverManager.getConnection(jdbcUrl);
        }
        return DriverManager.getConnection(jdbcUrl, dbUser, dbPassword);
    }

    public <T> T executeInTransaction(SqlTransactionCallback<T> callback) throws SQLException {
        String txId = "TX_" + UUID.randomUUID().toString().substring(0, 8);
        long start = System.currentTimeMillis();
        List<String> ops = new ArrayList<>();
        ops.add("BEGIN TRANSACTION");
        SqlAuditLog.TransactionEntry txEntry = new SqlAuditLog.TransactionEntry(
                txId, Instant.now().toString(), "IN_PROGRESS", ops
        );
        SqlAuditLog.recordTransaction(txEntry);

        try (Connection conn = getConnection()) {
            conn.setAutoCommit(false);
            try {
                T result = callback.execute(conn, txId);
                conn.commit();
                txEntry.status = "COMMITTED";
                txEntry.durationMs = System.currentTimeMillis() - start;
                ops.add("COMMIT");
                SqlAuditLog.recordQuery("COMMIT", List.of(), txEntry.durationMs, txId);
                return result;
            } catch (Exception ex) {
                conn.rollback();
                txEntry.status = "ROLLED_BACK";
                txEntry.durationMs = System.currentTimeMillis() - start;
                ops.add("ROLLBACK: " + ex.getMessage());
                SqlAuditLog.recordQuery("ROLLBACK", List.of(), txEntry.durationMs, txId);
                if (ex instanceof SQLException sqlEx) {
                    throw sqlEx;
                }
                throw new SQLException("Transaction rolled back: " + ex.getMessage(), ex);
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    private void initializeSchema() {
        try (InputStream in = DatabaseManager.class.getResourceAsStream("/schema.sql")) {
            if (in == null) {
                return;
            }
            String ddl;
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                ddl = reader.lines().collect(Collectors.joining("\n"));
            }
            try (Connection conn = getConnection(); Statement stmt = conn.createStatement()) {
                for (String statement : ddl.split(";")) {
                    String trimmed = statement.trim();
                    if (!trimmed.isEmpty() && !trimmed.startsWith("--")) {
                        stmt.execute(trimmed);
                    }
                }
            }
        } catch (Exception ex) {
            System.err.println("Schema initialization warning: " + ex.getMessage());
        }
    }
}
