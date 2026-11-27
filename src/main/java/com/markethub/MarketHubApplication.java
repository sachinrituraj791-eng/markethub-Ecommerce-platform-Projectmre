package com.markethub;

import com.google.gson.Gson;
import com.markethub.dao.NotificationDao;
import com.markethub.dao.OrderDao;
import com.markethub.dao.ProductDao;
import com.markethub.dao.ReviewDao;
import com.markethub.dao.UserDao;
import com.markethub.jdbc.DatabaseManager;
import com.markethub.jdbc.SqlAuditLog;
import com.markethub.model.Order;
import com.markethub.seed.CatalogSeeder;
import com.markethub.service.AnalyticsService;
import com.markethub.service.CouponEngine;
import com.markethub.service.GeminiAssistantService;
import com.markethub.service.InvoiceGenerator;
import com.markethub.service.PriceComparisonService;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.Executors;

/**
 * Standalone Java HTTP Server entry point for running MarketHub's
 * JDBC + REST backend directly via JVM without an external servlet container.
 */
public class MarketHubApplication {
    private static final Gson GSON = new Gson();

    public static void main(String[] args) throws Exception {
        int port = Integer.parseInt(System.getenv().getOrDefault("PORT", "8080"));
        DatabaseManager.getInstance();
        CatalogSeeder.seedIfEmpty();

        ProductDao productDao = new ProductDao();
        OrderDao orderDao = new OrderDao();
        UserDao userDao = new UserDao();
        ReviewDao reviewDao = new ReviewDao();
        NotificationDao notificationDao = new NotificationDao();
        AnalyticsService analyticsService = new AnalyticsService();
        PriceComparisonService comparisonService = new PriceComparisonService();
        GeminiAssistantService assistantService = new GeminiAssistantService();

        HttpServer server = HttpServer.create(new InetSocketAddress("0.0.0.0", port), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());

        server.createContext("/api/health", ex ->
                sendJson(ex, 200, Map.of(
                        "status", "OK",
                        "runtime", "Java " + System.getProperty("java.version"),
                        "architecture", "Java Servlets + JDBC + SQL",
                        "timestamp", Instant.now().toString()
                ))
        );

        server.createContext("/api/products", ex -> {
            try {
                if ("GET".equalsIgnoreCase(ex.getRequestMethod())) {
                    ProductDao.ProductPage page = productDao.findAll(null, "All", null, null, "popularity", 1, 50, null, "approved");
                    sendJson(ex, 200, Map.of("products", page.products(), "total", page.total()));
                    return;
                }
                sendJson(ex, 405, Map.of("error", "Method not supported"));
            } catch (Exception err) {
                sendJson(ex, 500, Map.of("error", err.getMessage()));
            }
        });

        server.createContext("/api/orders", ex -> {
            try {
                String method = ex.getRequestMethod().toUpperCase();
                if ("GET".equals(method)) {
                    sendJson(ex, 200, orderDao.findAll(null, null, null));
                } else if ("POST".equals(method)) {
                    Map<?, ?> body = GSON.fromJson(readBody(ex), Map.class);
                    Order reqOrder = GSON.fromJson(GSON.toJson(body), Order.class);
                    @SuppressWarnings("unchecked")
                    Map<String, Object> paymentDetails = (Map<String, Object>) body.get("paymentDetails");
                    Order created = orderDao.createOrder(reqOrder, paymentDetails);
                    sendJson(ex, 201, Map.of("order", created, "invoice", InvoiceGenerator.buildInvoice(created)));
                } else {
                    sendJson(ex, 405, Map.of("error", "Method not supported"));
                }
            } catch (Exception err) {
                sendJson(ex, 400, Map.of("error", err.getMessage()));
            }
        });

        server.createContext("/api/coupons/evaluate", ex -> {
            Map<?, ?> body = GSON.fromJson(readBody(ex), Map.class);
            String code = body != null && body.get("code") != null ? String.valueOf(body.get("code")) : "";
            double subtotal = body != null && body.get("subtotal") instanceof Number n ? n.doubleValue() : 0.0;
            sendJson(ex, 200, CouponEngine.evaluate(code, subtotal));
        });

        server.createContext("/api/chat", ex -> {
            Map<?, ?> body = GSON.fromJson(readBody(ex), Map.class);
            String msg = body != null && body.get("message") != null ? String.valueOf(body.get("message")) : "";
            sendJson(ex, 200, assistantService.answerQuery(msg));
        });

        server.createContext("/api/dev/diagnostics", ex ->
                sendJson(ex, 200, Map.of(
                        "status", "CONNECTED",
                        "recentSqlLogs", SqlAuditLog.getSqlLogs(),
                        "recentTransactions", SqlAuditLog.getTransactionLogs(),
                        "userCount", userDao.findAll(null, null).size(),
                        "reviewCount", reviewDao.findByProductId("prod_1").size(),
                        "notificationCount", notificationDao.findByRecipient(null).size(),
                        "analyticsReady", analyticsService != null,
                        "comparisonReady", comparisonService != null
                ))
        );

        server.start();
        System.out.println("MarketHub Java JDBC Server started on port " + port);
    }

    private static String readBody(HttpExchange ex) throws IOException {
        try (InputStream in = ex.getRequestBody()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static void sendJson(HttpExchange ex, int status, Object data) throws IOException {
        byte[] bytes = GSON.toJson(data).getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = ex.getResponseBody()) {
            out.write(bytes);
        }
    }
}
