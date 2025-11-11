import express from 'express';
import Stripe from 'stripe';
import dotenv from 'dotenv';
import cors from 'cors';
import bodyParser from 'body-parser';
import nodemailer from 'nodemailer';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

dotenv.config();
const app = express();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_YOUR_SECRET', { apiVersion: '2022-11-15' });

app.use(cors());
app.use(express.json());

// Ensure data folder exists
const DATA_DIR = path.resolve('./data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// Open (or create) SQLite DB
const dbPath = path.join(DATA_DIR, 'nightmarefu3l.db');
const db = new Database(dbPath);

// Create orders table if not exists
db.prepare(`CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  stripe_session_id TEXT NOT NULL,
  customer_email TEXT,
  customer_name TEXT,
  items TEXT NOT NULL,
  total REAL NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);`).run();

// Create checkout session, save cart in metadata
app.post('/create-checkout-session', async (req, res) => {
  const { products } = req.body;
  try {
    const lineItems = products.map((p) => ({
      price_data: {
        currency: 'usd',
        product_data: { name: p.name, images: [p.img || ''] },
        unit_amount: Math.round((p.price || 0) * 100),
      },
      quantity: p.qty || p.quantity || 1,
    }));

    const metadata = { items: JSON.stringify(products) };

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      metadata,
      success_url: process.env.SUCCESS_URL || 'http://localhost:3000/success',
      cancel_url: process.env.CANCEL_URL || 'http://localhost:3000/cancel',
    });

    res.json({ id: session.id });
  } catch (err) {
    console.error('create-checkout-session error', err);
    res.status(500).json({ error: err.message });
  }
});

// Nodemailer (Gmail)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

function generateOrderEmail({ name, orderId, items, total, logoUrl }) {
  const itemsHtml = items
    .map((it) => `
      <tr>
        <td style="padding:8px 0;">${it.name} x${it.qty}</td>
        <td style="padding:8px 0;text-align:right;">$${(it.price * it.qty).toFixed(2)}</td>
      </tr>`)
    .join('\n');

  return `
  <html>
  <body style="background:#0b0b0b;color:#e6e6e6;font-family:Arial,Helvetica,sans-serif;margin:0;padding:0;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
      <tr>
        <td align="center" style="padding:30px 12px;">
          <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="background:#0f1724;border-radius:12px;padding:24px;">
            <tr>
              <td style="display:flex;align-items:center;gap:12px;">
                <img src="${logoUrl}" alt="Nightmare Fu3l" width="64" style="border-radius:8px;object-fit:cover;" />
                <div>
                  <h1 style="margin:0;font-size:20px;color:#fff;">Nightmare Fu3l</h1>
                  <div style="color:#ff6b6b;font-size:12px;margin-top:4px;">Order Confirmation</div>
                </div>
              </td>
            </tr>

            <tr><td style="padding-top:18px;"></td></tr>

            <tr>
              <td>
                <p style="color:#cbd5e1;margin:0 0 12px 0;">Thanks for your order${name ? ', ' + name : ''}! Your order <strong>#${orderId}</strong> is confirmed. Below is a summary.</p>
              </td>
            </tr>

            <tr>
              <td>
                <table width="100%" style="border-top:1px solid rgba(255,255,255,0.04);margin-top:12px;padding-top:12px;">
                  ${itemsHtml}
                  <tr>
                    <td style="padding-top:12px;font-weight:bold;">Total</td>
                    <td style="padding-top:12px;text-align:right;font-weight:bold;">$${total.toFixed(2)}</td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding-top:18px;">
                <p style="margin:0;color:#9ca3af;font-size:13px;">We’ll email you again when your order ships. Thank you for supporting small drops.</p>
              </td>
            </tr>

            <tr>
              <td style="padding-top:18px;text-align:center;color:#6b7280;font-size:12px;">© ${new Date().getFullYear()} Nightmare Fu3l</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>
  `;
}

// Webhook (raw body)
app.post('/webhook', bodyParser.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const customerEmail = (session.customer_details && session.customer_details.email) || session.customer_email || null;
    const customerName = session.customer_details && session.customer_details.name;
    const orderId = session.id;
    const total = (session.amount_total || 0) / 100;

    let items = [];
    try {
      if (session.metadata && session.metadata.items) {
        items = JSON.parse(session.metadata.items);
      }
    } catch (e) {
      console.warn('Failed to parse metadata items', e.message);
    }

    if (!items || items.length === 0) items = [{ name: 'Nightmare Fu3l order', qty: 1, price: total }];

    // Save order to SQLite
    try {
      const stmt = db.prepare('INSERT INTO orders (stripe_session_id, customer_email, customer_name, items, total) VALUES (?, ?, ?, ?, ?)');
      const result = stmt.run(orderId, customerEmail, customerName, JSON.stringify(items), total);
      console.log('Saved order id', result.lastInsertRowid);
    } catch (dbErr) {
      console.error('Failed to save order to DB', dbErr);
    }

    // Send confirmation email
    if (customerEmail) {
      const logoUrl = process.env.LOGO_URL || 'https://nightmarefu3l.vercel.app/logo.png';
      const html = generateOrderEmail({ name: customerName, orderId, items, total, logoUrl });
      const mailOptions = {
        from: `Nightmare Fu3l <${process.env.EMAIL_USER}>`,
        to: customerEmail,
        subject: `Your Nightmare Fu3l order ${orderId} — confirmed`,
        html,
      };
      try {
        await transporter.sendMail(mailOptions);
        console.log('Confirmation email sent to', customerEmail);
      } catch (mailErr) {
        console.error('Failed to send confirmation email', mailErr);
      }
    } else {
      console.warn('No customer email available on session — skipping email.');
    }
  }

  res.json({ received: true });
});

// Admin: list orders (protected by ADMIN_KEY)
app.get('/admin/orders', (req, res) => {
  const key = req.headers['x-admin-key'] || req.query.key;
  if (!key || key !== process.env.ADMIN_KEY) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const rows = db.prepare('SELECT id, stripe_session_id, customer_email, customer_name, items, total, created_at FROM orders ORDER BY created_at DESC LIMIT 200').all();
    res.json({ orders: rows });
  } catch (err) {
    console.error('admin orders err', err);
    res.status(500).json({ error: err.message });
  }
});

const port = process.env.PORT || 4242;
app.listen(port, () => console.log(`Server running on port ${port}`));
