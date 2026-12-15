// Importamos Express para crear el servidor HTTP
import express from "express";
// express-fileupload: alternativa a multer, más simple de configurar
import fileUpload from "express-fileupload";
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
// 📦 CONFIGURACIÓN DE EXPRESS-FILEUPLOAD
// ============================================================
// Lo registramos como middleware global, para todas las rutas
// Los archivos quedan en req.files, uno por cada campo
app.use(fileUpload());

// ============================================================
// 📤 RUTA DE SUBIDA
// ============================================================
// async porque vamos a usar await con .mv()
app.post("/upload", async (req, res) => {
  // Si no llegó ningún archivo, respondemos 400 (Bad Request)
  if (!req.files || !req.files.photo) {
    return res.status(400).json({ error: "No se subió ningún archivo" });
  }

  // Tomamos el archivo del campo "photo" del formulario
  const archivo = req.files.photo;

  // A diferencia de multer, todavía NO se guardó en disco
  // basename quita carpetas del nombre (evita path traversal: ../)
  const nombreSeguro = path.basename(archivo.name);
  // Ruta final: carpeta uploads + nombre original del archivo
  const rutaFinal = path.join(UPLOADS_DIR, nombreSeguro);

  try {
    // .mv() mueve el archivo a la ruta final (lo guarda)
    await archivo.mv(rutaFinal);

    // Respondemos 201 (Created) con los datos del archivo
    res.status(201).json({
      mensaje: "Archivo recibido",
      nombre: archivo.name, // nombre original: se conserva tal cual
      tipo: archivo.mimetype, // tipo MIME (ej: "image/png")
      tamaño: `${(archivo.size / 1024).toFixed(2)} KB`, // bytes pasados a KB
      ruta: rutaFinal, // dónde quedó guardado en el servidor
    });
  } catch (error) {
    // Si falla el guardado, respondemos 500 (error del servidor)
    res.status(500).json({ error: "No se pudo guardar el archivo" });
  }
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
//    npm run 04
//    (o también: node ejemplos/04-express-fileupload/index.js)
// 3) En Postman, crear una nueva request.
// 4) Elegir el método POST.
// 5) Escribir la URL: http://localhost:3000/upload
// 6) Ir a la pestaña Body.
// 7) Seleccionar la opción form-data.
// 8) En Key, escribir exactamente: photo
// 9) Pasar el tipo de Key de Text a File.
// 10) En Value, elegir cualquier archivo de tu PC.
// 11) Hacer clic en Send.
// 12) Respuesta esperada: status 201 con datos del archivo.
// 13) Revisar uploads: el archivo conserva su nombre original.
//     Ojo: si subís otro igual, se sobrescribe.
// 14) Prueba sin archivo: enviar Body vacío.
//     Respuesta esperada: status 400 con mensaje de error.
// 15) Prueba de campo: usar otra Key, ej: archivo.
//     También responde 400: no encuentra req.files.photo.
// Comparación con multer: menos configuración, pero sin filtros.
// Para validar tipo o tamaño hay que hacerlo a mano.
