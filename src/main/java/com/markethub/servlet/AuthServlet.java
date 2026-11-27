package com.markethub.servlet;

import com.markethub.dao.UserDao;
import com.markethub.model.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class AuthServlet extends JsonServletSupport {
    private final UserDao userDao = new UserDao();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        HttpSession session = req.getSession(false);
        User current = session != null ? (User) session.getAttribute("user") : null;
        if (current == null) {
            sendJson(res, Map.of("authenticated", false));
            return;
        }
        sendJson(res, Map.of("authenticated", true, "user", current));
    }

    @Override
    @SuppressWarnings("unchecked")
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();
        try {
            if ("/logout".equalsIgnoreCase(path)) {
                HttpSession session = req.getSession(false);
                if (session != null) session.invalidate();
                sendJson(res, Map.of("loggedOut", true));
                return;
            }

            Map<String, Object> body = readBody(req, Map.class);
            if ("/switch-role".equalsIgnoreCase(path)) {
                String role = body.get("role") != null ? String.valueOf(body.get("role")) : "buyer";
                User user = userDao.findFirstByRole(role);
                if (user == null) {
                    user = new User("demo_" + role, "Demo " + role, role + "@markethub.in", role, "active");
                }
                req.getSession(true).setAttribute("user", user);
                sendJson(res, Map.of("user", user));
                return;
            }

            if ("/register".equalsIgnoreCase(path)) {
                User newUser = GSON.fromJson(GSON.toJson(body), User.class);
                User created = userDao.create(newUser);
                req.getSession(true).setAttribute("user", created);
                sendJson(res, HttpServletResponse.SC_CREATED, Map.of("user", created));
                return;
            }

            // Default: /login
            String email = body.get("email") != null ? String.valueOf(body.get("email")).trim() : "";
            if (email.isEmpty()) {
                sendError(res, HttpServletResponse.SC_BAD_REQUEST, "Email is required");
                return;
            }
            User user = userDao.findByEmail(email);
            if (user == null) {
                user = new User();
                user.setEmail(email.toLowerCase());
                user.setName(email.split("@")[0]);
                user.setRole("buyer");
                user.setStatus("active");
                user = userDao.create(user);
            }
            req.getSession(true).setAttribute("user", user);
            sendJson(res, Map.of("user", user));
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }
}
