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

// Supprime des comptes de connexion (Authentication), réservé à l'organisateur.
// { uid: "..." } pour un seul joueur, { tous: true } pour tout le monde sauf l'organisateur.
exports.supprimerComptes = onCall(async req => {
  if (!req.auth || req.auth.token.email !== ORGA_EMAIL) {
    throw new HttpsError("permission-denied", "Réservé à l'organisateur");
  }
  const moi = req.auth.uid;
  let uids = [];
  if (req.data && req.data.tous === true) {
    let page;
    do {
      const r = await admin.auth().listUsers(1000, page);
      uids.push(...r.users.map(u => u.uid));
      page = r.pageToken;
    } while (page);
  } else if (req.data && typeof req.data.uid === "string" && req.data.uid) {
    uids = [req.data.uid];
  } else {
    throw new HttpsError("invalid-argument", "Participant manquant");
  }
  uids = uids.filter(u => u !== moi);
  let supprimes = 0;
  for (let i = 0; i < uids.length; i += 1000) {
    const r = await admin.auth().deleteUsers(uids.slice(i, i + 1000));
    supprimes += r.successCount;
  }
  return { supprimes };
});