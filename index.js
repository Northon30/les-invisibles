const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const { randomInt } = require("crypto");

admin.initializeApp();

const ORGA_EMAIL = "northon@invisibles.app";

// Réinitialise le code secret d'un participant (réservé à l'organisateur)
exports.resetCode = onCall(async req => {
  if (!req.auth || req.auth.token.email !== ORGA_EMAIL) {
    throw new HttpsError("permission-denied", "Réservé à l'organisateur");
  }
  const uid = req.data && req.data.uid;
  if (typeof uid !== "string" || !uid) {
    throw new HttpsError("invalid-argument", "Participant manquant");
  }
  if (uid === req.auth.uid) {
    throw new HttpsError("failed-precondition", "Change ton propre code depuis Plus");
  }
  const code = String(randomInt(100000, 1000000));
  await admin.auth().updateUser(uid, { password: code });
  await admin.firestore().doc(`users/${uid}`).set({ codeTemp: true }, { merge: true });
  return { code };
});
