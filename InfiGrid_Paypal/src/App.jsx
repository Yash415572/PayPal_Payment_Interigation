// src/App.jsx
import React, { useState } from "react";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";

function App() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    number: "",
    amount: "", 
  });

  const [status, setStatus] = useState("");

  // it will take the client id from .env file
  const PAYPAL_CLIENT_ID = import.meta.env.VITE_PAYPAL_CLIENT_ID || "AczLocSPnJzJvd5bBlVEg4lB5pKYbhijLwdfeRukom7F-W4XOKYxpkT2y_Losofnfv8RhkXgqdYAGXNB";

  const createOrderOnServer = async (data) => {
    // call backend to create order. Backend should will be saved
    const res = await fetch("/api/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.json();
  };

  const captureOrderOnServer = async (orderId, formData) => {
    const res = await fetch("/api/capture-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, formData }),
    });
    return res.json();
  };

  return (
    <div style={{ maxWidth: 600, margin: "2rem auto", fontFamily: "sans-serif" }}>
      <h2>Payment Form (PayPal)</h2>
      <label>
        Name<br />
        <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
      </label>
      <br />
      <label>
        Email<br />
        <input value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
      </label>
      <br />
      <label>
        Phone Number<br />
        <input value={form.number} onChange={e => setForm({...form, number: e.target.value})} />
      </label>
      <br />
      <label>
        Amount (USD)<br />
        <input value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} />
      </label>
      <br /><br />

      <PayPalScriptProvider options={{ "client-id": PAYPAL_CLIENT_ID, currency: "USD" }}>
        <PayPalButtons
          style={{ layout: "vertical" }}
          createOrder={async (_, actions) => {
            setStatus("Creating order...");
            const { id } = await createOrderOnServer({ amount: form.amount });
            setStatus("Order created. Waiting for approval...");
            return id; // it will jumb to the paypal for the approval
          }}
          onApprove={async (data, actions) => {
            setStatus("Capturing payment...");
            const result = await captureOrderOnServer(data.orderID, form);
            if (result.success) {
              setStatus("Payment captured and form saved!");
            } else {
              setStatus("Payment captured but save failed: " + result.error);
            }
          }}
          onError={(err) => {
            console.error(err);
            setStatus("Error: " + (err.message || "unknown"));
          }}
        />
      </PayPalScriptProvider>

      <p>Status: {status}</p>
    </div>
  );
}

export default App;
