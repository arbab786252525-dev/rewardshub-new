export default async function handler(req, res) {
  try {
    const { user_id, amount, secure_key, status } = req.query;

    const PAYSMM_SECURE_KEY = "g0a8Hj9MrSt8OnsufhyXQgTR1jzV5avH";
    const FIREBASE_API_KEY = "AIzaSyBoIGEBhBA3Kjdak2uMqBAkOzMztSVX68o";
    const PROJECT_ID = "rewards-hub-f185a";

    if (secure_key !== PAYSMM_SECURE_KEY) {
      return res.status(403).send('Unauthorized: Invalid Secure Key');
    }

    if (!user_id || !amount) {
      return res.status(400).send('Missing parameters');
    }

    const depositAmount = parseFloat(amount);
    const baseUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

    const userRes = await fetch(`${baseUrl}/users/${user_id}?key=${FIREBASE_API_KEY}`);
    
    if (!userRes.ok) {
      const errText = await userRes.text();
      return res.status(404).send(`User not found in database: ${errText}`);
    }

    const userData = await userRes.json();
    const currentBalance = parseFloat(userData.fields?.balance?.doubleValue || userData.fields?.balance?.integerValue || 0);
    const newBalance = currentBalance + depositAmount;

    const updateRes = await fetch(`${baseUrl}/users/${user_id}?updateMask.fieldPaths=isActivated&updateMask.fieldPaths=balance&key=${FIREBASE_API_KEY}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          isActivated: { booleanValue: true },
          balance: { doubleValue: newBalance }
        }
      })
    });

    if (!updateRes.ok) {
      return res.status(500).send('Failed to update user in database');
    }

    return res.status(200).send('Deposit Callback Processed Successfully');

  } catch (error) {
    console.error("Deposit Callback Error:", error);
    return res.status(500).send('Internal Server Error: ' + error.message);
  }
}
