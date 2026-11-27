package com.markethub.servlet;

import com.google.gson.Gson;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.BufferedReader;
import java.io.IOException;
import java.util.Map;

public abstract class JsonServletSupport extends HttpServlet {
    protected static final Gson GSON = new Gson();

    protected <T> T readBody(HttpServletRequest req, Class<T> clazz) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = req.getReader()) {
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
        }
        String raw = sb.toString().trim();
        if (raw.isEmpty()) {
            return GSON.fromJson("{}", clazz);
        }
        return GSON.fromJson(raw, clazz);
    }

    protected void sendJson(HttpServletResponse res, Object payload) throws IOException {
        sendJson(res, HttpServletResponse.SC_OK, payload);
    }

    protected void sendJson(HttpServletResponse res, int status, Object payload) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json");
        res.setCharacterEncoding("UTF-8");
        res.getWriter().write(GSON.toJson(payload));
    }

    protected void sendError(HttpServletResponse res, int status, String message) throws IOException {
        sendJson(res, status, Map.of("error", message, "status", status));
    }

    protected String extractPathId(HttpServletRequest req) {
        String pathInfo = req.getPathInfo();
        if (pathInfo == null || "/".equals(pathInfo)) return null;
        String trimmed = pathInfo.startsWith("/") ? pathInfo.substring(1) : pathInfo;
        String[] parts = trimmed.split("/");
        return parts.length > 0 && !parts[0].isBlank() ? parts[0] : null;
    }
}
