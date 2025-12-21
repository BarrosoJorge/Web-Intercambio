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
  onSnapshot,
  writeBatch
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

// Agregar un emparejamiento (con validación para evitar duplicados)
export const addPairAtomic = async (exchangeId, from, to) => {
  try {
    const docRef = doc(db, 'exchanges', exchangeId)
    const exchange = await getDoc(docRef)

    if (!exchange.exists()) {
      throw new Error('Intercambio no encontrado')
    }

    const exchangeData = exchange.data()
    const pairs = exchangeData.pairs || []

    // Verificar si 'from' ya tiene una asignación
    const alreadyAssigned = pairs.some(p => p.from === from)
    if (alreadyAssigned) {
      return pairs.find(p => p.from === from).to
    }

    // Verificar si 'to' ya está asignado a alguien más
    const recipientAlreadyUsed = pairs.some(p => p.to === to)
    if (recipientAlreadyUsed) {
      throw new Error(`${to} ya tiene un regalador asignado. Intenta de nuevo.`)
    }

    // Usar batch para garantizar atomicidad
    const batch = writeBatch(db)
    const updatedPairs = [...pairs, { from, to }]
    
    batch.update(docRef, {
      pairs: updatedPairs,
      updatedAt: Timestamp.now()
    })

    await batch.commit()
    return to
  } catch (error) {
    console.error('Error agregando emparejamiento:', error)
    throw error
  }
}

// Agregar un emparejamiento (método antiguo, mantener por compatibilidad)
export const addPair = async (exchangeId, from, to) => {
  return addPairAtomic(exchangeId, from, to)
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
