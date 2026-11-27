package com.markethub.servlet;

import com.markethub.service.GeminiAssistantService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.Map;

public class ChatServlet extends JsonServletSupport {
    private final GeminiAssistantService assistantService = new GeminiAssistantService();

    @Override
    @SuppressWarnings("unchecked")
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        Map<String, Object> body = readBody(req, Map.class);
        String message = body != null && body.get("message") != null
                ? String.valueOf(body.get("message"))
                : "";
        sendJson(res, assistantService.answerQuery(message));
    }
}
