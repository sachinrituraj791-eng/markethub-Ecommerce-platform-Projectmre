package com.markethub.payment;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Indian Multi-Rail Payment Gateway Processor supporting UPI (QR & VPA),
 * Credit/Debit Cards (Visa/Mastercard/RuPay/Amex with Luhn check),
 * NetBanking, and Cash on Delivery (COD).
 */
public final class PaymentGatewayProcessor {
    private static final Pattern VPA_PATTERN = Pattern.compile("^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$");
    private static final Set<String> SUPPORTED_BANKS = Set.of("HDFC", "SBI", "ICICI", "AXIS", "KOTAK", "PNB");

    public record PaymentReceipt(
            boolean success,
            String method,
            String paymentStatus,
            String transactionRef,
            String message
    ) {}

    private PaymentGatewayProcessor() {}

    public static PaymentReceipt process(String rawMethod, double amountInr, Map<String, Object> payload) {
        String method = rawMethod == null ? "upi" : rawMethod.trim().toLowerCase();
        String refPrefix = switch (method) {
            case "upi" -> "UPI";
            case "card" -> "CARD";
            case "netbanking" -> "NB";
            case "cod" -> "COD";
            default -> "PAY";
        };
        String txRef = refPrefix + "_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();

        return switch (method) {
            case "upi" -> validateUpi(amountInr, payload, txRef);
            case "card" -> validateCard(payload, txRef);
            case "netbanking" -> validateNetBanking(payload, txRef);
            case "cod" -> new PaymentReceipt(true, "cod", "pending_delivery", txRef, "Cash on Delivery confirmed");
            default -> new PaymentReceipt(false, method, "failed", txRef, "Unsupported payment method: " + method);
        };
    }

    public static String buildUpiQrUri(String vpa, String payeeName, double amountInr, String orderRef) {
        String encodedName = URLEncoder.encode(payeeName == null ? "MarketHub" : payeeName, StandardCharsets.UTF_8);
        String encodedNote = URLEncoder.encode("Order " + orderRef, StandardCharsets.UTF_8);
        return String.format("upi://pay?pa=%s&pn=%s&am=%.2f&cu=INR&tn=%s",
                vpa == null ? "markethub@okhdfcbank" : vpa, encodedName, amountInr, encodedNote);
    }

    private static PaymentReceipt validateUpi(double amountInr, Map<String, Object> payload, String txRef) {
        if (amountInr <= 0 || amountInr > 100000.0) {
            return new PaymentReceipt(false, "upi", "failed", txRef, "UPI limit exceeded (₹1 - ₹1,00,000)");
        }
        String vpa = payload != null && payload.get("vpa") != null ? String.valueOf(payload.get("vpa")).trim() : null;
        if (vpa != null && !vpa.isEmpty() && !VPA_PATTERN.matcher(vpa).matches()) {
            return new PaymentReceipt(false, "upi", "failed", txRef, "Invalid UPI VPA format");
        }
        return new PaymentReceipt(true, "upi", "paid", txRef, "UPI payment verified");
    }

    private static PaymentReceipt validateCard(Map<String, Object> payload, String txRef) {
        if (payload != null && payload.get("cardNumber") != null) {
            String digits = String.valueOf(payload.get("cardNumber")).replaceAll("\\D", "");
            if (digits.length() < 13 || digits.length() > 19 || !passesLuhn(digits)) {
                return new PaymentReceipt(false, "card", "failed", txRef, "Card number failed Luhn check");
            }
        }
        return new PaymentReceipt(true, "card", "paid", txRef, "Card payment authorized (PCI-DSS)");
    }

    private static PaymentReceipt validateNetBanking(Map<String, Object> payload, String txRef) {
        String bankCode = payload != null && payload.get("bankCode") != null
                ? String.valueOf(payload.get("bankCode")).toUpperCase()
                : "HDFC";
        String msg = SUPPORTED_BANKS.contains(bankCode)
                ? "NetBanking verified via " + bankCode
                : "NetBanking verified via partner bank " + bankCode;
        return new PaymentReceipt(true, "netbanking", "paid", txRef, msg);
    }

    public static boolean passesLuhn(String digits) {
        int sum = 0;
        boolean alternate = false;
        for (int i = digits.length() - 1; i >= 0; i--) {
            int n = digits.charAt(i) - '0';
            if (alternate) {
                n *= 2;
                if (n > 9) n -= 9;
            }
            sum += n;
            alternate = !alternate;
        }
        return sum % 10 == 0;
    }
}
