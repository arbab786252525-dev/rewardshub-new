import crypto from 'crypto';
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// Initialize Firebase Admin SDK if not already initialized
if (!getApps().length) {
  initializeApp({
    projectId: "rewards-hub-f185a"
  });
}

const db = getFirestore();

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).send('Method not allowed');
  }

  try {
    const { merchant_id, order_id, flow_id, amount, payment_status, timestamp, signature, note } = req.body;
    const secure_key = "g0a8Hj9MrSt8OnsufhyXQgTR1jzV5avH";

    // Callback Signature String format: merchant_id|order_id|flow_id|amount|payment_status|timestamp
    const signatureString = `${merchant_id}|${order_id}|${flow_id}|${amount}|${payment_status}|${timestamp}`;
    const expectedSignature = crypto.createHmac('sha256', secure_key).update(signatureString).digest('hex');

    // Verify Signature using timing-safe comparison
    const sigBuffer = Buffer.from(signature || '', 'utf8');
    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

    if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
      return res.status(403).send("Invalid signature");
    }

    if (payment_status === "paid") {
      // Find user or transaction in Firestore and update activation status
      // You can map orders or query users collection where pending order matches
      const usersRef = db.collection('users');
      const snapshot = await usersRef.where('pendingOrderId', '==', order_id).get();

      if (!snapshot.empty) {
        const userDoc = snapshot.docs[0];
        await userDoc.ref.update({
          isActivated: true,
          balance: db.FieldValue ? db.FieldValue.increment(250) : 250, // bonus or credit if needed
          updatedAt: Date.now()
        });
      }
    }

    return res.status(200).send("success");

  } catch (err) {
    console.error("Callback Error:", err);
    return res.status(500).send("Internal Server Error");
  }
}
  
