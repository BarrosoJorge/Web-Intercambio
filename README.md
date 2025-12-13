# 🎁 Intercambio de Regalos

Una aplicación moderna para organizar intercambios de regalos con emparejamiento aleatorio, evitando regalos de ida y regreso, con persistencia en la nube usando Firebase.

## ✨ Características

- ✅ **Panel del Anfitrión**: Crear lista de participantes y generar links compartibles
- ✅ **Recuperar intercambios previos**: El anfitrión puede ver todos sus intercambios pasados
- ✅ **Panel del Participante**: Seleccionar nombre y obtener emparejamiento aleatorio
- ✅ **Persistencia en la nube**: Todos los datos guardados en Firebase
- ✅ **Sin regalos circulares**: Evita que A regale a B y B regale a A
- ✅ **Acceso desde cualquier dispositivo**: Los datos se sincronizan en tiempo real
- ✅ **Diseño moderno**: Gradientes, animaciones y UI responsive

## 🚀 Instalación

### Requisitos previos
- Node.js 16+ instalado
- Cuenta de Firebase (gratuita)

### Pasos de instalación

1. **Clonar el repositorio**
```bash
git clone https://github.com/BarrosoJorge/Web-Intercambio.git
cd Web-Intercambio
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar Firebase**

   a. Crea una cuenta en [firebase.google.com](https://firebase.google.com)
   
   b. Crea un nuevo proyecto
   
   c. Ve a **Configuración del Proyecto** → **Tu aplicación** → **Config**
   
   d. Copia tu configuración de Firebase
   
   e. Edita `src/firebase.js` y reemplaza los valores:
   
   ```javascript
   const firebaseConfig = {
     apiKey: "TU_API_KEY",
     authDomain: "tu-proyecto.firebaseapp.com",
     projectId: "tu-proyecto",
     storageBucket: "tu-proyecto.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abcdef1234567890"
   }
   ```
   
   f. En la consola de Firebase, ve a **Firestore Database** → **Crear base de datos** → Modo producción

4. **Ejecutar en desarrollo**
```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173/`

## 📖 Cómo usar

### Para el Anfitrión 👤

1. Abre la aplicación y selecciona **"SOY EL ANFITRIÓN"**
2. Ingresa tu email (se usa para recuperar tus intercambios)
3. Crea un nuevo intercambio o accede a uno anterior
4. Agrega los nombres de los participantes
5. Genera el link y comparte por WhatsApp, Email, etc.
6. Los participantes usan el link para seleccionar a quién regalarle

### Para los Participantes 🎉

1. Abre el link compartido por el anfitrión
2. La aplicación detecta automáticamente que eres un participante
3. Selecciona tu nombre de la lista
4. Presiona **"¡Descubrir!"**
5. ¡Verás a quién le tienes que regalar! 🎁

## 🔄 Lógica del Emparejamiento

La aplicación garantiza:
- **Sin repetidos**: Una persona no puede ser asignada dos veces
- **Sin regalos circulares**: Si A le regala a B, B no puede regalar a A
- **Persistencia global**: Los datos se guardan en Firebase automáticamente
- **Recuperable**: El anfitrión puede ver sus intercambios en cualquier momento

## 🛠️ Tecnologías

- **React 18** - Librería de UI
- **Tailwind CSS** - Estilos
- **Vite** - Bundler rápido
- **Firebase Firestore** - Base de datos en la nube

## 📦 Scripts disponibles

- `npm run dev` - Ejecutar servidor de desarrollo
- `npm run build` - Compilar para producción
- `npm run preview` - Preview de la build

## 🌐 Desplegar en Vercel

Para que la app funcione en internet:

1. Sube tu repositorio a GitHub
2. Ve a [vercel.com](https://vercel.com)
3. Importa tu repositorio
4. Deploy automático ✅

## 👨‍💻 Autor

Jorge Barroso - [GitHub](https://github.com/BarrosoJorge)

## 📄 Licencia

MIT
