package com.markethub;

import com.markethub.payment.PaymentGatewayProcessor;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class PaymentGatewayProcessorTest {

    @Test
    void shouldApproveValidUpiPayment() {
        PaymentGatewayProcessor.PaymentReceipt receipt = PaymentGatewayProcessor.process(
                "upi", 1499.0, Map.of("vpa", "rahul@okhdfcbank")
        );
        assertTrue(receipt.success());
        assertEquals("paid", receipt.paymentStatus());
        assertTrue(receipt.transactionRef().startsWith("UPI_"));
    }

    @Test
    void shouldRejectInvalidUpiVpa() {
        PaymentGatewayProcessor.PaymentReceipt receipt = PaymentGatewayProcessor.process(
                "upi", 1499.0, Map.of("vpa", "invalid-vpa")
        );
        assertFalse(receipt.success());
        assertEquals("failed", receipt.paymentStatus());
    }

    @Test
    void shouldValidateCardUsingLuhnAlgorithm() {
        assertTrue(PaymentGatewayProcessor.passesLuhn("4532015112830366"));
        assertFalse(PaymentGatewayProcessor.passesLuhn("4532015112830367"));
    }

    @Test
    void shouldConfirmCashOnDelivery() {
        PaymentGatewayProcessor.PaymentReceipt receipt = PaymentGatewayProcessor.process("cod", 2499.0, Map.of());
        assertTrue(receipt.success());
        assertEquals("pending_delivery", receipt.paymentStatus());
        assertTrue(receipt.transactionRef().startsWith("COD_"));
    }
}
