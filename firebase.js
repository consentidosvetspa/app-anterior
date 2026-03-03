import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, getDocs, deleteDoc, doc, addDoc, updateDoc} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  
  apiKey: "AIzaSyDHqybJMbPH63zxKsr7SuH0s1uNJbjOjlc",
  authDomain: "consentidos-vetspa.firebaseapp.com",
  projectId: "consentidos-vetspa",
  storageBucket: "consentidos-vetspa.firebasestorage.app",
  messagingSenderId: "960174065757",
  appId: "1:960174065757:web:d5bb0a623602ce550965b4"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export { collection, getDocs, deleteDoc, doc, addDoc, updateDoc };
