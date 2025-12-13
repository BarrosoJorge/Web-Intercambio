import React, { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [currentPage, setCurrentPage] = useState('home')
  const [participants, setParticipants] = useState([])
  const [newName, setNewName] = useState('')
  const [selectedName, setSelectedName] = useState('')
  const [assignedTo, setAssignedTo] = useState(null)
  const [usedPairs, setUsedPairs] = useState([]) // Ahora contiene {from, to}
  const [shareLink, setShareLink] = useState('')
  const [showLinkMessage, setShowLinkMessage] = useState(false)
  const [currentSessionId, setCurrentSessionId] = useState(null)
  const [availablePeople, setAvailablePeople] = useState([])

  // Generar ID único para la sesión y cargar datos de localStorage
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const sessionId = urlParams.get('session')
    const participantsList = urlParams.get('participants')

    if (sessionId && participantsList) {
      // Es un link compartido - participante
      try {
        const decoded = JSON.parse(atob(participantsList))
        setParticipants(decoded)
        setCurrentSessionId(sessionId)
        setCurrentPage('participant')
        
        // Cargar emparejamientos guardados para esta sesión
        const savedPairs = localStorage.getItem(`pairs_${sessionId}`)
        if (savedPairs) {
          setUsedPairs(JSON.parse(savedPairs))
        }
      } catch (e) {
        console.log('Error decodificando participantes')
      }
    } else {
      // Es anfitrión - generar nuevo ID
      const newId = Math.random().toString(36).substring(2, 15)
      setCurrentSessionId(newId)
    }
  }, [])

  // Guardar pares en localStorage cuando cambien
  useEffect(() => {
    if (currentSessionId && usedPairs.length > 0) {
      localStorage.setItem(`pairs_${currentSessionId}`, JSON.stringify(usedPairs))
    }
  }, [usedPairs, currentSessionId])

  // Agregar participante a la lista
  const addParticipant = () => {
    if (newName.trim() && !participants.includes(newName.trim())) {
      setParticipants([...participants, newName.trim()])
      setNewName('')
    }
  }

  // Eliminar participante
  const removeParticipant = (name) => {
    setParticipants(participants.filter(p => p !== name))
  }

  // Generar link compartible
  const generateShareLink = () => {
    const encoded = btoa(JSON.stringify(participants))
    const link = `${window.location.origin}?session=${currentSessionId}&participants=${encoded}`
    setShareLink(link)
    setShowLinkMessage(true)
  }

  // Copiar link al portapapeles
  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareLink)
    alert('¡Link copiado al portapapeles!')
  }

  // Calcular personas disponibles considerando:
  // 1. No la misma persona
  // 2. No alguien que ya fue emparejado por otro
  // 3. No alguien que LE VA A REGALAR (evitar ida y regreso)
  const getAvailablePeople = (selectedName) => {
    return participants.filter(p => {
      // No puede ser él mismo
      if (p === selectedName) return false
      
      // No puede ser alguien que ya fue emparejado
      if (usedPairs.some(pair => pair.to === p)) return false
      
      // No puede ser alguien que LE VA A REGALAR A ÉL
      if (usedPairs.some(pair => pair.from === p && pair.to === selectedName)) return false
      
      return true
    })
  }

  // Asignar emparejamiento aleatorio
  const assignRandomPerson = () => {
    if (!selectedName) {
      alert('Por favor selecciona tu nombre')
      return
    }

    // Verificar si este usuario ya tiene un emparejamiento previo (persistencia)
    const existingPair = usedPairs.find(pair => pair.from === selectedName)
    if (existingPair) {
      setAssignedTo(existingPair.to)
      return
    }

    const available = getAvailablePeople(selectedName)

    if (available.length === 0) {
      alert('No hay más personas disponibles para emparejarse')
      return
    }

    // Seleccionar aleatorio
    const randomIndex = Math.floor(Math.random() * available.length)
    const assigned = available[randomIndex]

    setAssignedTo(assigned)
    // Guardar como {from, to} en lugar de solo agregar a un array
    setUsedPairs([...usedPairs, { from: selectedName, to: assigned }])
    setAvailablePeople(available)
  }

  // Reiniciar todo
  const resetApp = () => {
    // Limpiar localStorage para esta sesión
    if (currentSessionId) {
      localStorage.removeItem(`pairs_${currentSessionId}`)
    }
    
    setParticipants([])
    setNewName('')
    setSelectedName('')
    setAssignedTo(null)
    setUsedPairs([])
    setShareLink('')
    setShowLinkMessage(false)
    setCurrentPage('home')
    window.history.replaceState({}, document.title, window.location.pathname)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-600 via-red-500 to-green-500 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header Animado */}
        <div className="text-center mb-8 mt-4">
          <div className="text-6xl mb-3 animate-bounce">🎁</div>
          <h1 className="text-5xl font-black text-white mb-2 drop-shadow-lg">
            INTERCAMBIO DE REGALOS
          </h1>
          <p className="text-white text-lg font-semibold drop-shadow-md">
            ¡La diversión comienza aquí!
          </p>
        </div>

        {/* Página Principal */}
        {currentPage === 'home' && (
          <div className="space-y-6">
            <button
              onClick={() => setCurrentPage('organizer')}
              className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-black py-6 px-6 rounded-2xl transition-all text-xl shadow-lg hover:shadow-xl transform hover:scale-105 duration-200"
            >
              👤 SOY EL ANFITRIÓN
            </button>
            <button
              onClick={() => setCurrentPage('participant')}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-black py-6 px-6 rounded-2xl transition-all text-xl shadow-lg hover:shadow-xl transform hover:scale-105 duration-200"
            >
              🎉 SOY UN PARTICIPANTE
            </button>
          </div>
        )}

        {/* Página Anfitrión */}
        {currentPage === 'organizer' && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 space-y-6">
            <h2 className="text-3xl font-black bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent mb-6">
              Panel del Anfitrión
            </h2>
            
            {/* Input para agregar */}
            <div className="flex gap-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addParticipant()}
                placeholder="Ingresa un nombre..."
                className="flex-1 px-6 py-3 border-2 border-blue-300 rounded-xl focus:border-blue-600 focus:outline-none text-lg font-semibold transition-colors"
              />
              <button
                onClick={addParticipant}
                className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-3 px-8 rounded-xl transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                ➕ Agregar
              </button>
            </div>

            {/* Lista de Participantes */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6">
              <h3 className="text-2xl font-black text-blue-800 mb-4">
                👥 Participantes ({participants.length})
              </h3>
              {participants.length === 0 ? (
                <p className="text-blue-600 italic text-center py-6 font-semibold">
                  No hay participantes aún. ¡Agrega algunos!
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {participants.map((name) => (
                    <div
                      key={name}
                      className="flex justify-between items-center bg-blue-200 p-4 rounded-xl hover:bg-blue-300 transition-colors shadow-md"
                    >
                      <span className="font-bold text-blue-900">{name}</span>
                      <button
                        onClick={() => removeParticipant(name)}
                        className="text-red-600 hover:text-red-800 font-black text-xl"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mostrar link o botón para generar */}
            {participants.length > 1 && (
              <button
                onClick={generateShareLink}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white font-black py-4 px-6 rounded-xl transition-all shadow-lg hover:shadow-xl transform hover:scale-105 text-lg"
              >
                🔗 Generar Link para Compartir
              </button>
            )}

            {showLinkMessage && (
              <div className="bg-gradient-to-r from-purple-100 to-pink-100 border-3 border-purple-500 rounded-2xl p-6 space-y-4">
                <p className="font-bold text-purple-900 text-lg">
                  ✅ Link generado correctamente
                </p>
                <div className="bg-white p-4 rounded-lg border-2 border-purple-300 break-all">
                  <p className="text-sm font-mono text-purple-700">{shareLink}</p>
                </div>
                <button
                  onClick={copyToClipboard}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-lg"
                >
                  📋 Copiar Link
                </button>
              </div>
            )}

            {/* Botones de acción */}
            <div className="flex gap-3 pt-4">
              <button
                onClick={() => setCurrentPage('home')}
                className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg"
              >
                ← Atrás
              </button>
              <button
                onClick={resetApp}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg"
              >
                🔄 Reiniciar
              </button>
            </div>
          </div>
        )}

        {/* Página Participante */}
        {currentPage === 'participant' && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 space-y-6">
            <h2 className="text-3xl font-black bg-gradient-to-r from-green-600 to-emerald-800 bg-clip-text text-transparent mb-6">
              Panel del Participante
            </h2>

            {/* Seleccionar nombre */}
            {!assignedTo && (
              <>
                <div className="bg-gradient-to-br from-green-50 to-emerald-100 rounded-2xl p-6">
                  <label className="block text-lg font-black text-green-800 mb-4">
                    ✨ Selecciona tu nombre:
                  </label>
                  <select
                    value={selectedName}
                    onChange={(e) => setSelectedName(e.target.value)}
                    className="w-full px-6 py-3 border-3 border-green-400 rounded-xl focus:border-green-600 focus:outline-none text-lg font-bold bg-white text-green-900"
                  >
                    <option value="">-- Elige tu nombre --</option>
                    {participants.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedName && (
                  <button
                    onClick={assignRandomPerson}
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-black py-5 px-6 rounded-xl transition-all text-2xl shadow-lg hover:shadow-xl transform hover:scale-105 duration-200"
                  >
                    🎲 ¡Descubrir mi Persona!
                  </button>
                )}
              </>
            )}

            {/* Resultado del emparejamiento */}
            {assignedTo && (
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-yellow-100 to-orange-100 border-4 border-yellow-500 rounded-2xl p-8 text-center space-y-6 shadow-lg">
                  <p className="text-gray-800 text-xl font-bold">
                    <span className="text-2xl">👋 Hola</span>
                    <span className="text-3xl font-black text-green-600 block mt-2">{selectedName}</span>
                  </p>
                  <div className="text-5xl animate-spin">🎁</div>
                  <p className="text-gray-700 text-lg font-bold">
                    Tienes que regalarle a:
                  </p>
                  <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-6 shadow-lg">
                    <p className="text-white text-5xl font-black">{assignedTo}</p>
                  </div>
                  <p className="text-sm text-gray-600 italic font-semibold">
                    ¡Anota bien el nombre y no se lo digas a nadie! 🤐
                  </p>
                </div>
              </div>
            )}

            {/* Botones de acción */}
            <div className="flex gap-3 pt-4">
              <button
                onClick={() => setCurrentPage('home')}
                className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg"
              >
                ← Atrás
              </button>
              {assignedTo && (
                <button
                  onClick={() => {
                    setSelectedName('')
                    setAssignedTo(null)
                  }}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg transform hover:scale-105"
                >
                  👤 Otro Participante
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
