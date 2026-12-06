export default async function handler(req, res) {
  try {
    const { user_id, amount = "100" } = req.query;
    
    if (!user_id) {
      res.setHeader('Content-Type', 'application/json');
      return res.status(400).json({ error: 'Missing user_id' });
    }

    const PAYSMM_MERCHANT_ID = "35045";
    const PAYSMM_SECURE_KEY = "g0a8Hj9MrSt8OnsufhyXQgTR1jzV5avH";
    const orderId = `DEPOSIT_${user_id}_${Date.now()}`;
    
    const payload = {
      merchant_id: PAYSMM_MERCHANT_ID,
      secure_key: PAYSMM_SECURE_KEY,
      amount: amount,
      order_id: orderId,
      user_id: user_id,
      redirect_url: `https://indotask.site/payment-success?user_id=${user_id}`,
      callback_url: `https://indotask.site/api/deposit-callback`
    };

    const response = await fetch("https://paysmm.com/api/v1/pay", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    res.setHeader('Content-Type', 'application/json');
    return res.status(200).json(data);

  } catch (error) {
    console.error("Deposit Error:", error);
    res.setHeader('Content-Type', 'application/json');
    return res.status(500).json({ error: error.message });
  }
}
