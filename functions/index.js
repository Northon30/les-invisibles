const { onDocumentCreated, onDocumentWritten } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

initializeApp();
const db = getFirestore();

const SITE_URL = "https://VOTRE_NOM.github.io/VOTRE_DEPOT/";
const REGION = "europe-west1";

async function pushToDocs(docs, { title, body, kind }) {
  const entries = docs.flatMap(d => (d.data().list || []).map(token => ({ token, ref: d.ref })));

  for (let i = 0; i < entries.length; i += 500) {
    const part = entries.slice(i, i + 500);
    const res = await getMessaging().sendEachForMulticast({
      tokens: part.map(e => e.token),
      notification: { title, body },
      data: { kind },
      webpush: { fcmOptions: { link: SITE_URL } }
    });

    await Promise.all(res.responses.flatMap((r, idx) =>
      !r.success && /not-registered|invalid-argument|invalid-registration/.test(r.error.code)
        ? [part[idx].ref.update({ list: FieldValue.arrayRemove(part[idx].token) })]
        : []));
  }
}

exports.nouveauMessage = onDocumentCreated(
  { document: "threads/{giver}/messages/{id}", region: REGION },
  async event => {
    const msg = event.data.data();
    const thread = await db.collection("threads").doc(event.params.giver).get();
    if (!thread.exists) return;

    const { giver, receiver } = thread.data();
    const versDonneur = msg.from === "receiver";
    let title = "🤫 Ton invisible t'a écrit";

    if (versDonneur) {
      const user = await db.collection("users").doc(receiver).get();
      title = `💬 ${user.exists ? user.data().name : "Ton protégé"} t'a répondu`;
    }

    const tokens = await db.collection("tokens").doc(versDonneur ? giver : receiver).get();
    if (!tokens.exists) return;

    await pushToDocs([tokens], { title, body: "Ouvre l'app pour lire le message 🎁", kind: "msg" });
  }
);

exports.devoilement = onDocumentWritten(
  { document: "config/event", region: REGION },
  async event => {
    const before = event.data.before.exists ? event.data.before.data() : {};
    const after = event.data.after.exists ? event.data.after.data() : {};
    if (before.revealOpen === true || after.revealOpen !== true) return;

    const all = await db.collection("tokens").get();
    await pushToDocs(all.docs, {
      title: "🎉 Le dévoilement est ouvert !",
      body: "Viens découvrir ton invisible.",
      kind: "reveal"
    });
  }
);

exports.annonce = onDocumentCreated(
  { document: "annonces/{id}", region: REGION },
  async event => {
    const all = await db.collection("tokens").get();
    await pushToDocs(all.docs, { title: "📣 Les Invisibles", body: event.data.data().text, kind: "annonce" });
  }
);
