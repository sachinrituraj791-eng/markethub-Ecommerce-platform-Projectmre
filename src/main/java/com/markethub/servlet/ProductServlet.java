package com.markethub.servlet;

import com.markethub.dao.ProductDao;
import com.markethub.model.Product;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class ProductServlet extends JsonServletSupport {
    private final ProductDao productDao = new ProductDao();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            String id = extractPathId(req);
            if (id != null && !"seller".equals(id)) {
                Product product = productDao.findById(id);
                if (product == null) {
                    sendError(res, HttpServletResponse.SC_NOT_FOUND, "Product not found with ID: " + id);
                    return;
                }
                sendJson(res, product);
                return;
            }

            String q = req.getParameter("q");
            String category = req.getParameter("category");
            Double min = parseDoubleOrNull(req.getParameter("min"));
            Double max = parseDoubleOrNull(req.getParameter("max"));
            String sort = req.getParameter("sort");
            int page = parseIntOrDefault(req.getParameter("page"), 1);
            int limit = parseIntOrDefault(req.getParameter("limit"), 12);
            String sellerId = req.getParameter("sellerId");
            String status = req.getParameter("status");

            ProductDao.ProductPage result = productDao.findAll(q, category, min, max, sort, page, limit, sellerId, status);
            sendJson(res, Map.of(
                    "products", result.products(),
                    "pagination", Map.of(
                            "total", result.total(),
                            "page", result.page(),
                            "limit", result.limit(),
                            "totalPages", result.totalPages()
                    )
            ));
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            Product product = readBody(req, Product.class);
            Product created = productDao.insert(product);
            sendJson(res, HttpServletResponse.SC_CREATED, created);
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_BAD_REQUEST, ex.getMessage());
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            String id = extractPathId(req);
            if (id == null) {
                sendError(res, HttpServletResponse.SC_BAD_REQUEST, "Product ID required");
                return;
            }
            Product updates = readBody(req, Product.class);
            Product updated = productDao.update(id, updates);
            if (updated == null) {
                sendError(res, HttpServletResponse.SC_NOT_FOUND, "Product not found: " + id);
                return;
            }
            sendJson(res, updated);
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            String id = extractPathId(req);
            if (id == null) {
                sendError(res, HttpServletResponse.SC_BAD_REQUEST, "Product ID required");
                return;
            }
            boolean deleted = productDao.delete(id);
            if (!deleted) {
                sendError(res, HttpServletResponse.SC_NOT_FOUND, "Product not found: " + id);
                return;
            }
            sendJson(res, Map.of("deleted", true, "id", id));
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }

    private Double parseDoubleOrNull(String val) {
        if (val == null || val.isBlank()) return null;
        try { return Double.parseDouble(val); } catch (NumberFormatException e) { return null; }
    }

    private int parseIntOrDefault(String val, int fallback) {
        if (val == null || val.isBlank()) return fallback;
        try { return Integer.parseInt(val); } catch (NumberFormatException e) { return fallback; }
    }
}
