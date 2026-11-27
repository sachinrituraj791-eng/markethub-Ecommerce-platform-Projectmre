package com.markethub.jdbc;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

public class SqlAuditLog {
    private static final int MAX_LOGS = 200;
    private static final CopyOnWriteArrayList<SqlEntry> SQL_LOGS = new CopyOnWriteArrayList<>();
    private static final CopyOnWriteArrayList<TransactionEntry> TX_LOGS = new CopyOnWriteArrayList<>();

    public static class SqlEntry {
        public final String id;
        public final String timestamp;
        public final String sql;
        public final List<Object> params;
        public final long durationMs;
        public final String transactionId;
        public final String type;

        public SqlEntry(String id, String timestamp, String sql, List<Object> params, long durationMs, String transactionId, String type) {
            this.id = id;
            this.timestamp = timestamp;
            this.sql = sql;
            this.params = params;
            this.durationMs = durationMs;
            this.transactionId = transactionId;
            this.type = type;
        }
    }

    public static class TransactionEntry {
        public final String transactionId;
        public final String startedAt;
        public volatile String status;
        public final List<String> operations;
        public volatile long durationMs;

        public TransactionEntry(String transactionId, String startedAt, String status, List<String> operations) {
            this.transactionId = transactionId;
            this.startedAt = startedAt;
            this.status = status;
            this.operations = operations;
        }
    }

    public static void recordQuery(String sql, List<Object> params, long durationMs, String txId) {
        String upper = sql == null ? "" : sql.trim().toUpperCase();
        String type = "SELECT";
        if (upper.startsWith("INSERT")) type = "INSERT";
        else if (upper.startsWith("UPDATE")) type = "UPDATE";
        else if (upper.startsWith("DELETE")) type = "DELETE";
        else if (upper.startsWith("CREATE") || upper.startsWith("ALTER") || upper.startsWith("DROP")) type = "DDL";
        else if (upper.startsWith("BEGIN") || upper.startsWith("COMMIT") || upper.startsWith("ROLLBACK")) type = "TRANSACTION";

        SQL_LOGS.add(0, new SqlEntry(
                "log_" + System.currentTimeMillis(),
                Instant.now().toString(),
                sql,
                params,
                durationMs,
                txId,
                type
        ));
        if (SQL_LOGS.size() > MAX_LOGS) {
            SQL_LOGS.remove(SQL_LOGS.size() - 1);
        }
    }

    public static void recordTransaction(TransactionEntry entry) {
        TX_LOGS.add(0, entry);
        if (TX_LOGS.size() > 100) {
            TX_LOGS.remove(TX_LOGS.size() - 1);
        }
    }

    public static List<SqlEntry> getSqlLogs() {
        return List.copyOf(SQL_LOGS);
    }

    public static List<TransactionEntry> getTransactionLogs() {
        return List.copyOf(TX_LOGS);
    }
}
