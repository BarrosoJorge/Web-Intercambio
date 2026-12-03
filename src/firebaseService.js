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
  runTransaction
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

// Agregar un emparejamiento (con transacción atómica para evitar race conditions)
export const addPairAtomic = async (exchangeId, from, to) => {
  try {
    // Validación previa
    if (from === to) {
      throw new Error('No puedes regalarte a ti mismo')
    }

    const result = await runTransaction(db, async (transaction) => {
      const docRef = doc(db, 'exchanges', exchangeId)
      const exchangeSnap = await transaction.get(docRef)

      if (!exchangeSnap.exists()) {
        throw new Error('Intercambio no encontrado')
      }

      const exchangeData = exchangeSnap.data()
      const pairs = exchangeData.pairs || []

      if (!exchangeData.participants?.includes(from) || !exchangeData.participants?.includes(to)) {
        throw new Error('Los participantes seleccionados no pertenecen al intercambio')
      }

      // Verificar si 'from' ya tiene una asignación
      const alreadyAssigned = pairs.some(p => p.from === from)
      if (alreadyAssigned) {
        const existingTo = pairs.find(p => p.from === from).to
        return { success: true, to: existingTo, reason: 'already_assigned' }
      }

      // *** VALIDACIÓN CRÍTICA: Verificar si 'to' ya está asignado a alguien más ***
      // Esto se ejecuta DENTRO de la transacción, garantizando atomicidad
      const recipientAlreadyUsed = pairs.some(p => p.to === to)
      if (recipientAlreadyUsed) {
        return { success: false, reason: 'recipient_taken' }
      }

      // Validación final: no auto-asignación
      if (from === to) {
        return { success: false, reason: 'self_assignment' }
      }

      const createsReversePair = pairs.some(pair => pair.from === to && pair.to === from)
      if (createsReversePair) {
        return { success: false, reason: 'reverse_pair' }
      }

      // Agregar el nuevo par
      const updatedPairs = [...pairs, { from, to }]
      
      // Escribir atómicamente
      transaction.update(docRef, {
        pairs: updatedPairs,
        updatedAt: Timestamp.now()
      })

      return { success: true, to, reason: 'assigned' }
    })

    if (!result.success) {
      if (result.reason === 'recipient_taken') {
        throw new Error(`${to} fue reclado por otro usuario justo antes. Intenta de nuevo.`)
      } else if (result.reason === 'self_assignment') {
        throw new Error('No puedes regalarte a ti mismo')
      } else if (result.reason === 'reverse_pair') {
        throw new Error('No se permiten regalos de ida y vuelta')
      }
    }

    return result.to
  } catch (error) {
    console.error('Error en transacción:', error)
    throw error
  }
}

// Agregar un emparejamiento (método antiguo, mantener por compatibilidad)
export const addPair = async (exchangeId, from, to) => {
  return addPairAtomic(exchangeId, from, to)
}

// Eliminar un emparejamiento para que el anfitrión pueda corregirlo.
export const removePair = async (exchangeId, from, to) => {
  try {
    await runTransaction(db, async (transaction) => {
      const docRef = doc(db, 'exchanges', exchangeId)
      const exchangeSnap = await transaction.get(docRef)

      if (!exchangeSnap.exists()) {
        throw new Error('Intercambio no encontrado')
      }

      const pairs = exchangeSnap.data().pairs || []
      const pairIndex = pairs.findIndex(pair => pair.from === from && pair.to === to)

      if (pairIndex === -1) {
        throw new Error('El emparejamiento ya no existe')
      }

      transaction.update(docRef, {
        pairs: pairs.filter((_, index) => index !== pairIndex),
        updatedAt: Timestamp.now()
      })
    })
  } catch (error) {
    console.error('Error eliminando emparejamiento:', error)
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
