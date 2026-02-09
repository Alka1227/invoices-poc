# Invoice Parser

Aplicación web completa para procesar facturas usando Google Cloud Document AI Invoice Parser. Extrae automáticamente hasta ~46 entidades de facturas sin necesidad de plantillas específicas o entrenamiento previo.

## Características

- ✅ Procesamiento automático de facturas (PDF, JPG, PNG)
- ✅ Extracción de ~46 campos incluyendo:
  - Número de factura
  - Información del proveedor
  - Fechas de emisión y vencimiento
  - Importes (total, neto, impuestos)
  - Líneas de ítems
  - Y más...
- ✅ Interfaz web moderna y responsive
- ✅ Visualización de confianza por campo
- ✅ Descarga de resultados en JSON
- ✅ API REST para integración

## Requisitos Previos

1. **Cuenta de Google Cloud Platform**
   - Proyecto creado en [Google Cloud Console](https://console.cloud.google.com)
   - API de Document AI habilitada
   - API de Cloud Storage habilitada (opcional, para procesamiento por lotes)

2. **Processor de Invoice Parser creado**
   - Ve a Document AI → Processors Gallery
   - Busca "Invoice Parser" y crea un procesador
   - Copia el Processor ID

3. **Credenciales de servicio**
   - Crea una cuenta de servicio en Google Cloud Console
   - Descarga el archivo JSON de credenciales
   - Guarda la ruta al archivo

4. **Node.js y npm**
   - Node.js 18+ recomendado
   - npm o yarn

## Instalación

### 1. Clonar o descargar el proyecto

```bash
cd inovices-poc
```

### 2. Configurar Backend

```bash
cd backend
npm install
```

### 3. Configurar Frontend

```bash
cd ../frontend
npm install
```

### 4. Configurar Variables de Entorno

Crea un archivo `.env` en la carpeta `backend/` basándote en `.env.example`:

```env
GOOGLE_CLOUD_PROJECT_ID=tu-project-id
GOOGLE_CLOUD_LOCATION=us
DOCUMENT_AI_PROCESSOR_ID=tu-processor-id
GOOGLE_APPLICATION_CREDENTIALS=ruta/a/credentials.json
PORT=3001
FRONTEND_URL=http://localhost:3000
```

**Importante:** Reemplaza los valores con tus credenciales reales de Google Cloud.

## Uso

### Desarrollo

1. **Iniciar el Backend:**

```bash
cd backend
npm run dev
```

El backend estará disponible en `http://localhost:3001`

2. **Iniciar el Frontend:**

En otra terminal:

```bash
cd frontend
npm run dev
```

El frontend estará disponible en `http://localhost:3000`

### Producción

1. **Compilar Backend:**

```bash
cd backend
npm run build
npm start
```

2. **Compilar Frontend:**

```bash
cd frontend
npm run build
```

Los archivos compilados estarán en `frontend/dist/`. Puedes servirlos con cualquier servidor estático o integrarlos con tu backend.

## Estructura del Proyecto

```
inovices-poc/
├── backend/              # API REST en Node.js/TypeScript
│   ├── src/
│   │   ├── config/       # Configuración de Google Cloud
│   │   ├── controllers/  # Controladores de la API
│   │   ├── routes/       # Rutas de Express
│   │   ├── services/     # Servicio de Document AI
│   │   ├── middleware/   # Middleware (upload, etc.)
│   │   ├── types/        # Tipos TypeScript
│   │   └── app.ts        # Aplicación Express
│   └── package.json
├── frontend/             # Interfaz web en React/TypeScript
│   ├── src/
│   │   ├── components/   # Componentes React
│   │   ├── services/     # Cliente API
│   │   ├── types/        # Tipos TypeScript
│   │   └── App.tsx
│   └── package.json
├── .env.example          # Ejemplo de variables de entorno
└── README.md
```

## API Endpoints

### POST `/api/invoices/process`

Procesa un archivo de factura y retorna los campos extraídos.

**Request:**
- Content-Type: `multipart/form-data`
- Body: archivo con nombre `invoice` (PDF, JPG, o PNG)
- Tamaño máximo: 10MB

**Response:**
```json
{
  "success": true,
  "data": {
    "invoiceNumber": "INV-2024-001",
    "supplierName": "Acme Corp",
    "invoiceDate": "2024-01-15",
    "totalAmount": {
      "amount": 1250.50,
      "currency": "USD"
    },
    "entities": [...]
  }
}
```

### GET `/health`

Verifica el estado del servidor.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Campos Extraídos

El Invoice Parser puede extraer los siguientes campos (entre otros):

- **Información básica:** Número de factura, fechas, orden de compra
- **Proveedor:** Nombre, dirección, email, teléfono
- **Receptor:** Nombre, dirección
- **Financiero:** Monto total, monto neto, impuestos, tasa de impuesto
- **Líneas de ítems:** Descripción, cantidad, precio unitario, monto por línea
- **Términos:** Términos de pago

Todos los campos incluyen un nivel de confianza (0-1) que indica qué tan seguro está el modelo de la extracción.

## Solución de Problemas

### Error: "GOOGLE_CLOUD_PROJECT_ID environment variable is required"

Asegúrate de que el archivo `.env` existe en la carpeta `backend/` y contiene todas las variables necesarias.

### Error: "Failed to process invoice"

- Verifica que las credenciales de Google Cloud sean correctas
- Asegúrate de que el Processor ID sea válido
- Verifica que la API de Document AI esté habilitada en tu proyecto
- Revisa que el archivo sea un PDF, JPG o PNG válido

### El frontend no se conecta al backend

- Verifica que el backend esté corriendo en el puerto 3001
- Revisa la configuración de CORS en `backend/src/app.ts`
- Verifica la variable `VITE_API_URL` en el frontend si está configurada

## Próximos Pasos

- [ ] Procesamiento por lotes de múltiples facturas
- [ ] Integración con Cloud Storage para archivos grandes
- [ ] Exportación a diferentes formatos (CSV, Excel)
- [ ] Historial de facturas procesadas
- [ ] Validación y corrección manual de campos

## Licencia

ISC

## Contribuciones

Las contribuciones son bienvenidas. Por favor, abre un issue o pull request.
