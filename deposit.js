import crypto from 'crypto';

export default async function handler(req, res) {
  // Support both GET and POST requests from frontend
  const amount = req.method === 'POST' ? req.body?.amount : req.query?.amount;
  const user_id = req.method === 'POST' ? req.body?.user_id : req.query?.user_id;

  const parsedAmount = parseInt(amount || 100, 10);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ status: 'error', message: 'Invalid amount. Whole numbers only.' });
  }

  try {
    const merchant_id = "35045";
    const secure_key = "g0a8Hj9MrSt8OnsufhyXQgTR1jzV5avH";
    const order_id = "RH_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    const timestamp = Math.floor(Date.now() / 1000);
    
    // Fallback email agar user_id se fetch na ho paye
    const payer_email = req.query?.payer_email || req.body?.payer_email || "user@indotask.site";

    const domain = "https://indotask.site";
    const return_url = `${domain}/dashboard.html`;
    const callback_url = `${domain}/api/deposit-callback`;

    // PaySMM official signature string format: merchant_id|amount|order_id|payer_email|timestamp
    const signatureString = `${merchant_id}|${parsedAmount}|${order_id}|${payer_email}|${timestamp}`;
    const signature = crypto.createHmac('sha256', secure_key).update(signatureString).digest('hex');

    const payload = {
      merchant_id,
      amount: parsedAmount,
      order_id,
      payer_email,
      return_url,
      callback_url,
      timestamp,
      signature
    };

    const response = await fetch("https://app.paysmm.io/api/transaction", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (data.status === "success") {
      return res.status(200).json({
        status: "success",
        payment_url: data.payment_url,
        flow_id: data.flow_id,
        order_id: order_id
      });
    } else {
      return res.status(400).json({ status: "error", error: data.message || "Failed to create transaction" });
    }

  } catch (err) {
    console.error("Deposit Error:", err);
    return res.status(500).json({ status: 'error', error: err.message });
  }
}
  
