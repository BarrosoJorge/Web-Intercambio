import React, { useState, useEffect } from 'react'
import './App.css'
import {
  createExchange,
  getExchange,
  getHostExchanges,
  addPair,
  removePair,
  deleteExchange,
  listenToExchange,
} from './firebaseService'

function App() {
  const [currentPage, setCurrentPage] = useState('home')
  const [participants, setParticipants] = useState([])
  const [newName, setNewName] = useState('')
  const [selectedName, setSelectedName] = useState('')
  const [assignedTo, setAssignedTo] = useState(null)
  const [usedPairs, setUsedPairs] = useState([])
  const [shareLink, setShareLink] = useState('')
  const [showLinkMessage, setShowLinkMessage] = useState(false)
  const [currentSessionId, setCurrentSessionId] = useState(null)
  const [hostEmail, setHostEmail] = useState('')
  const [hostExchanges, setHostExchanges] = useState([])
  const [showHostLogin, setShowHostLogin] = useState(false)
  const [loading, setLoading] = useState(false)
  const [exchangeData, setExchangeData] = useState(null)
  const [showPairs, setShowPairs] = useState(false)
  const [shareLinks, setShareLinks] = useState([])
  const [manualFrom, setManualFrom] = useState('')
  const [manualTo, setManualTo] = useState('')

  // Detectar link compartido
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const sessionId = urlParams.get('session')
    if (sessionId) {
      loadExchangeData(sessionId)
    }
  }, [])

  // Escuchar cambios en tiempo real
  useEffect(() => {
    if (currentSessionId && currentPage === 'participant') {
      const unsubscribe = listenToExchange(currentSessionId, (data) => {
        setParticipants(data.participants || [])
        setUsedPairs(data.pairs || [])
      })
      return () => unsubscribe()
    }
  }, [currentSessionId, currentPage])

  // Escuchar cambios en tiempo real para anfitrión
  useEffect(() => {
    if (currentSessionId && currentPage === 'organizer-view') {
      const unsubscribe = listenToExchange(currentSessionId, (data) => {
        setParticipants(data.participants || [])
        setUsedPairs(data.pairs || [])
        setExchangeData(data)
      })
      return () => unsubscribe()
    }
  }, [currentSessionId, currentPage])

  // Cargar datos del intercambio
  const loadExchangeData = async (exchangeId) => {
    setLoading(true)
    try {
      const data = await getExchange(exchangeId)
      if (data) {
        setExchangeData(data)
        setParticipants(data.participants || [])
        setUsedPairs(data.pairs || [])
        setCurrentSessionId(exchangeId)
        setCurrentPage('participant')
      } else {
        alert('Intercambio no encontrado')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error al cargar el intercambio')
    }
    setLoading(false)
  }

  // Cargar intercambios del anfitrión
  const loadHostExchanges = async (email) => {
    setLoading(true)
    try {
      const exchanges = await getHostExchanges(email)
      setHostExchanges(exchanges.sort((a, b) => {
        const timeA = a.createdAt?.toDate?.() || new Date(0)
        const timeB = b.createdAt?.toDate?.() || new Date(0)
        return timeB - timeA
      }))
    } catch (error) {
      console.error('Error:', error)
      alert('Error al cargar tus intercambios')
    }
    setLoading(false)
  }

  const addParticipant = () => {
    if (newName.trim() && !participants.includes(newName.trim())) {
      setParticipants([...participants, newName.trim()])
      setNewName('')
    }
  }

  const removeParticipant = (name) => {
    setParticipants(participants.filter(p => p !== name))
  }

  const generateShareLink = async () => {
    if (!hostEmail) {
      alert('Por favor ingresa tu email')
      return
    }
    setLoading(true)
    try {
      const exchangeId = await createExchange(hostEmail, participants)
      const link = `${window.location.origin}?session=${exchangeId}`
      setShareLink(link)
      setCurrentSessionId(exchangeId)
      setShowLinkMessage(true)
      setShareLinks([...shareLinks, link])
    } catch (error) {
      console.error('Error:', error)
      alert('Error al generar el link')
    }
    setLoading(false)
  }

  const copyToClipboard = (link) => {
    navigator.clipboard.writeText(link)
    alert('¡Link copiado!')
  }

  const getAvailablePeople = (selectedName) => {
    return participants.filter(p => {
      if (p === selectedName) return false
      if (usedPairs.some(pair => pair.to === p)) return false
      if (usedPairs.some(pair => pair.from === p && pair.to === selectedName)) return false
      return true
    })
  }

  const assignRandomPerson = async () => {
    if (!selectedName) {
      alert('Por favor selecciona tu nombre')
      return
    }

    const existingPair = usedPairs.find(pair => pair.from === selectedName)
    if (existingPair) {
      setAssignedTo(existingPair.to)
      return
    }

    const available = getAvailablePeople(selectedName)
    if (available.length === 0) {
      alert('No hay más personas disponibles')
      return
    }

    let attempts = 0
    const maxAttempts = 3
    let assigned = null

    // Reintentar hasta 3 veces si otro usuario reclama la persona
    while (attempts < maxAttempts && !assigned) {
      attempts++
      const randomIndex = Math.floor(Math.random() * available.length)
      const candidate = available[randomIndex]

      try {
        // Intenta asignar - falla si otro usuario lo reclamó primero
        const result = await addPair(currentSessionId, selectedName, candidate)
        assigned = result
        setAssignedTo(assigned)
        const newPairs = [...usedPairs, { from: selectedName, to: assigned }]
        setUsedPairs(newPairs)
      } catch (error) {
        console.error(`Intento ${attempts}:`, error.message)
        
        if (attempts < maxAttempts) {
          // Reintentar con otra persona
          continue
        } else {
          // Ya no hay intentos disponibles
          alert('Oops! Todos fueron muy rápidos. Intenta de nuevo en un momento 🎲')
        }
      }
    }
  }

  const assignManualPerson = async () => {
    if (!manualFrom || !manualTo) {
      alert('Selecciona quién regala y quién recibe')
      return
    }

    setLoading(true)
    try {
      const assigned = await addPair(currentSessionId, manualFrom, manualTo)
      setUsedPairs(currentPairs => {
        if (currentPairs.some(pair => pair.from === manualFrom)) return currentPairs
        return [...currentPairs, { from: manualFrom, to: assigned }]
      })
      setManualFrom('')
      setManualTo('')
    } catch (error) {
      console.error('Error asignando manualmente:', error)
      alert(error.message || 'Error al asignar el participante')
    }
    setLoading(false)
  }

  const removeManualPair = async (from, to) => {
    const confirm = window.confirm(`¿Eliminar el emparejamiento ${from} → ${to}?`)
    if (!confirm) return

    setLoading(true)
    try {
      await removePair(currentSessionId, from, to)
      setUsedPairs(currentPairs => currentPairs.filter(pair => pair.from !== from || pair.to !== to))
      if (manualFrom === from) {
        setManualFrom('')
        setManualTo('')
      }
    } catch (error) {
      console.error('Error eliminando emparejamiento:', error)
      alert(error.message || 'Error al eliminar el emparejamiento')
    }
    setLoading(false)
  }

  const accessExchange = async (exchange) => {
    setLoading(true)
    try {
      const data = await getExchange(exchange.id)
      if (data) {
        setExchangeData(data)
        setParticipants(data.participants || [])
        setUsedPairs(data.pairs || [])
        setCurrentSessionId(exchange.id)
        setShowPairs(false)
        setManualFrom('')
        setManualTo('')
        setShareLinks([`${window.location.origin}?session=${exchange.id}`])
        setCurrentPage('organizer-view')
      }
    } catch (error) {
      console.error('Error:', error)
      alert('Error al cargar')
    }
    setLoading(false)
  }

  const deleteExchangeConfirm = async (exchangeId) => {
    const confirm = window.confirm('¿Estás seguro de que quieres eliminar este intercambio? Esta acción no se puede deshacer.')
    if (confirm) {
      setLoading(true)
      try {
        await deleteExchange(exchangeId)
        await loadHostExchanges(hostEmail)
        alert('Intercambio eliminado correctamente')
      } catch (error) {
        console.error('Error:', error)
        alert('Error al eliminar el intercambio')
      }
      setLoading(false)
    }
  }

  const resetApp = () => {
    setParticipants([])
    setNewName('')
    setSelectedName('')
    setAssignedTo(null)
    setUsedPairs([])
    setShareLink('')
    setShowLinkMessage(false)
    setHostEmail('')
    setShowHostLogin(false)
    setShowPairs(false)
    setShareLinks([])
    setManualFrom('')
    setManualTo('')
    setCurrentPage('home')
    window.history.replaceState({}, document.title, window.location.pathname)
  }

  // Calcular estadísticas
  const countPendingGive = participants.length - usedPairs.length
  const countPendingReceive = participants.length - usedPairs.filter((p, i) => usedPairs.findIndex(x => x.to === p.to) === i).length
  const unassignedGivers = participants.filter(name => !usedPairs.some(pair => pair.from === name))
  const availableManualRecipients = manualFrom ? getAvailablePeople(manualFrom) : []

  const getParticipantStatus = (name) => {
    const givePair = usedPairs.find(p => p.from === name)
    const receivePair = usedPairs.find(p => p.to === name)
    return {
      gives: !!givePair,
      receives: !!receivePair
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-600 via-red-500 to-green-500 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-3 animate-spin">⏳</div>
          <p className="text-white text-2xl font-bold">Cargando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-600 via-red-500 to-green-500 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 mt-4">
          <div className="text-6xl mb-3 animate-bounce">🎁</div>
          <h1 className="text-5xl font-black text-white mb-2 drop-shadow-lg">
            INTERCAMBIO DE REGALOS
          </h1>
          <p className="text-white text-lg font-semibold drop-shadow-md">
            ¡La diversión comienza aquí!
          </p>
        </div>

        {/* Home */}
        {currentPage === 'home' && (
          <div className="space-y-6">
            <button
              onClick={() => setShowHostLogin(!showHostLogin)}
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

            {showHostLogin && (
              <div className="bg-white rounded-3xl shadow-2xl p-8 space-y-4">
                <h3 className="text-2xl font-black text-blue-600">Inicia sesión como anfitrión</h3>
                <input
                  type="email"
                  value={hostEmail}
                  onChange={(e) => setHostEmail(e.target.value)}
                  placeholder="Tu email"
                  className="w-full px-6 py-3 border-2 border-blue-300 rounded-xl focus:border-blue-600 focus:outline-none text-lg font-semibold"
                />
                <button
                  onClick={async () => {
                    if (!hostEmail) {
                      alert('Ingresa tu email')
                      return
                    }
                    await loadHostExchanges(hostEmail)
                    setCurrentPage('organizer-home')
                  }}
                  className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold py-3 px-6 rounded-xl"
                >
                  Continuar
                </button>
              </div>
            )}
          </div>
        )}

        {/* Anfitrión - Home */}
        {currentPage === 'organizer-home' && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 space-y-6">
            <h2 className="text-3xl font-black text-blue-600 mb-6">
              Mis Intercambios
            </h2>

            {hostExchanges.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-600 text-lg mb-4">No tienes intercambios aún</p>
                <button
                  onClick={() => {
                    setParticipants([])
                    setNewName('')
                    setCurrentPage('organizer')
                  }}
                  className="bg-blue-600 text-white font-bold py-3 px-6 rounded-xl"
                >
                  ➕ Crear nuevo
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {hostExchanges.map((exchange) => (
                  <div
                    key={exchange.id}
                    className="bg-blue-50 p-4 rounded-xl hover:shadow-lg cursor-pointer flex justify-between items-start"
                  >
                    <div 
                      className="flex-1"
                      onClick={() => accessExchange(exchange)}
                    >
                      <p className="font-black text-blue-900">
                        👥 {exchange.participants.length} participantes
                      </p>
                      <p className="text-sm text-blue-700">
                        🎁 {exchange.pairs.length} emparejamientos
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        {exchange.createdAt?.toDate?.()?.toLocaleDateString?.('es-ES') || 'Fecha desconocida'}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteExchangeConfirm(exchange.id)
                      }}
                      className="bg-red-500 hover:bg-red-600 text-white font-black px-3 py-1 rounded text-lg"
                      title="Eliminar intercambio"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setParticipants([])
                  setNewName('')
                  setCurrentPage('organizer')
                }}
                className="flex-1 bg-blue-600 text-white font-bold py-3 px-4 rounded-xl"
              >
                ➕ Nuevo
              </button>
              <button
                onClick={resetApp}
                className="flex-1 bg-gray-400 text-white font-bold py-3 px-4 rounded-xl"
              >
                ← Atrás
              </button>
            </div>
          </div>
        )}

        {/* Anfitrión - Crear */}
        {currentPage === 'organizer' && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 space-y-6">
            <h2 className="text-3xl font-black text-blue-600 mb-6">
              Crear Intercambio
            </h2>

            <div className="flex gap-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addParticipant()}
                placeholder="Ingresa un nombre..."
                className="flex-1 px-6 py-3 border-2 border-blue-300 rounded-xl focus:outline-none text-lg font-semibold"
              />
              <button
                onClick={addParticipant}
                className="bg-blue-600 text-white font-bold py-3 px-8 rounded-xl"
              >
                ➕
              </button>
            </div>

            <div className="bg-blue-50 rounded-2xl p-6">
              <h3 className="text-2xl font-black text-blue-800 mb-4">
                👥 Participantes ({participants.length})
              </h3>
              {participants.length === 0 ? (
                <p className="text-blue-600 italic text-center py-6">
                  Agrega participantes
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {participants.map((name) => (
                    <div
                      key={name}
                      className="flex justify-between items-center bg-blue-200 p-4 rounded-xl"
                    >
                      <span className="font-bold">{name}</span>
                      <button
                        onClick={() => removeParticipant(name)}
                        className="text-red-600 font-black"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {participants.length > 1 && (
              <button
                onClick={generateShareLink}
                className="w-full bg-purple-600 text-white font-black py-4 px-6 rounded-xl text-lg"
              >
                🔗 Generar Link
              </button>
            )}

            {showLinkMessage && (
              <div className="bg-purple-100 border-3 border-purple-500 rounded-2xl p-6 space-y-4">
                <p className="font-bold text-purple-900">✅ Link generado</p>
                <div className="space-y-2">
                  {shareLinks.map((link, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-lg break-all">
                      <p className="text-sm font-mono text-purple-700">{link}</p>
                      <button
                        onClick={() => copyToClipboard(link)}
                        className="mt-2 text-purple-600 hover:text-purple-800 font-bold text-sm"
                      >
                        📋 Copiar
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setCurrentPage('home')}
                className="flex-1 bg-gray-400 text-white font-bold py-3 px-4 rounded-xl"
              >
                ← Atrás
              </button>
              <button
                onClick={resetApp}
                className="flex-1 bg-red-500 text-white font-bold py-3 px-4 rounded-xl"
              >
                🔄 Reiniciar
              </button>
            </div>
          </div>
        )}

        {/* Anfitrión - Ver existente */}
        {currentPage === 'organizer-view' && exchangeData && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 space-y-6">
            <h2 className="text-3xl font-black text-blue-600 mb-6">
              Intercambio en Progreso
            </h2>

            {/* Contadores */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-yellow-100 border-2 border-yellow-500 rounded-xl p-4 text-center">
                <p className="text-3xl font-black text-yellow-600">{countPendingGive}</p>
                <p className="text-sm font-bold text-yellow-900">Pendientes por dar 🎁</p>
              </div>
              <div className="bg-green-100 border-2 border-green-500 rounded-xl p-4 text-center">
                <p className="text-3xl font-black text-green-600">{participants.length - usedPairs.filter((p, i) => usedPairs.findIndex(x => x.to === p.to) === i).length}</p>
                <p className="text-sm font-bold text-green-900">Pendientes por recibir 📬</p>
              </div>
            </div>

            <button
              onClick={() => setShowPairs(!showPairs)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-3 px-6 rounded-xl text-lg"
            >
              {showPairs ? '👁️ Ocultar emparejamientos' : '👁️ Ver emparejamientos'}
            </button>

            {showPairs && (
              <>
                {/* Links */}
                <div className="bg-purple-50 rounded-2xl p-6">
                  <h3 className="text-xl font-black text-purple-800 mb-3">🔗 Links de Acceso</h3>
                  <div className="space-y-2">
                    {shareLinks.map((link, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={link}
                          readOnly
                          className="flex-1 px-3 py-2 bg-white border border-purple-300 rounded text-xs font-mono"
                        />
                        <button
                          onClick={() => copyToClipboard(link)}
                          className="bg-purple-600 text-white px-3 py-2 rounded font-bold"
                        >
                          📋
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-blue-50 rounded-2xl p-6 space-y-4">
                  <div>
                    <h3 className="text-xl font-black text-blue-800">Asignación manual</h3>
                    <p className="text-sm text-blue-700">Corrige un sorteo eliminando primero el emparejamiento anterior.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={manualFrom}
                      onChange={(e) => {
                        setManualFrom(e.target.value)
                        setManualTo('')
                      }}
                      className="w-full px-4 py-3 border-2 border-blue-300 rounded-xl font-semibold bg-white"
                    >
                      <option value="">Quién regala</option>
                      {unassignedGivers.map(name => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                    <select
                      value={manualTo}
                      onChange={(e) => setManualTo(e.target.value)}
                      disabled={!manualFrom}
                      className="w-full px-4 py-3 border-2 border-blue-300 rounded-xl font-semibold bg-white disabled:bg-gray-100"
                    >
                      <option value="">Quién recibe</option>
                      {availableManualRecipients.map(name => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={assignManualPerson}
                    disabled={!manualFrom || !manualTo}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold py-3 px-4 rounded-xl"
                  >
                    Asignar manualmente
                  </button>
                  {usedPairs.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <p className="font-bold text-blue-900">Emparejamientos actuales</p>
                      {usedPairs.map((pair, index) => (
                        <div key={`${pair.from}-${pair.to}-${index}`} className="flex items-center justify-between gap-3 bg-white p-3 rounded-xl">
                          <span className="font-semibold text-gray-800">{pair.from} → {pair.to}</span>
                          <button
                            onClick={() => removeManualPair(pair.from, pair.to)}
                            className="bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-3 rounded-lg"
                          >
                            Eliminar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Tabla de emparejamientos (oculta por defecto) */}
            {showPairs && (
              <div className="bg-gray-50 rounded-2xl p-6">
                <h3 className="text-xl font-black text-gray-800 mb-4">📊 Estado de Participantes</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b-2 border-gray-300">
                        <th className="text-left font-black py-2">Participante</th>
                        <th className="text-center font-black py-2">Recibe ✓</th>
                        <th className="text-center font-black py-2">Da ✓</th>
                      </tr>
                    </thead>
                    <tbody>
                      {participants.map((name) => {
                        const status = getParticipantStatus(name)
                        return (
                          <tr key={name} className="border-b border-gray-200 hover:bg-blue-50">
                            <td className="py-3 font-bold">{name}</td>
                            <td className="text-center py-3">
                              {status.receives ? (
                                <span className="text-2xl">✅</span>
                              ) : (
                                <span className="text-2xl">⏳</span>
                              )}
                            </td>
                            <td className="text-center py-3">
                              {status.gives ? (
                                <span className="text-2xl">✅</span>
                              ) : (
                                <span className="text-2xl">⏳</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Detalles de emparejamientos (oculto) */}
            {showPairs && (
              <div className="bg-green-50 rounded-2xl p-6">
                <h3 className="text-xl font-black text-green-800 mb-4">🎁 Detalles de Regalos</h3>
                {usedPairs.length === 0 ? (
                  <p className="text-green-600 italic text-center py-6">
                    Sin emparejamientos aún
                  </p>
                ) : (
                  <div className="space-y-2">
                    {usedPairs.map((pair, idx) => (
                      <div key={idx} className="bg-white p-4 rounded-xl border-l-4 border-green-500">
                        <p className="font-black text-gray-800">
                          {pair.from} → {pair.to}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setCurrentPage('organizer-home')}
                className="flex-1 bg-gray-400 text-white font-bold py-3 px-4 rounded-xl"
              >
                ← Mis Intercambios
              </button>
              <button
                onClick={() => {
                  deleteExchangeConfirm(currentSessionId)
                  setCurrentPage('organizer-home')
                }}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-4 rounded-xl"
              >
                🗑️ Eliminar
              </button>
              <button
                onClick={resetApp}
                className="flex-1 bg-gray-600 text-white font-bold py-3 px-4 rounded-xl"
              >
                Salir
              </button>
            </div>
          </div>
        )}

        {/* Participante */}
        {currentPage === 'participant' && currentSessionId && (
          <div className="bg-white rounded-3xl shadow-2xl p-8 space-y-6">
            <h2 className="text-3xl font-black text-green-600 mb-6">
              Panel del Participante
            </h2>

            {!assignedTo && (
              <>
                <div className="bg-green-50 rounded-2xl p-6">
                  <label className="block text-lg font-black text-green-800 mb-4">
                    ✨ Tu nombre:
                  </label>
                  <select
                    value={selectedName}
                    onChange={(e) => setSelectedName(e.target.value)}
                    className="w-full px-6 py-3 border-3 border-green-400 rounded-xl text-lg font-bold bg-white"
                  >
                    <option value="">-- Elige --</option>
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
                    className="w-full bg-green-600 text-white font-black py-5 px-6 rounded-xl text-2xl"
                  >
                    🎲 ¡Descubrir!
                  </button>
                )}
              </>
            )}

            {assignedTo && (
              <div className="bg-yellow-100 border-4 border-yellow-500 rounded-2xl p-8 text-center space-y-6">
                <p className="text-gray-800 text-xl font-bold">
                  👋 Hola
                </p>
                <p className="text-3xl font-black text-green-600">{selectedName}</p>
                <div className="text-5xl animate-spin">🎁</div>
                <p className="text-gray-700 text-lg font-bold">
                  Tienes que regalarle a:
                </p>
                <div className="bg-green-500 rounded-2xl p-6">
                  <p className="text-white text-5xl font-black">{assignedTo}</p>
                </div>
                <p className="text-sm text-gray-600">
                  ¡Anota bien! 🤐
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setCurrentPage('home')}
                className="flex-1 bg-gray-400 text-white font-bold py-3 px-4 rounded-xl"
              >
                ← Atrás
              </button>
              {assignedTo && (
                <button
                  onClick={() => {
                    setSelectedName('')
                    setAssignedTo(null)
                  }}
                  className="flex-1 bg-blue-600 text-white font-bold py-3 px-4 rounded-xl"
                >
                  👤 Otro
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
