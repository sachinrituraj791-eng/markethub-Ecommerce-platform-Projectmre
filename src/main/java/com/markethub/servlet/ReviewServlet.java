package com.markethub.servlet;

import com.markethub.dao.ReviewDao;
import com.markethub.model.Review;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class ReviewServlet extends JsonServletSupport {
    private final ReviewDao reviewDao = new ReviewDao();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            String productId = req.getParameter("productId");
            if (productId == null || productId.isBlank()) {
                sendError(res, HttpServletResponse.SC_BAD_REQUEST, "productId query parameter required");
                return;
            }
            sendJson(res, reviewDao.findByProductId(productId));
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            Review review = readBody(req, Review.class);
            if (review.getProductId() == null || review.getComment() == null) {
                sendError(res, HttpServletResponse.SC_BAD_REQUEST, "productId and comment are required");
                return;
            }
            ReviewDao.ReviewSubmissionResult result = reviewDao.createAndRecalculate(review);
            sendJson(res, HttpServletResponse.SC_CREATED, Map.of(
                    "id", result.review().getId(),
                    "review", result.review(),
                    "avgRating", result.avgRating(),
                    "reviewsCount", result.reviewsCount()
            ));
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }
}
