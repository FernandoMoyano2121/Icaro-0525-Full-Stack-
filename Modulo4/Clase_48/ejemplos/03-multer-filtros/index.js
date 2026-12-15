// Importamos Express para crear el servidor HTTP
import express from "express";
// multer procesa formularios multipart/form-data (subida de archivos)
import multer from "multer";
// path arma rutas compatibles con cualquier sistema operativo
import path from "path";
// fileURLToPath convierte una URL file:/// en ruta del sistema
import { fileURLToPath } from "url";
// dirname devuelve la carpeta que contiene a un archivo
import { dirname } from "path";
// Versión de fs con promesas, para poder usar await
import { promises as fs } from "fs";

// ============================================================
// ⚙️ CONFIGURACIÓN INICIAL
// ============================================================
// En ES Modules no existen __filename ni __dirname: los reconstruimos
const __filename = fileURLToPath(import.meta.url);
// Nos quedamos con la carpeta donde está este index.js
const __dirname = dirname(__filename);

// Creamos la aplicación de Express
const app = express();
// Puerto donde va a escuchar el servidor
const PORT = 3000;

// Ruta absoluta a "uploads", donde se guardan los archivos subidos
const UPLOADS_DIR = path.join(__dirname, "uploads");
// Creamos "uploads" si no existe (recursive evita el error)
await fs.mkdir(UPLOADS_DIR, { recursive: true });

// ============================================================
// 💾 CONFIGURACIÓN DE STORAGE (multer.diskStorage)
// ============================================================

// diskStorage nos deja decidir DÓNDE y CON QUÉ NOMBRE guardar
// A diferencia del ejemplo 02, acá controlamos el nombre
const storage = multer.diskStorage({
  // destination: carpeta donde multer guarda el archivo
  destination: (req, file, cb) => {
    // cb(error, valor): null = sin error, luego la carpeta
    cb(null, UPLOADS_DIR);
  },

  // filename: nombre con el que se guarda el archivo
  filename: (req, file, cb) => {
    // Sacamos la extensión del nombre original (ej: ".png")
    const extension = path.extname(file.originalname);
    // Nombre original sin extensión (ej: "avatar")
    const nombreBase = path.basename(file.originalname, extension);
    // Timestamp + nombre + extensión: único y con extensión
    const nombreFinal = `${Date.now()}-${nombreBase}${extension}`;
    // Le pasamos a multer el nombre final elegido
    cb(null, nombreFinal);
  },
});

// fileFilter decide si un archivo se acepta o se rechaza
const fileFilter = (req, file, cb) => {
  // Lista de tipos MIME que vamos a permitir
  const tiposPermitidos = ["image/png", "image/jpeg"];

  // Si el tipo del archivo está en la lista...
  if (tiposPermitidos.includes(file.mimetype)) {
    // ...lo aceptamos: sin error y true
    cb(null, true);
  } else {
    // ...si no, lo rechazamos pasando un Error a cb
    cb(
      new Error(
        `Tipo de archivo no permitido: ${file.mimetype}. Solo se aceptan imágenes JPEG y PNG`,
      ),
    );
  }
};

// Armamos multer con el storage, el filtro y los límites
const upload = multer({
  storage, // dónde y con qué nombre guardar
  fileFilter, // qué tipos de archivo aceptar
  limits: {
    // Tamaño máximo por archivo: 2 MB expresado en bytes
    fileSize: 2 * 1024 * 1024, //2mb
  },
});

// upload.single("imagen"): espera UN archivo en el campo "imagen"
// El archivo queda disponible en req.file (no es array)
app.post("/upload", upload.single("imagen"), (req, res) => {
  // Si no llegó archivo, respondemos 400 (Bad Request)
  if (!req.file) {
    return res.status(400).json({ error: "No se escribio ningun archivo" });
  }

  // Respondemos 201 (Created) con los datos del archivo
  res.status(201).json({
    mensaje: "Imagen recibida",
    nombreOriginal: req.file.originalname, // nombre que tenía en la PC
    nombreGuardado: req.file.filename, // nombre final generado en "filename"
    tipo: req.file.mimetype, // tipo MIME (ej: "image/png")
    tamaño: `${(req.file.size / 1024).toFixed(2)} KB`, // bytes pasados a KB
  });
});

// ============================================================
// 🚨 MIDDLEWARE DE ERRORES
// ============================================================
// Va después de las rutas, para atrapar sus errores
// Express lo reconoce por tener 4 parámetros (err primero)
app.use((err, req, res, next) => {
  // Errores propios de multer (tamaño, campo inesperado, etc.)
  if (err instanceof multer.MulterError) {
    // Archivo más grande que limits.fileSize
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "El archivo supera los 2 MB" });
    }
    // Campo distinto de "imagen" (LIMIT_UNEXPECTED_FILE) u otros
    return res.status(400).json({ error: err.message, codigo: err.code });
  }
  // Cualquier otro error, ej: el que lanza fileFilter
  return res.status(400).json({ error: err.message });
});

// Levantamos el servidor y mostramos la URL por consola
app.listen(PORT, () => {
  console.log(`\n🚀 Servidor en http://localhost:${PORT}`);
});

// ============================================================
// 🧪 CÓMO PROBAR ESTE EJEMPLO EN POSTMAN
// ============================================================
// 1) Desde la raíz de Clase_48, instalar dependencias:
//    npm install
// 2) Levantar el servidor de este ejemplo:
//    npm run 03
//    (o también: node ejemplos/03-multer-filtros/index.js)
// 3) En Postman, crear una nueva request.
// 4) Elegir el método POST.
// 5) Escribir la URL: http://localhost:3000/upload
// 6) Ir a la pestaña Body.
// 7) Seleccionar la opción form-data.
// 8) En Key, escribir exactamente: imagen
// 9) Pasar el tipo de Key de Text a File.
// 10) En Value, elegir una imagen PNG o JPG.
// 11) Hacer clic en Send.
// 12) Respuesta esperada: status 201 con datos de la imagen.
// 13) Revisar uploads: el archivo tiene timestamp y extensión.
//     Ahora sí se puede abrir desde VS Code.
// 14) Prueba de filtro: enviar un PDF o TXT.
//     Se rechaza por el fileFilter.
// 15) Prueba de límite: imagen de más de 2 MB.
//     Se rechaza por limits.fileSize.
// 16) Prueba de campo: usar otra Key, ej: archivo.
//     Multer responde error "Unexpected field".
// En 14-16 la respuesta es status 400 con JSON.
// Lo resuelve el middleware de errores de arriba.
// 17) Prueba sin archivo: enviar Body vacío.
//     Respuesta esperada: status 400 con mensaje de error.
