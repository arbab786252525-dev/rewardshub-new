import express from 'express';
import crypto from 'crypto';
import https from 'https';
import cors from 'cors';

const app = express();
app.use(express.json());
app.use(cors()); // CORS allow kar rahe hain taake frontend se request aa sake

app.post('/api/deposit', (req, res) => {
  const { amount, user_id, payer_email } = req.body || req.query;

  if (!user_id) {
    return res.status(400).json({ status: 'error', error: "Missing user_id" });
  }

  const parsedAmount = parseInt(amount || 100, 10);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ status: 'error', error: 'Invalid amount.' });
  }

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

  const payload = JSON.stringify({
    merchant_id,
    amount: parsedAmount,
    order_id,
    payer_email: email,
    return_url,
    callback_url,
    timestamp,
    signature
  });

  const options = {
    hostname: 'app.paysmm.io',
    port: 443,
    path: '/api/transaction',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload),
      'Accept': 'application/json'
    }
  };

  const apiReq = https.request(options, (apiRes) => {
    let data = '';
    apiRes.on('data', (chunk) => { data += chunk; });
    apiRes.on('end', () => {
      try {
        const parsedData = JSON.parse(data);
        if (parsedData.status === "success") {
          return res.status(200).json({
            status: "success",
            payment_url: parsedData.payment_url,
            flow_id: parsedData.flow_id,
            order_id: order_id
          });
        } else {
          return res.status(400).json({ status: "error", error: parsedData.message || "Failed" });
        }
      } catch (e) {
        return res.status(500).json({ status: 'error', error: "Invalid JSON from PaySMM" });
      }
    });
  });

  apiReq.on('error', (err) => {
    return res.status(500).json({ status: 'error', error: err.message });
  });

  apiReq.write(payload);
  apiReq.end();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
    
