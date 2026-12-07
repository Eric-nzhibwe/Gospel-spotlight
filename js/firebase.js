// Gospel Spotlight 2027 – Firebase Initialisation
import { initializeApp }                          from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
import { getAuth }                                from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";
import { getFirestore }                           from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey:            "AIzaSyBtSdIUZp1L6gu7HDU26bLmT5Y1qKT9qLo",
  authDomain:        "gospel-spotlight.firebaseapp.com",
  projectId:         "gospel-spotlight",
  storageBucket:     "gospel-spotlight.firebasestorage.app",
  messagingSenderId: "1048899507025",
  appId:             "1:1048899507025:web:74572f02c2f5b0f4b9f970",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db   = getFirestore(app);
