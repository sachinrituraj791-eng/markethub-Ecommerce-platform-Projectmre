package com.markethub.service;

import com.markethub.model.Order;
import com.markethub.model.OrderItem;

import java.util.List;

/**
 * RFC 4180 compliant CSV export utility for Seller Orders.
 */
public final class CsvExportService {

    private CsvExportService() {}

    public static String exportSummaryCsv(List<Order> orders) {
        StringBuilder sb = new StringBuilder();
        sb.append("Order ID,Date,Buyer Name,Buyer Email,Payment Method,Status,Subtotal,Shipping,Tax,Discount,Total\n");
        for (Order o : orders) {
            sb.append(escape(o.getId())).append(',')
              .append(escape(o.getCreatedAt())).append(',')
              .append(escape(o.getBuyerName())).append(',')
              .append(escape(o.getBuyerEmail())).append(',')
              .append(escape(o.getPaymentMethod())).append(',')
              .append(escape(o.getStatus())).append(',')
              .append(o.getSubtotal()).append(',')
              .append(o.getShipping()).append(',')
              .append(o.getTax()).append(',')
              .append(o.getDiscount()).append(',')
              .append(o.getTotal()).append('\n');
        }
        return sb.toString();
    }

    public static String exportItemizedCsv(List<Order> orders) {
        StringBuilder sb = new StringBuilder();
        sb.append("Order ID,Product ID,Product Name,Seller ID,Unit Price,Quantity,Line Total,Order Status\n");
        for (Order o : orders) {
            if (o.getItems() == null) continue;
            for (OrderItem item : o.getItems()) {
                sb.append(escape(o.getId())).append(',')
                  .append(escape(item.getProductId())).append(',')
                  .append(escape(item.getName())).append(',')
                  .append(escape(item.getSellerId())).append(',')
                  .append(item.getPrice()).append(',')
                  .append(item.getQuantity()).append(',')
                  .append(item.getPrice() * item.getQuantity()).append(',')
                  .append(escape(o.getStatus())).append('\n');
            }
        }
        return sb.toString();
    }

    private static String escape(String value) {
        if (value == null) return "";
        String cleaned = value.replace("\"", "\"\"");
        if (cleaned.contains(",") || cleaned.contains("\"") || cleaned.contains("\n")) {
            return "\"" + cleaned + "\"";
        }
        return cleaned;
    }
}
