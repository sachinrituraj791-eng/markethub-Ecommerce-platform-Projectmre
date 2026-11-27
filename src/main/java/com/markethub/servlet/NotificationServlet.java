package com.markethub.servlet;

import com.markethub.dao.NotificationDao;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class NotificationServlet extends JsonServletSupport {
    private final NotificationDao notificationDao = new NotificationDao();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            sendJson(res, notificationDao.findByRecipient(req.getParameter("recipientId")));
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse res) throws IOException {
        try {
            String id = extractPathId(req);
            String recipientId = req.getParameter("recipientId");
            notificationDao.markAsRead(id, recipientId);
            sendJson(res, Map.of("updated", true));
        } catch (SQLException ex) {
            sendError(res, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, ex.getMessage());
        }
    }
}
