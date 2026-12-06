import crypto from 'crypto';

export default async function handler(req, res) {
  const params = req.method === 'POST' ? (req.body || {}) : (req.query || {});
  const { amount, user_id, payer_email } = params;

  if (!user_id) {
    return res.status(400).json({ status: 'error', error: "Missing user_id" });
  }

  const parsedAmount = parseInt(amount || 100, 10);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ status: 'error', error: 'Invalid amount. Whole numbers only.' });
  }

  try {
    const merchant_id = "35045";
    const secure_key = "g0a8Hj9MrSt8OnsufhyXQgTR1jzV5avH";
    const order_id = "RH_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    const timestamp = Math.floor(Date.now() / 1000);
    
    const email = payer_email || "user@indotask.site";
    const domain = "https://indotask.site";
    const return_url = `${domain}/dashboard.html`;
    const callback_url = `${domain}/api/deposit-callback`;

    const signatureString = `${merchant_id}|${parsedAmount}|${order_id}|${email}|${timestamp}`;
    const signature = crypto.createHmac('sha256', secure_key).update(signatureString).digest('hex');

    const payload = {
      merchant_id,
      amount: parsedAmount,
      order_id,
      payer_email: email,
      return_url,
      callback_url,
      timestamp,
      signature
    };

    console.log("Sending payload to PaySMM:", payload);

    const response = await fetch("https://app.paysmm.io/api/transaction", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const responseText = await response.text();
    console.log("PaySMM Raw Response:", responseText);

    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      return res.status(500).json({ status: 'error', error: "Invalid JSON from PaySMM", raw: responseText });
    }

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
    console.error("Fetch Failed Detail:", err);
    return res.status(500).json({ status: 'error', error: "Fetch failed: " + err.message });
  }
}
  
