import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

dotenv.config();

const app = express();
app.use(express.json());

// storage file 
const DB_FILE = path.resolve("./server/data.json");
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify([]));

const PAYPAL_API = "https://api-m.sandbox.paypal.com"; 

async function getAccessToken() {
  const client = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;
  const auth = Buffer.from(`${client}:${secret}`).toString("base64");

  const res = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const data = await res.json();
  return data.access_token;
}

// create order
app.post("/api/create-order", async (req, res) => {
  try {
    const { amount } = req.body;
    const token = await getAccessToken();
    const orderRes = await fetch(`${PAYPAL_API}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{ amount: { currency_code: "USD", value: String(amount) } }],
      }),
    });
    const data = await orderRes.json();
    res.json({ id: data.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "create-order-failed" });
  }
});

// capture order and save form data
app.post("/api/capture-order", async (req, res) => {
  try {
    const { orderId, formData } = req.body;
    const token = await getAccessToken();

    // capture
    const capRes = await fetch(`${PAYPAL_API}/v2/checkout/orders/${orderId}/capture`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    });
    const capData = await capRes.json();

    if (capRes.status === 201 || capRes.ok) {
      // save form data (append to JSON file)
      const db = JSON.parse(fs.readFileSync(DB_FILE));
      db.push({ formData, capture: capData, createdAt: new Date().toISOString() });
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
      res.json({ success: true });
    } else {
      console.error("capture failed", capData);
      res.status(400).json({ success: false, error: capData });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// send the details to the frontend
app.use(express.static(path.resolve("../dist")));
app.get("*", (req, res) => res.sendFile(path.resolve("../dist/index.html")));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log("Server running on port", PORT));
