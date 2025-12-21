import { db } from './firebase'
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  updateDoc,
  deleteDoc,
  Timestamp,
  onSnapshot
} from 'firebase/firestore'

// Crear un nuevo intercambio
export const createExchange = async (hostEmail, participants) => {
  try {
    const exchangeId = Math.random().toString(36).substring(2, 15)
    const timestamp = Timestamp.now()

    await setDoc(doc(db, 'exchanges', exchangeId), {
      id: exchangeId,
      hostEmail,
      participants,
      pairs: [], // {from, to}
      createdAt: timestamp,
      updatedAt: timestamp
    })

    return exchangeId
  } catch (error) {
    console.error('Error creando intercambio:', error)
    throw error
  }
}

// Obtener un intercambio por ID
export const getExchange = async (exchangeId) => {
  try {
    const docRef = doc(db, 'exchanges', exchangeId)
    const docSnap = await getDoc(docRef)

    if (docSnap.exists()) {
      return docSnap.data()
    } else {
      return null
    }
  } catch (error) {
    console.error('Error obteniendo intercambio:', error)
    throw error
  }
}

// Obtener todos los intercambios de un anfitrión
export const getHostExchanges = async (hostEmail) => {
  try {
    const q = query(collection(db, 'exchanges'), where('hostEmail', '==', hostEmail))
    const querySnapshot = await getDocs(q)

    const exchanges = []
    querySnapshot.forEach((doc) => {
      exchanges.push(doc.data())
    })

    return exchanges
  } catch (error) {
    console.error('Error obteniendo intercambios del anfitrión:', error)
    throw error
  }
}

// Agregar un emparejamiento
export const addPair = async (exchangeId, from, to) => {
  try {
    const docRef = doc(db, 'exchanges', exchangeId)
    const exchange = await getExchange(exchangeId)

    const updatedPairs = [...exchange.pairs, { from, to }]

    await updateDoc(docRef, {
      pairs: updatedPairs,
      updatedAt: Timestamp.now()
    })

    return updatedPairs
  } catch (error) {
    console.error('Error agregando emparejamiento:', error)
    throw error
  }
}

// Actualizar participantes
export const updateParticipants = async (exchangeId, participants) => {
  try {
    const docRef = doc(db, 'exchanges', exchangeId)

    await updateDoc(docRef, {
      participants,
      updatedAt: Timestamp.now()
    })
  } catch (error) {
    console.error('Error actualizando participantes:', error)
    throw error
  }
}

// Eliminar un intercambio
export const deleteExchange = async (exchangeId) => {
  try {
    await deleteDoc(doc(db, 'exchanges', exchangeId))
  } catch (error) {
    console.error('Error eliminando intercambio:', error)
    throw error
  }
}

// Escuchar cambios en tiempo real
export const listenToExchange = (exchangeId, callback) => {
  try {
    const docRef = doc(db, 'exchanges', exchangeId)
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        callback(docSnap.data())
      }
    }, (error) => {
      console.error('Error escuchando cambios:', error)
    })
    return unsubscribe
  } catch (error) {
    console.error('Error configurando listener:', error)
    throw error
  }
}
