import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAl01-3QsT6vA8rnXtQ-MpjnL6UOQEp8L4",
  authDomain: "moovy-00226.firebaseapp.com",
  projectId: "moovy-00226",
  storageBucket: "moovy-00226.firebasestorage.app",
  messagingSenderId: "233342943172",
  appId: "1:233342943172:android:f4020435cae794a6e66e91"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
