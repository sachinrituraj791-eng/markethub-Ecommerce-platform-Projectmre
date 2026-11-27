package com.markethub;

import com.markethub.dao.OrderDao;
import com.markethub.dao.ProductDao;
import com.markethub.dao.UserDao;
import com.markethub.model.Order;
import com.markethub.model.OrderItem;
import com.markethub.model.Product;
import com.markethub.model.User;
import com.markethub.service.CouponEngine;
import com.markethub.service.InvoiceGenerator;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class OrderFlowTest {

    @Test
    void shouldEvaluateCouponsCorrectly() {
        CouponEngine.CouponEvaluation ok = CouponEngine.evaluate("WELCOME50", 1000.0);
        assertTrue(ok.valid());
        assertEquals(500.0, ok.discountAmount());

        CouponEngine.CouponEvaluation minFailed = CouponEngine.evaluate("FESTIVE20", 500.0);
        assertFalse(minFailed.valid());
    }

    @Test
    void shouldCreateOrderDecrementStockAndRestockOnCancel() throws Exception {
        UserDao userDao = new UserDao();
        ProductDao productDao = new ProductDao();
        OrderDao orderDao = new OrderDao();

        User buyer = new User("test_buyer_" + System.currentTimeMillis(), "Test Buyer",
                "buyer_" + System.currentTimeMillis() + "@test.in", "buyer", "active");
        userDao.create(buyer);

        Product p = new Product();
        p.setId("test_prod_" + System.currentTimeMillis());
        p.setSellerId(buyer.getId());
        p.setSellerName("Test Seller");
        p.setName("Test Headphones");
        p.setCategory("Electronics");
        p.setImages(List.of("https://example.com/p.jpg"));
        p.setPrice(2000.0);
        p.setOriginalPrice(2999.0);
        p.setStock(10);
        p.setStatus("approved");
        productDao.insert(p);

        Order req = new Order();
        req.setBuyerId(buyer.getId());
        req.setBuyerName(buyer.getName());
        req.setBuyerEmail(buyer.getEmail());
        req.setPaymentMethod("upi");
        req.setShippingAddress(Map.of("city", "Bengaluru"));
        OrderItem item = new OrderItem();
        item.setProductId(p.getId());
        item.setQuantity(3);
        req.setItems(List.of(item));

        Order placed = orderDao.createOrder(req, Map.of("vpa", "test@okhdfcbank"));
        assertNotNull(placed);
        assertEquals(7, productDao.findById(p.getId()).getStock());

        Map<String, Object> invoice = InvoiceGenerator.buildInvoice(placed);
        assertEquals("INV-" + placed.getId(), invoice.get("invoiceNumber"));

        Order cancelled = orderDao.updateStatus(placed.getId(), "cancelled", "Test cancel");
        assertEquals("cancelled", cancelled.getStatus());
        assertEquals(10, productDao.findById(p.getId()).getStock());
    }
}
