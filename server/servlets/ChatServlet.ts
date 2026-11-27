import { HttpServlet, HttpServletRequest, HttpServletResponse } from './HttpServlet';
import { DatabaseManager } from '../jdbc/DatabaseManager';
import { GoogleGenAI } from '@google/genai';

export class ChatServlet extends HttpServlet {
  private ai: GoogleGenAI | null = null;

  constructor() {
    super();
    try {
      if (process.env.GEMINI_API_KEY) {
        this.ai = new GoogleGenAI();
      }
    } catch (e) {
      console.warn('GoogleGenAI initialization skipped or key missing:', e);
    }
  }

  protected async doPost(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const body = req.getBody();
    const message: string = (body.message || '').trim();
    const history: Array<{ role: 'user' | 'model'; parts: string }> = body.history || [];

    if (!message) {
      res.sendError(400, 'Message is required');
      return;
    }

    const conn = DatabaseManager.getInstance().getConnection();

    // 1. Gather context from JDBC database
    // Top products
    let sampleProducts: any[] = [];
    try {
      const prodStmt = conn.prepareStatement('SELECT id, name, category, price, discount, rating, stock FROM products WHERE status = "approved" LIMIT 15');
      sampleProducts = prodStmt.executeQuery();
    } catch {}

    // Recent orders
    let recentOrders: any[] = [];
    try {
      const orderStmt = conn.prepareStatement('SELECT id, buyer_name, total, status, estimated_delivery, created_at FROM orders ORDER BY created_at DESC LIMIT 5');
      recentOrders = orderStmt.executeQuery();
    } catch {}

    // Try Gemini API first if configured
    if (this.ai || process.env.GEMINI_API_KEY) {
      try {
        if (!this.ai) {
          this.ai = new GoogleGenAI();
        }

        const contextInfo = `
Current MarketHub Store Context:
- Available Catalog Sample: ${JSON.stringify(sampleProducts)}
- Recent Demo Orders in Database: ${JSON.stringify(recentOrders)}
- Active Coupons: WELCOME50 (Flat ₹50 off), SAVE10 (10% off), FESTIVE20 (20% off above ₹2,000)
- Return Policy: 7-day hassle-free doorstep returns, 100% money-back guarantee to UPI or Card.
- Shipping: Free delivery across India on orders above ₹1,500. Standard shipping ₹99.
- Payment Methods: Instant UPI (Google Pay, PhonePe, Paytm, BHIM with QR Code), Credit/Debit Card (Visa, MasterCard, RuPay), Net Banking (All major Indian banks), Cash on Delivery (COD).
- Support Languages: Both Hindi (हिंदी) and English.
`;

        const systemPrompt = `You are the MarketHub AI Shopping Assistant ("सहायक"), an expert, polite, and helpful assistant for MarketHub online shopping.
Answer the user's questions accurately in the language they used (Hindi or English).
${contextInfo}
Be concise, formatting with bullet points and bold product names or order IDs where appropriate.`;

        const geminiPromise = this.ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: message,
          config: {
            systemInstruction: systemPrompt,
          },
        });

        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Gemini API timeout')), 3500)
        );

        const response: any = await Promise.race([geminiPromise, timeoutPromise]);

