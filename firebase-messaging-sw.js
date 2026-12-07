importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

// firebase-messaging-sw.js
firebase.initializeApp({
  apiKey: "AIzaSyD_PN3lpBI6_BkSKi2fMN5C_Bi5GZRmiV8",
  authDomain: "invisibles-showroom.firebaseapp.com",
  projectId: "invisibles-showroom",
  messagingSenderId: "209745718393",
  appId: "1:209745718393:web:f315ed8143ce45b23f78a8"
});

firebase.messaging();
