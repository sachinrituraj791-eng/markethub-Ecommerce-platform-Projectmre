package com.markethub.service;

import com.markethub.model.Order;
import com.markethub.model.OrderItem;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Generates itemized GST (5%) tax invoices for confirmed orders.
 */
public final class InvoiceGenerator {

    private InvoiceGenerator() {}

    public static Map<String, Object> buildInvoice(Order order) {
        Map<String, Object> invoice = new LinkedHashMap<>();
        invoice.put("invoiceNumber", "INV-" + order.getId());
        invoice.put("orderId", order.getId());
        invoice.put("issuedAt", order.getCreatedAt());
        invoice.put("buyerName", order.getBuyerName());
        invoice.put("buyerEmail", order.getBuyerEmail());
        invoice.put("paymentMethod", order.getPaymentMethod());
        invoice.put("transactionRef", order.getTransactionRef());
        invoice.put("gstRatePercent", 5.0);

        List<Map<String, Object>> lineItems = order.getItems().stream().map((OrderItem item) -> {
            double gross = item.getPrice() * item.getQuantity();
            double base = Math.round((gross / 1.05) * 100.0) / 100.0;
            double gst = Math.round((gross - base) * 100.0) / 100.0;

            Map<String, Object> line = new LinkedHashMap<>();
            line.put("productId", item.getProductId());
            line.put("name", item.getName());
            line.put("seller", item.getSellerName());
            line.put("quantity", item.getQuantity());
            line.put("unitPrice", item.getPrice());
            line.put("taxableValue", base);
            line.put("gstAmount", gst);
            line.put("lineTotal", gross);
            return line;
        }).toList();

        invoice.put("items", lineItems);
        invoice.put("subtotal", order.getSubtotal());
        invoice.put("shipping", order.getShipping());
        invoice.put("tax", order.getTax());
        invoice.put("discount", order.getDiscount());
        invoice.put("grandTotal", order.getTotal());
        invoice.put("shippingAddress", order.getShippingAddress());
        return invoice;
    }
}
