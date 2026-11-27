package com.markethub.service;

import java.util.Map;

/**
 * Evaluates MarketHub promotional coupon codes (WELCOME50, SAVE10, FESTIVE20)
 * against cart subtotal and enforces minimum order thresholds and discount caps.
 */
public final class CouponEngine {
    public record CouponRule(String code, double rate, double minSubtotal, double maxDiscount, String description) {}

    public record CouponEvaluation(boolean valid, String code, double discountAmount, String message) {}

    private static final Map<String, CouponRule> RULES = Map.of(
            "WELCOME50", new CouponRule("WELCOME50", 0.50, 499.0, 750.0, "50% off up to ₹750 on orders above ₹499"),
            "SAVE10", new CouponRule("SAVE10", 0.10, 0.0, 2500.0, "Flat 10% instant discount up to ₹2,500"),
            "FESTIVE20", new CouponRule("FESTIVE20", 0.20, 1999.0, 4000.0, "20% Festive Deal on orders above ₹1,999")
    );

    private CouponEngine() {}

    public static CouponEvaluation evaluate(String rawCode, double subtotal) {
        if (rawCode == null || rawCode.isBlank()) {
            return new CouponEvaluation(false, "", 0.0, "Please enter a coupon code");
        }
        String normalized = rawCode.trim().toUpperCase();
        CouponRule rule = RULES.get(normalized);
        if (rule == null) {
            return new CouponEvaluation(false, normalized, 0.0, "Invalid or expired coupon code: " + normalized);
        }
        if (subtotal < rule.minSubtotal()) {
            return new CouponEvaluation(
                    false, normalized, 0.0,
                    String.format("Minimum order of ₹%.0f required for %s", rule.minSubtotal(), normalized)
            );
        }
        double computed = Math.min(Math.round(subtotal * rule.rate()), rule.maxDiscount());
        return new CouponEvaluation(true, normalized, computed, "Applied " + normalized + ": " + rule.description());
    }

    public static Map<String, CouponRule> getActiveRules() {
        return RULES;
    }
}
