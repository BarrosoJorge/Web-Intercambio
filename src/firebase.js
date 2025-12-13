import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

// Configuración de Firebase
// ⚠️ IMPORTANTE: Reemplaza estos valores con los de tu proyecto Firebase
const firebaseConfig = {
  apiKey: "AIzaSyD8k1234567890abcdefghijklmnopqrstu",
  authDomain: "intercambio-regalos.firebaseapp.com",
  projectId: "intercambio-regalos",
  storageBucket: "intercambio-regalos.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef1234567890"
}

// Inicializar Firebase
const app = initializeApp(firebaseConfig)

// Inicializar Firestore
export const db = getFirestore(app)

export default app
