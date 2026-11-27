package com.markethub.servlet;

import com.markethub.dao.UserDao;
import com.markethub.model.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class UserServlet extends JsonServletSupport {
    private final UserDao userDao = new UserDao();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            String id = extractPathId(req);
            if (id != null) {
                User user = userDao.findById(id);
                if (user == null) {
                    sendError(res, HttpServletResponse.SC_NOT_FOUND, "User not found: " + id);
                    return;
                }
                sendJson(res, user);
                return;
            }
            List<User> users = userDao.findAll(req.getParameter("role"), req.getParameter("status"));
            sendJson(res, users);
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            String id = extractPathId(req);
            if (id == null) {
                sendError(res, HttpServletResponse.SC_BAD_REQUEST, "User ID required");
                return;
            }
            User updates = readBody(req, User.class);
            User updated = userDao.update(id, updates);
            if (updated == null) {
                sendError(res, HttpServletResponse.SC_NOT_FOUND, "User not found: " + id);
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
                sendError(res, HttpServletResponse.SC_BAD_REQUEST, "User ID required");
                return;
            }
            boolean deleted = userDao.delete(id);
            sendJson(res, Map.of("deleted", deleted, "id", id));
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }
}
