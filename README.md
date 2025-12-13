# 🎁 Intercambio de Regalos

Una aplicación moderna para organizar intercambios de regalos con emparejamiento aleatorio, evitando regalos de ida y regreso.

##  Características

-  **Panel del Anfitrión**: Crear lista de participantes y generar links compartibles
-  **Panel del Participante**: Seleccionar nombre y obtener emparejamiento aleatorio
-  **Persistencia**: Los emparejamientos se guardan con localStorage
-  **Sin regalos circulares**: Evita que A regale a B y B regale a A
-  **Diseño moderno**: Gradientes, animaciones y UI responsive
-  **Links compartibles**: Genera URLs para compartir con participantes

##  Instalación

### Requisitos previos
- Node.js 16+ instalado
- npm o yarn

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

3. **Ejecutar en desarrollo**
```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173/`

##  Cómo usar

### Para el Anfitrión 

1. Abre la aplicación y selecciona **"SOY EL ANFITRIÓN"**
2. Agrega los nombres de los participantes uno por uno
3. Una vez tengas al menos 2 participantes, aparece el botón **"Generar Link para Compartir"**
4. Copia el link y comparte por WhatsApp, Email, etc.

### Para los Participantes 

1. Abre el link compartido por el anfitrión
2. La aplicación detecta automáticamente que eres un participante
3. Selecciona tu nombre de la lista
4. Presiona **"¡Descubrir mi Persona!"**
5. ¡Verás a quién le tienes que regalar! 

##  Lógica del Emparejamiento

La aplicación garantiza:
- **Sin repetidos**: Una persona no puede ser asignada dos veces
- **Sin regalos circulares**: Si A le regala a B, B no puede regalar a A
- **Persistencia**: Si un participante vuelve a ingresar, ve su mismo emparejamiento



##  Tecnologías

- **React 18** - Librería de UI
- **Tailwind CSS** - Estilos
- **Vite** - Bundler rápido
- **localStorage** - Persistencia de datos

##  Scripts disponibles

- `npm run dev` - Ejecutar servidor de desarrollo
- `npm run build` - Compilar para producción
- `npm run preview` - Preview de la build

##  Estructura del proyecto

```
Web-Intercambio/
├── src/
│   ├── App.jsx          # Componente principal
│   ├── App.css          # Estilos personalizados
│   ├── index.css        # Estilos globales
│   └── main.jsx         # Punto de entrada
├── index.html           # HTML base
├── package.json         # Dependencias
├── tailwind.config.js   # Config Tailwind
├── vite.config.js       # Config Vite
└── README.md            # Este archivo
```

## Desplegar en Vercel (Próximamente)

Para que la app funcione en internet y sea accesible desde cualquier dispositivo:

```bash
npm install -g vercel
vercel
```

## 📝 Notas

- Los datos se guardan en `localStorage` del navegador
- Cada sesión tiene un ID único
- Para un reset completo, usa el botón "🔄 Reiniciar"

## 👨‍💻 Autor

Jorge Barroso - [GitHub](https://github.com/BarrosoJorge)

## 📄 Licencia

Este proyecto está bajo licencia MIT

---

¡Que disfrutes tu intercambio de regalos! 🎁✨