        const reply = response.text || 'I am here to help you browse products, track orders, or answer questions about payments and returns!';
        res.sendJson({
          reply,
          source: 'gemini-3.8-flash',
          timestamp: new Date().toISOString(),
        });
        return;
      } catch (err: any) {
        console.warn('Gemini generateContent failed, falling back to local assistant:', err.message);
      }
    }

    // 2. Fallback smart intent-based assistant
    const lower = message.toLowerCase();
    let reply = '';
    let suggestedProducts: any[] = [];

    if (lower.includes('order') || lower.includes('track') || lower.includes('ord-') || lower.includes('ऑर्डर')) {
      const match = message.match(/ORD-\d+/i);
      if (match) {
        const orderId = match[0].toUpperCase();
        const oStmt = conn.prepareStatement('SELECT * FROM orders WHERE UPPER(id) = ?');
        oStmt.setString(1, orderId);
        const rows = oStmt.executeQuery();
        if (rows.length > 0) {
          const ord = rows[0];
          reply = `📦 **Order Status for ${orderId}:**\n• Status: **${ord.status.toUpperCase()}**\n• Total: **₹${Number(ord.total).toLocaleString('en-IN')}**\n• Estimated Delivery: **${ord.estimated_delivery || '3-5 Business Days'}**\n• Payment: **${ord.payment_method?.toUpperCase()}**\n\nYour package is in transit with our logistics partner.`;
        } else {
          reply = `🔍 I could not find an order matching **${orderId}**. Please verify your Order ID or check your Order History in the top menu.`;
        }
      } else {
        reply = `📦 To track your order, please provide your **Order ID** (e.g. \`ORD-88291\`), or click on the **Orders** button in the top navigation bar to view full tracking timelines.`;
      }
    } else if (lower.includes('coupon') || lower.includes('discount') || lower.includes('offer') || lower.includes('promo') || lower.includes('छूट') || lower.includes('कूपन')) {
      reply = `🎉 **Current Active Discount Coupons:**\n• **WELCOME50** - Flat ₹50 off on first purchase (Min ₹499)\n• **SAVE10** - 10% instant discount across all categories\n• **FESTIVE20** - 20% off on premium orders above ₹2,000\n\nYou can apply any of these coupon codes directly at the Cart or Checkout drawer!`;
    } else if (lower.includes('return') || lower.includes('refund') || lower.includes('रिप्लेस') || lower.includes('वापसी')) {
      reply = `🔄 **MarketHub Return & Refund Policy:**\n• **7-Day Hassle-Free Returns** on all eligible fashion, electronics, and home items.\n• 100% money-back refund initiated instantly to your original payment method or UPI.\n• Reverse doorstep pickup is arranged free of charge by verified couriers.`;
    } else if (lower.includes('payment') || lower.includes('pay') || lower.includes('upi') || lower.includes('cod') || lower.includes('पेमेंट')) {
      reply = `💳 **Payment Options Available on MarketHub:**\n• **UPI & Dynamic QR:** Google Pay, PhonePe, Paytm, BHIM with instant zero-fee verification.\n• **Credit & Debit Cards:** Visa, MasterCard, RuPay with 256-bit encryption.\n• **Net Banking:** 50+ Indian banks including HDFC, SBI, ICICI, Axis.\n• **Cash on Delivery (COD):** Pay upon arrival at your doorstep.`;
    } else if (lower.includes('headphone') || lower.includes('earbud') || lower.includes('audio') || lower.includes('speaker')) {
      reply = `🎧 **Top Audio Gear Available:**\n• **Wireless Headphones** - ₹2,499 (38% OFF)\n• **Noise Cancelling Earbuds Pro** - ₹3,999 (43% OFF)\n• **Vintage Bluetooth Speaker** - ₹1,899 (37% OFF)\n\nAll audio products feature 1-year manufacturer warranty and verified authentic quality.`;
    } else if (lower.includes('book') || lower.includes('किताब')) {
      reply = `📚 **Recommended Books:**\n• **Atomic Habits by James Clear** - ₹399 (50% OFF)\n• **Java: The Complete Reference** - ₹899 (36% OFF)\n• **Sapiens: A Brief History of Humankind** - ₹449 (35% OFF)\n• **Designing Data-Intensive Applications** - ₹1,499 (34% OFF)`;
    } else if (lower.includes('hi') || lower.includes('hello') || lower.includes('नमस्ते') || lower.includes('hey')) {
      reply = `👋 **नमस्ते! Welcome to MarketHub Shopping Assistant.**\nHow can I help you today?\n\n• Browse deals & trending products\n• Track your orders (e.g. \`ORD-88291\`)\n• Get active discount coupon codes\n• Know return & payment policies`;
    } else {
      reply = `🛒 I am here to help you navigate MarketHub! You can ask me about:\n• **Product Recommendations** (e.g., "Show me wireless headphones" or "Best books")\n• **Order Tracking** (enter your Order ID)\n• **Available Coupons & Discounts**\n• **Payment Methods & 7-Day Returns**`;
    }

    res.sendJson({
      reply,
      source: 'markethub-assistant',
      timestamp: new Date().toISOString(),
    });
  }
}
