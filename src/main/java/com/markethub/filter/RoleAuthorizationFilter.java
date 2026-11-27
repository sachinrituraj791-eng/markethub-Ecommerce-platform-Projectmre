package com.markethub.filter;

import com.markethub.model.User;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;

public class RoleAuthorizationFilter implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse res = (HttpServletResponse) response;

        String uri = req.getRequestURI();
        String method = req.getMethod().toUpperCase();
        HttpSession session = req.getSession(false);
        User currentUser = session != null ? (User) session.getAttribute("user") : null;

        if (uri.startsWith("/api/admin") || (uri.startsWith("/api/users") && "DELETE".equals(method))) {
            if (currentUser == null) {
                sendForbidden(res, 401, "HTTP 401 Unauthorized: Admin session required");
                return;
            }
            if (!"admin".equalsIgnoreCase(currentUser.getRole())) {
                sendForbidden(res, 403, "HTTP 403 Forbidden: Admin privileges required");
                return;
            }
        }

        if (uri.startsWith("/api/seller") || (uri.startsWith("/api/products") && ("POST".equals(method) || "DELETE".equals(method)))) {
            if (currentUser == null) {
                sendForbidden(res, 401, "HTTP 401 Unauthorized: Seller session required");
                return;
            }
            String role = currentUser.getRole();
            if (!"seller".equalsIgnoreCase(role) && !"admin".equalsIgnoreCase(role)) {
                sendForbidden(res, 403, "HTTP 403 Forbidden: Seller or Admin privileges required");
                return;
            }
        }

        chain.doFilter(request, response);
    }

    private void sendForbidden(HttpServletResponse res, int status, String message) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json");
        res.getWriter().write("{\"error\":\"" + message.replace("\"", "\\\"") + "\",\"status\":" + status + "}");
    }
}
