package com.markethub.filter;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

public class LoggingFilter implements Filter {
    public record AuditRecord(String timestamp, String method, String uri, long durationMs, int status) {}

    private static final CopyOnWriteArrayList<AuditRecord> AUDIT_LOGS = new CopyOnWriteArrayList<>();

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse res = (HttpServletResponse) response;

        long start = System.currentTimeMillis();
        try {
            chain.doFilter(request, response);
        } finally {
            long duration = System.currentTimeMillis() - start;
            res.setHeader("X-Response-Time-Ms", String.valueOf(duration));
            AUDIT_LOGS.add(0, new AuditRecord(
                    Instant.now().toString(),
                    req.getMethod(),
                    req.getRequestURI(),
                    duration,
                    res.getStatus()
            ));
            if (AUDIT_LOGS.size() > 100) {
                AUDIT_LOGS.remove(AUDIT_LOGS.size() - 1);
            }
        }
    }

    public static List<AuditRecord> getAuditLogs() {
        return List.copyOf(AUDIT_LOGS);
    }
}
