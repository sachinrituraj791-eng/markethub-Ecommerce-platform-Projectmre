package com.markethub.service;

import com.google.gson.Gson;
import com.markethub.dao.OrderDao;
import com.markethub.dao.ProductDao;
import com.markethub.model.Order;
import com.markethub.model.Product;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Bilingual (Hindi & English) Shopping Assistant service backed by Gemini API
 * with live JDBC order-tracking and catalog recommendation fallback.
 */
public class GeminiAssistantService {
    private static final Gson GSON = new Gson();
    private static final Pattern ORDER_ID_PATTERN = Pattern.compile("(ORD-\\d+)", Pattern.CASE_INSENSITIVE);

    private final OrderDao orderDao = new OrderDao();
    private final ProductDao productDao = new ProductDao();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public Map<String, Object> answerQuery(String message) {
        String query = message == null ? "" : message.trim();
        Map<String, Object> response = new LinkedHashMap<>();

        try {
            Matcher matcher = ORDER_ID_PATTERN.matcher(query);
            if (matcher.find()) {
                String orderId = matcher.group(1).toUpperCase();
                Order order = orderDao.findById(orderId);
                if (order != null) {
                    response.put("source", "jdbc-order-tracker");
                    response.put("reply", String.format(
                            "Order %s is currently %s (Total: ₹%.0f, Payment: %s). Estimated delivery: %s.",
                            order.getId(),
                            order.getStatus().toUpperCase(),
                            order.getTotal(),
                            order.getPaymentMethod().toUpperCase(),
                            order.getEstimatedDelivery()
                    ));
                    return response;
                }
            }

            String apiKey = System.getenv("GEMINI_API_KEY");
            if (apiKey != null && !apiKey.isBlank()) {
                String geminiReply = callGeminiRest(apiKey, query);
                if (geminiReply != null && !geminiReply.isBlank()) {
                    response.put("source", "gemini-2.5-flash");
                    response.put("reply", geminiReply);
                    return response;
                }
            }

            ProductDao.ProductPage topDeals = productDao.findAll(null, "All", null, null, "popularity", 1, 3, null, "approved");
            List<Product> picks = topDeals.products();
            if (!picks.isEmpty() && query.toLowerCase().matches(".*(deal|headphone|buy|recommend|product|under).*")) {
                StringBuilder sb = new StringBuilder("Top MarketHub picks right now:\n");
                for (Product p : picks) {
                    sb.append(String.format("• %s — ₹%.0f (%d%% off)\n", p.getName(), p.getPrice(), p.getDiscount()));
                }
                response.put("source", "jdbc-catalog-assistant");
                response.put("reply", sb.toString().trim());
                return response;
            }
        } catch (Exception ignored) {}

        response.put("source", "markethub-fallback");
        response.put("reply",
                "Namaste! Ask me to track an order (e.g. ORD-88291), use coupon WELCOME50 / SAVE10, or pay seamlessly with UPI QR, Cards, NetBanking, or COD.");
        return response;
    }

    @SuppressWarnings("unchecked")
    private String callGeminiRest(String apiKey, String prompt) {
        try {
            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of("parts", List.of(Map.of(
                            "text", "You are MarketHub's helpful bilingual Hindi/English e-commerce assistant. Answer concisely: " + prompt
                    ))))
            );
            String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + apiKey;
            HttpRequest req = HttpRequest.newBuilder(URI.create(endpoint))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(GSON.toJson(body)))
                    .build();

            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 200 && res.statusCode() < 300) {
                Map<String, Object> parsed = GSON.fromJson(res.body(), Map.class);
                List<Map<String, Object>> candidates = (List<Map<String, Object>>) parsed.get("candidates");
                if (candidates != null && !candidates.isEmpty()) {
                    Map<String, Object> content = (Map<String, Object>) candidates.get(0).get("content");
                    List<Map<String, Object>> parts = (List<Map<String, Object>>) content.get("parts");
                    if (parts != null && !parts.isEmpty()) {
                        return String.valueOf(parts.get(0).get("text"));
                    }
                }
            }
        } catch (Exception ignored) {}
        return null;
    }
}
