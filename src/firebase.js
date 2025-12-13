import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

// Configuración de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyCg3Kp-g6ODssv75cfwiXgpojoCwuqY1Yc",
  authDomain: "web-intercambio.firebaseapp.com",
  projectId: "web-intercambio",
  storageBucket: "web-intercambio.firebasestorage.app",
  messagingSenderId: "793877763438",
  appId: "1:793877763438:web:38073c31624a70510e1d7f"
}

// Inicializar Firebase
const app = initializeApp(firebaseConfig)

// Inicializar Firestore
export const db = getFirestore(app)

export default app
