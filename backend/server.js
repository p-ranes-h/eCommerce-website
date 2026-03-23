const path = require("path");
const express = require("express");
const nodemailer = require("nodemailer");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Allow local development when frontend and backend run on different ports.
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PROJECT_ROOT = path.join(__dirname, "..");
app.use(express.static(PROJECT_ROOT));

// API: send order email (backend-side).
app.post("/api/send-order-email", async (req, res) => {
  try {
    const payload = req.body || {};
    const toEmail = process.env.ORDER_TO_EMAIL || "pranesh9944@gmail.com";

    const billing = payload.billing || {};
    const products = Array.isArray(payload.products) ? payload.products : [];
    const total = typeof payload.total === "number" ? payload.total : 0;
    const currency = payload.currency || "INR";
    const payment = payload.payment || "";
    const createdAt = payload.createdAt || new Date().toISOString();

    const subject = `New Order (User-Tracking Module) - ${billing.fullName || "Customer"}`;

    const productLines = products
      .map((p) => {
        const name = p.name || "Unknown item";
        const qty = typeof p.qty === "number" ? p.qty : 0;
        const price = typeof p.price === "number" ? p.price : 0;
        const lineTotal =
          typeof p.lineTotal === "number" ? p.lineTotal : price * qty;
        return `- ${name}\n  Qty: ${qty}\n  Price: ${price} ${currency}\n  Line total: ${lineTotal} ${currency}`;
      })
      .join("\n\n");

    const body = `New checkout submission\nCreated at: ${createdAt}\n\nCustomer details:\n- Full name: ${
      billing.fullName || ""
    }\n- Email: ${billing.email || ""}\n- Phone: ${billing.phone || ""}\n- Address: ${
      billing.address || ""
    }, ${billing.city || ""}, ${billing.zip || ""}, ${billing.country || ""}\n- Notes: ${
      billing.notes || "(none)"
    }\n- Payment method: ${payment || "(not selected)"}\n\nProducts:\n${productLines || "(empty)"}\n\nOrder total: ${total} ${currency}\n`;

    const missing = [];
    if (!process.env.SMTP_HOST) missing.push("SMTP_HOST");
    if (!process.env.SMTP_USER) missing.push("SMTP_USER");
    if (!process.env.SMTP_PASS) missing.push("SMTP_PASS");
    if (!process.env.SMTP_FROM) missing.push("SMTP_FROM");

    if (missing.length) {
      return res.status(500).json({
        ok: false,
        error:
          "Missing SMTP configuration: " +
          missing.join(", ") +
          ". Create backend/.env from backend/.env.example and fill the values.",
      });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: String(process.env.SMTP_SECURE || "false") === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: toEmail,
      replyTo: billing.email || undefined,
      subject,
      text: body,
    };

    const info = await transporter.sendMail(mailOptions);

    return res.status(200).json({
      ok: true,
      messageId: info && info.messageId ? info.messageId : null,
    });
  } catch (err) {
    console.error("Failed to send order email:", err);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Health check
app.get("/api/health", (req, res) => res.json({ ok: true }));

const PORT = Number(process.env.PORT || 8765);
app.listen(PORT, () => {
  console.log(`User-Tracking backend listening on http://localhost:${PORT}`);
});

