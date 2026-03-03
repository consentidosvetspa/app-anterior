// cargar_precios.js
// Script para subir los documentos de "precios" a Firestore.
// Usa setDoc(doc(db, "precios", docId), data) -> idempotente.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// --- REEMPLAZA por tu firebaseConfig si usas otro archivo. ---
// Estos valores son los que compartiste en firebase.js del proyecto Consentidos.
const firebaseConfig = {
  apiKey: "AIzaSyDHqybJMbPH63zxKsr7SuH0s1uNJbjOjlc",
  authDomain: "consentidos-vetspa.firebaseapp.com",
  projectId: "consentidos-vetspa",
  storageBucket: "consentidos-vetspa.firebasestorage.app",
  messagingSenderId: "960174065757",
  appId: "1:960174065757:web:d5bb0a623602ce550965b4"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// --- ESTRUCTURA DE PRECIOS basada en los datos que proporcionaste ---
// Cada clave del objeto será el ID del documento en la colección "precios".
const precios = {
  "miniatura_pelo_corto": {
    tipo: "Miniatura pelo corto",
    razas: ["Pinsher", "Chihuahua"],
    servicios: {
      "Tradicional": 30000,
      "Plus": 35000,
      "Combo peluditos": 16000,
      "Combo consentidos": 12000,
      "Combo consentidos": 12000
    }
  },
  "miniatura_pelo_largo": {
    tipo: "Miniatura pelo largo",
    razas: ["Yorkie" , "Pomerania", "Schnauzer", "Pekines"],
    servicios: {
      "Tradicional": 33000,
      "Plus": 38000,
      "Tradicional + maquina": 38000,
      "Plus + maquina": 43000,
      "Tradicional tijera": 43000,
      "Plus + tijera": 48000,
      "Combo peluditos": 20000,
      "Combo consentidos": 12000,
      "Nudos simple": 15000,
      "Nudo complejo": 30000
      
    }
  },
  "pequenos_pelo_corto": {
    tipo: "Pequeños pelo corto",
    razas: ["Jack Rusell", "Bull Dog Frances", "Pug", "Salchicha"],
    servicios: {
      "Tradicional": 40000,
      "Plus": 45000,
      "Combo peluditos": 21000,
      "Combo consentidos": 12000
    }
  },
  "pequenos_pelo_largo": {
    tipo: "Pequeños pelo largo",
    razas: ["Poodle", "Yorkie", "Pomerania", "Shitzu", "Schnauzer"],
    servicios: {
      "Tradicional": 41000,
      "Plus": 46000,
      "Tradicional + maquina": 46000,
      "Plus + maquina": 51000,
      "Tradicional tijera": 51000,
      "Plus + tijera": 56000,
      "Combo peluditos": 24000,
      "Combo consentidos": 12000,
      "Nudos simple": 15000,
      "Nudo complejo": 30000
      
    }
  },
  "mediano_pelo_corto": {
    tipo: "Mediano pelo corto",
    razas: ["Beagle", "Bull Dog Ingles", "Basehund", "Sharpei"],
    servicios: {
      "Tradicional": 44000,
      "Plus": 49000,
      "Combo peluditos": 23000,
      "Combo consentidos": 14000
    }
  },
  "mediano_pelo_largo": {
    tipo: "Mediano pelo Largo",
    razas: ["Cocker", "Pastor Shetland"],
    servicios: {
      "Tradicional": 48000,
      "Plus": 53000,
      "Tradicional + maquina": 53000,
      "Plus + maquina": 58000,
      "Tradicional tijera": 58000,
      "Plus + tijera": 63000,
      "Combo peluditos": 27500,
      "Combo consentidos": 14000,
      "Nudos simple": 15000,
      "Nudo complejo": 30000
      
    }
  },
  "grande_pelo_corto": {
    tipo: "Grande pelo corto",
    razas: ["Doberman", "Pitbull", "Dalmata", "Boxer", "Pastor Belga"],
    servicios: {
      "Tradicional": 53000,
      "Plus": 58000,
      "Combo peluditos": 27500,
      "Combo consentidos": 16000
    }
  },
  "grande_pelo_medio": {
    tipo: "Grande pelo medio",
    razas: ["Labrador"],
    servicios: {
      "Tradicional": 63000,
      "Plus": 68000,
      "Combo peluditos": 30000,
      "Nudos simple": 15000,
      "Nudo complejo": 30000,
      "Combo consentidos": 16000
    }
  },
  "grande_pelo_largo": {
    tipo: "Grande pelo largo",
    razas: ["Golden", "Samoyedo", "Husky", "Pastores"],
    servicios: {
      "Tradicional": 69000,
      "Plus": 74000,
      "Combo peluditos": 32000,
      "Combo consentidos": 16000,
      "Nudos simple": 15000,
      "Nudo complejo": 30000,
      
    }
  },
  
  "extra_grande": {
    tipo: "Extra grande",
    razas: ["Husky", "Samoyedo", "Pastores", "Alaska Malamute", "Afgano"],
    servicios: {
      "Tradicional": 76000,
      "Plus": 81000,
      "Combo peluditos": 38500, 
      "Combo consentidos": 16000,
      "Nudos simple": 15000,
      "Nudo complejo": 30000
     
    }
  },
  "gigante_pelo_corto": {
    tipo: "Gigante pelo corto",
    razas: ["Gran Danes"],
    servicios: {
      "Tradicional": 65000,
      "Plus": 70000,
      "Combo peluditos": 30000,
      "Combo consentidos": 16000
    }
  },
  "gigante_pelo_largo": {
    tipo: "Gigante pelo largo",
    razas: ["Bernes de la montaña", "Pastor ovejero", "San Bernardo"],
    servicios: {
      "Tradicional": 79000,
      "Plus": 84000,
      "Combo peluditos": 40000,
      "Combo consentidos": 16000,
      "Nudos simple": 15000,
      "Nudo complejo": 30000
      
    }
  },
  "gigante_pelo_corto": {
    tipo: "gigante pelo corto",
    razas: ["Gran Danes"],
    servicios: {
      "Tradicional": 65000,
      "Plus": 70000,
      "Combo peluditos / michis": 30000,
      "Combo consentidos": 16000
    }
  },
  "gato_pelo_corto": {
    tipo: "Gato pelo corto",
    razas: ["Siames", "Bombay", "Azul ruso", "Mestizo"],
    servicios: {
      "Tradicional": 38000,
      "Plus": 43000,
      "Tradicional + maquina": 43000,
      "Plus + maquina": 48000,
      "Combo michis": 19000,
      "Combo consentidos": 12000
    }
  },
  "gato_pelo_largo": {
    tipo: "Gato pelo Largo",
    razas: ["Persa", "Himalayo", "Siberiano", "Angora"],
    servicios: {
      "Tradicional": 48000,
      "Plus": 53000,
      "Tradicional + maquina": 53000,
      "Plus + maquina": 58000,
      "Combo michis": 24000, 
      "Combo consentidos": 12000,
      "Nudos simple": 15000,
      "Nudo complejo": 30000
     
    }
  }
};

async function subirPrecios() {
  try {
    const keys = Object.keys(precios);
    for (const key of keys) {
      const data = precios[key];
      // Guarda el documento con ID = key en la colección "precios"
      await setDoc(doc(db, "precios", key), data);
      console.log(`Subido: ${key}`);
    }
    alert("✅ Precios cargados correctamente en la colección 'precios'.");
  } catch (err) {
    console.error("Error al subir precios:", err);
    alert("❌ Error al subir precios. Revisa la consola.");
  }
}

subirPrecios();
