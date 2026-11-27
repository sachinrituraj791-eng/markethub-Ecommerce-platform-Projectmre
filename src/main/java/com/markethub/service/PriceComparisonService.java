package com.markethub.service;

import com.markethub.model.Product;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class PriceComparisonService {

    public Map<String, Object> compareProduct(Product product) {
        double price = product.getPrice();
        long amazonPrice = Math.round(price * 1.06);
        long flipkartPrice = Math.round(price * 1.04);
        long cromaPrice = Math.round(price * 1.08);

        String encoded = URLEncoder.encode(product.getName() == null ? "" : product.getName(), StandardCharsets.UTF_8);

        List<Map<String, Object>> stores = List.of(
                buildStore("Amazon India", amazonPrice, product.getOriginalPrice(), price,
                        "Free One-Day Delivery with Prime", 4.4, "Prime Deal",
                        "https://www.amazon.in/s?k=" + encoded),
                buildStore("Flipkart", flipkartPrice, product.getOriginalPrice(), price,
                        "Free 2-Day Delivery (F-Assured)", 4.3, "F-Assured Seller",
                        "https://www.flipkart.com/search?q=" + encoded),
                buildStore("Fashion".equalsIgnoreCase(product.getCategory()) ? "Myntra" : "Croma",
                        cromaPrice, product.getOriginalPrice(), price,
                        "Express Store Pickup & Delivery", 4.2, "Official Warranty",
                        "https://www.google.com/search?q=" + encoded)
        );

        long lowestCompetitor = Math.min(amazonPrice, Math.min(flipkartPrice, cromaPrice));
        long maxSavings = Math.max(0, Math.max(amazonPrice, Math.max(flipkartPrice, cromaPrice)) - Math.round(price));

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("status", "SUCCESS");
        response.put("source", "java-benchmark-engine");
        response.put("productId", product.getId());
        response.put("productName", product.getName());
        response.put("currentMarketHubPrice", price);
        response.put("lowestCompetitorPrice", lowestCompetitor);
        response.put("maxSavings", maxSavings);
        response.put("isMarketHubLowest", price <= lowestCompetitor);
        response.put("dealVerdict", "MarketHub offers the lowest price! Save up to ₹" + maxSavings + " vs competitor platforms.");
        response.put("stores", stores);
        response.put("lastChecked", Instant.now().toString());
        return response;
    }

    private Map<String, Object> buildStore(String platform, long compPrice, double originalPrice, double mhPrice,
                                           String delivery, double rating, String badge, String url) {
        long diff = compPrice - Math.round(mhPrice);
        long pct = mhPrice > 0 ? Math.round((diff / mhPrice) * 100.0) : 0;
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("platform", platform);
        map.put("price", compPrice);
        map.put("originalPrice", originalPrice);
        map.put("inStock", true);
        map.put("deliveryText", delivery);
        map.put("rating", rating);
        map.put("dealBadge", badge);
        map.put("url", url);
        map.put("differenceAmount", diff);
        map.put("differencePercent", pct);
        map.put("isLowestPrice", compPrice <= mhPrice);
        return map;
    }
}
