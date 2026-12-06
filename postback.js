export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).send('Method Not Allowed');
  }

  try {
    const { user_id, payout, offer_id = 'unknown', tx_id, secret } = req.query;
    const payoutUSD = parseFloat(payout || 0);

    const POSTBACK_SECRET = "meerabarbab";
    const FIREBASE_API_KEY = "AIzaSyBoIGEBhBA3Kjdak2uMqBAkOzMztSVX68o";
    const PROJECT_ID = "rewards-hub-f185a";

    if (secret !== POSTBACK_SECRET) {
      return res.status(403).send('Unauthorized: Invalid Secret Key');
    }

    if (!user_id || payoutUSD <= 0) {
      return res.status(400).send('Missing user_id or invalid payout amount');
    }

    const finalTxId = tx_id || `${user_id}_${offer_id}_${Date.now()}`;
    const baseUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

    const txCheck = await fetch(`${baseUrl}/transactions/${finalTxId}?key=${FIREBASE_API_KEY}`);
    if (txCheck.ok) {
      return res.status(200).send('Duplicate Transaction: Already processed');
    }

    const userRes = await fetch(`${baseUrl}/users/${user_id}?key=${FIREBASE_API_KEY}`);
    if (!userRes.ok) {
      return res.status(404).send('User not found in database');
    }

    const userData = await userRes.json();
    const currentCoins = parseInt(userData.fields?.coins?.integerValue || 0);
    const currentTotal = parseInt(userData.fields?.totalEarned?.integerValue || 0);

    const coinsToAdd = Math.round(payoutUSD * 500);
    const newCoins = currentCoins + coinsToAdd;
    const newTotal = currentTotal + coinsToAdd;

    await fetch(`${baseUrl}/users/${user_id}?updateMask.fieldPaths=coins&updateMask.fieldPaths=totalEarned&key=${FIREBASE_API_KEY}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          coins: { integerValue: newCoins },
          totalEarned: { integerValue: newTotal }
        }
      })
    });

    await fetch(`${baseUrl}/transactions?documentId=${finalTxId}&key=${FIREBASE_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          userId: { stringValue: user_id },
          offerId: { stringValue: offer_id },
          payoutUSD: { doubleValue: payoutUSD },
          coinsAdded: { integerValue: coinsToAdd }
        }
      })
    });

    return res.status(200).send(`Success: Added ${coinsToAdd} coins to user ${user_id}`);

  } catch (error) {
    console.error("Postback Error:", error);
    return res.status(500).send('Internal Server Error: ' + error.message);
  }
}
