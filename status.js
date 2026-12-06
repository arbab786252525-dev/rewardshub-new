import crypto from 'crypto';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ status: 'error', message: 'Method not allowed' });
  }

  try {
    const { order_id } = req.body;
    if (!order_id) {
      return res.status(400).json({ status: 'error', message: 'Missing order_id' });
    }

    const merchant_id = "35045";
    const secure_key = "g0a8Hj9MrSt8OnsufhyXQgTR1jzV5avH";

    // Status API Signature String: merchant_id|order_id
    const signatureString = `${merchant_id}|${order_id}`;
    const signature = crypto.createHmac('sha256', secure_key).update(signatureString).digest('hex');

    const payload = {
      merchant_id,
      order_id,
      signature
    };

    const response = await fetch("https://app.paysmm.io/api/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    return res.status(200).json(data);

  } catch (err) {
    console.error("Status Check Error:", err);
    return res.status(500).json({ status: 'error', message: err.message });
  }
      }
    
