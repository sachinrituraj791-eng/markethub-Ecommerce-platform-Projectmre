package com.markethub.servlet;

import com.markethub.model.Product;
import com.markethub.service.PriceComparisonService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

public class PriceComparisonServlet extends JsonServletSupport {
    private final PriceComparisonService comparisonService = new PriceComparisonService();

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        Product product = readBody(req, Product.class);
        if (product == null || product.getPrice() <= 0) {
            sendError(res, HttpServletResponse.SC_BAD_REQUEST, "Valid product payload with positive price is required");
            return;
        }
        sendJson(res, comparisonService.compareProduct(product));
    }
}
