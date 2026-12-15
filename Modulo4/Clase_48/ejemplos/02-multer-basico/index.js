// Importamos Express para crear el servidor HTTP
import express from "express";
// Importamos multer: middleware que procesa formularios multipart/form-data (subida de archivos)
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
// Creamos la aplicación de Express
const app = express();
// Puerto donde va a escuchar el servidor
const PORT = 3000;

// En ES Modules no existen __filename ni __dirname: los reconstruimos
// import.meta.url es la URL de este archivo → ruta
const __filename = fileURLToPath(import.meta.url);
// Nos quedamos con la carpeta donde está este index.js
const __dirname = dirname(__filename);

// Ruta absoluta a "uploads", donde se guardan los archivos subidos
const UPLOADS_DIR = path.join(__dirname, "uploads");
// Mostramos la ruta por consola para verificar dónde se guardan
console.log(UPLOADS_DIR);

// Creamos la carpeta "uploads" si no existe.
// recursive: true evita el error si ya existe
// y además crea las carpetas intermedias que falten
await fs.mkdir(UPLOADS_DIR, { recursive: true });

// ============================================================
// 📂 CONFIGURACIÓN DE MULTER (modo simple con "dest")
// ============================================================

// Multer en modo simple: solo indicamos la carpeta destino.
// Con "dest", guarda con nombre aleatorio y SIN extensión
const upload = multer({ dest: UPLOADS_DIR });

// Ruta POST /upload. upload.any() acepta archivos de cualquier campo
// y los deja disponibles en req.files (un array)
app.post("/upload", upload.any(), (req, res) => {
  // Si no llegó ningún archivo, respondemos 400 (Bad Request)
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: "No se escribio ningun archivo" });
  }
  // Tomamos el primer archivo recibido
  const archivo = req.files[0];
  // Mostramos por consola la info que multer armó del archivo
  console.log("archivo recibido: ", archivo);

  // Respondemos 201 (Created) con los datos más importantes del archivo
  res.status(201).json({
    mensaje: "Archivo recibido",
    campo: archivo.fieldname, // nombre del campo del formulario (ej: "archivo")
    nombreGuardado: archivo.filename, // nombre aleatorio con el que multer lo guardó en disco
    tipo: archivo.mimetype, // tipo MIME del archivo (ej: "image/png")
    ruta: archivo.path, // ruta completa donde quedó guardado
  });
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
//    npm run 02
//    (o también: node ejemplos/02-multer-basico/index.js)
// 3) En Postman, crear una nueva request.
// 4) Elegir el método POST.
// 5) Escribir la URL: http://localhost:3000/upload
// 6) Ir a la pestaña Body.
// 7) Seleccionar la opción form-data.
// 8) En Key, escribir un nombre, ej: archivo.
// 9) Pasar el tipo de Key de Text a File.
// 10) En Value, elegir un archivo de tu PC.
// 11) Hacer clic en Send.
// 12) Respuesta esperada: status 201 con datos del archivo.
// 13) Revisar la carpeta uploads: aparece el archivo nuevo.
//     Ojo: tiene nombre aleatorio y no tiene extensión.
//     Por eso VS Code no lo abre como imagen.
//     Truco: renombrarlo agregando la extensión (ej: .png).
//     Solución real: diskStorage, ver ejemplo 03-multer-filtros.
// 14) Prueba de error: enviar Body vacío, sin archivo.
//     Respuesta esperada: status 400 con mensaje de error.
