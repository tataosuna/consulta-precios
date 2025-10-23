// src/services/api.js
import axios from 'axios';


// Base URL configurable vía environment variable REACT_APP_API_URL
const API_BASE = process.env.REACT_APP_API_URL || null;
const USE_PROXY = (process.env.REACT_APP_USE_PROXY || 'true').toLowerCase() === 'true';
const ENV_ID_EMISOR = process.env.REACT_APP_ID_EMISOR || '358431';
const USE_MOCK = (process.env.REACT_APP_USE_MOCK || 'false').toLowerCase() === 'true';
const API_TIMEOUT = Number(process.env.REACT_APP_API_TIMEOUT || 10000);
const API_RETRY = Number(process.env.REACT_APP_API_RETRY || 3);
const RETRY_BACKOFF_MS = Number(process.env.REACT_APP_RETRY_BACKOFF_MS || 500);

// Helper: ejecutar una función async que realiza una petición axios con reintentos
const axiosRequestWithRetry = async (fn, retries = API_RETRY) => {
  let attempt = 0;
  let lastErr;
  while (attempt < retries) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      attempt += 1;
      const backoff = RETRY_BACKOFF_MS * attempt;
      // Si es error del servidor (4xx/5xx) no reintentar en la mayoría de los casos
      const status = err?.response?.status;
      if (status && status >= 400 && status < 500) {
        throw err; // error del cliente, abortar
      }
      if (attempt < retries) {
        // esperar antes de reintentar
        await new Promise(r => setTimeout(r, backoff));
      }
    }
  }
  throw lastErr;
};

// --- SIMULACIÓN DE BASE DE DATOS DE PRODUCTOS (fallback) ---
const mockProducts = [
  { id: 'sku-001', name: 'Leche Entera Soprole 1L', price: 950, image: 'https://picsum.photos/id/292/400/300', barcode: '780000000001' },
  { id: 'sku-002', name: 'Pan de Molde Blanco Ideal', price: 1800, image: 'https://picsum.photos/id/30/400/300', barcode: '780000000002' },
  { id: 'sku-003', name: 'Huevos Blancos (Docena)', price: 2500, image: 'https://picsum.photos/id/431/400/300', barcode: '780000000003' },
  { id: 'sku-004', name: 'Queso Gauda Laminado 250g', price: 3100, image: 'https://picsum.photos/id/319/400/300', barcode: '780000000004' },
  { id: 'sku-005', name: 'Jamón Serrano 100g', price: 2990, image: 'https://picsum.photos/id/488/400/300', barcode: '780000000005' },
  { id: 'sku-006', name: 'Yogurt Natural Griego 150g', price: 550, image: 'https://picsum.photos/id/326/400/300', barcode: '780000000006' },
  { id: 'sku-007', name: 'Bebida Coca-Cola Original 1.5L', price: 1500, image: 'https://picsum.photos/id/102/400/300', barcode: '780000000007' },
];

/**
 * Descarga todos los productos del endpoint real usando paginación por lotes.
 * onProgress(indiceActual, total) es opcional y se llama después de cada lote.
 */
export const fetchAllProducts = async (idProducto) => {
  if (!API_BASE || USE_MOCK) {
    // En modo mock devolvemos el conjunto local
    return mockProducts;
  }
debugger
  const url = USE_PROXY ? `/StockApiRest/v1/productos/obtenerProductos` : `${API_BASE.replace(/\/$/, '')}/StockApiRest/v1/productos/obtenerProductos`;
  const batchSize = Number(process.env.REACT_APP_BATCH_SIZE || 100);

  // Busca fecha guardada o usa la por defecto
  const storedFecha = localStorage.getItem("fechaModificacion") || "20000101";

  const params = {
    idProducto: idProducto,
    fechaModificacion: storedFecha,
    horaModificacion: "000000",
    idDeposito: Number(process.env.REACT_APP_DEFAULT_ID_DEPOSITO || 1),
    idLp: Number(process.env.REACT_APP_DEFAULT_ID_LP || 6),
    desde: 0,
    cantidad: batchSize,
  };

  let desde = Number(process.env.REACT_APP_DEFAULT_DESDE || 0);
  let totalRegistros = null;
  const allProducts = [];

    params.desde = desde;
    params.cantidad = batchSize;
    // Hacer la petición con timeout y reintentos
    let respPage;
    try {
      respPage = await axiosRequestWithRetry(() => axios.get(url, { params, timeout: API_TIMEOUT, headers: { Accept: 'application/json' }, withCredentials: true }), API_RETRY);
      // Log response for debugging
      console.debug('fetchAllProducts: page response', { url, params, status: respPage.status, dataSample: respPage.data && (respPage.data.respuesta || respPage.data.productos || respPage.data).slice ? (respPage.data.respuesta || respPage.data.productos || respPage.data).slice(0,1) : respPage.data });
    } catch (err) {
      // Build enriched error so UI can display status and server payload
      const status = err?.response?.status;
      const serverData = err?.response?.data;
      console.error('fetchAllProducts: request failed', { url, params, status, serverData, err });
      const messageParts = [];
      if (status) messageParts.push(`HTTP ${status}`);
      if (serverData && (serverData.mensaje || serverData.message)) messageParts.push(String(serverData.mensaje || serverData.message));
      const message = messageParts.length ? `Error al descargar productos: ${messageParts.join(' - ')}` : 'Error al descargar productos (network or server).';
      const error = new Error(message);
      // attach telemetry fields
      error.status = status || null;
      error.serverData = serverData || null;
      error.url = url;
      error.params = { ...params };
      error.axiosError = err;
      throw error;
    }
    const pageRaw = respPage.data;
    let pageItems = [];
    if (pageRaw && pageRaw.respuesta && Array.isArray(pageRaw.respuesta.coleccion)) {
      pageItems = pageRaw.respuesta.coleccion;
      if (totalRegistros === null) totalRegistros = Number(pageRaw.respuesta.totalRegistros || pageRaw.respuesta.total || null);
    } else if (Array.isArray(pageRaw)) {
      pageItems = pageRaw;
    } else if (Array.isArray(pageRaw.productos)) {
      pageItems = pageRaw.productos;
    } else if (Array.isArray(pageRaw.respuesta)) {
      pageItems = pageRaw.respuesta;
    }

    const normalizedPage = pageItems.map(p => {
      const image = (p.coleccionArchivos && p.coleccionArchivos[0] && p.coleccionArchivos[0].link) || p.imagen || p.urlImagen || 'https://cdn-icons-png.flaticon.com/512/85/85488.png';
      const price = (p.coleccionListaPrecios && p.coleccionListaPrecios[0] && p.coleccionListaPrecios[0].precioUnitario) || p.precio || p.price || 0;
      let barcode = p.codigoBarras || p.barcode || p.ean || p.codigoBarra || p.codBarras || '';
      if (!barcode && Array.isArray(p.datosAdicionales)) {
        const found = p.datosAdicionales.find(d => d.nombre?.toLowerCase()?.includes('bar') || d.clave?.toLowerCase()?.includes('bar') || d.key?.toLowerCase()?.includes('bar'));
        if (found) barcode = found.valor || found.valorTexto || found.value || '';
      }
      return {
        id: p.idProducto || p.id || p.sku || String(p.id),
        name: p.nombre || p.descripcion || p.name || '',
        price,
        image,
        barcode,
      };
    });

    allProducts.push(...normalizedPage);

  return allProducts;
};

/**
 * Llama al endpoint de login de la API real si `REACT_APP_API_URL` está configurada.
 * Si no, usa la simulación local.
 * Parámetros: (rut/idEmisor, username, password)
 */
export const loginApi = async (rutOrIdEmisor, username, password) => {
  const idEmisor = rutOrIdEmisor || ENV_ID_EMISOR;
  if (API_BASE && !USE_MOCK) {
  const url = USE_PROXY ? `/StockApiRest/v1/auth/login` : `${API_BASE.replace(/\/$/, '')}/StockApiRest/v1/auth/login`;
    const body = { idEmisor, username, password };
    try {
      const resp = await axiosRequestWithRetry(() => axios.post(url, body, 
        { headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, timeout: API_TIMEOUT, withCredentials: true }),
         API_RETRY);
      return resp.data;
    } catch (err) {
      // Mejor manejo de errores para diferenciar fallos de transporte y respuestas del servidor
      if (err.response) {
        console.error('loginApi: server responded with error', { status: err.response.status, data: err.response.data });
        // Intentar extraer mensaje de error provisto por la API
        const serverMessage = err.response.data?.mensaje || err.response.data?.message || JSON.stringify(err.response.data);
        const status = err.response.status;
        const error = new Error(`Login fallido (${status}): ${serverMessage}`);
        // Adjuntar información adicional al error
        error.status = status;
        error.serverData = err.response.data;
        throw error;
      } else if (err.request) {
        console.error('loginApi: no response received', { url, body, err });
        const error = new Error('No hay respuesta del servidor de login (posible problema de red/HTTP2).');
        error.request = err.request;
        throw error;
      } else {
        console.error('loginApi: unexpected error', err);
        throw err;
      }
    }
  }

  // Fallback local (mocks)
  console.log('Intentando autenticar (mock) con:', { idEmisor, username, password });
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (username === 'usuario1' && password === 'pass123') {
        resolve({ success: true, token: 'fake-jwt-token-12345', user: { name: 'Juan Pérez' } });
      }
      // Permitimos también el usuario admin en modo mock para pruebas
      if (username === 'admin') {
        resolve({ success: true, token: 'fake-jwt-token-admin', user: { name: 'admin' } });
      }
      reject(new Error('Usuario o contraseña incorrectos (mock).'));
    }, 800);
  });
};

/**
 * Busca productos en la API real usando el endpoint `obtenerProductos` si está disponible.
 * Si no hay API configurada, usa el mock local.
 * La búsqueda se realiza por nombre, id o barcode (código de barras).
 */
export const searchProductsApi = async (searchTerm) => {
  if (!searchTerm) return [];

  const q = String(searchTerm).trim();
  const searchLower = q.toLowerCase();
  const numericSearch = q.replace(/\s+/g, '');

  try {
    debugger
    // Obtener y parsear productos desde sessionStorage
    const productsFromStorage = await fetchAllProducts(searchTerm);
    sessionStorage.setItem("products", JSON.stringify(productsFromStorage));
    const storedData = sessionStorage.getItem("products");
    if (!storedData) {
      console.warn("⚠️ No hay productos guardados en sessionStorage.");
      return [];
    }

    const allProducts = JSON.parse(storedData);

    // Buscar coincidencia exacta por código de barras
    const byBarcode = allProducts.filter(
      (p) => p.barcode && String(p.barcode).replace(/\s+/g, '') === numericSearch
    );
    if (byBarcode.length > 0) return byBarcode;

    // Buscar coincidencias parciales por nombre, id o barcode
    const filtered = allProducts.filter((p) =>
      (String(p.id).toLowerCase() === searchLower) || 
      (String(p.codBarras).toLowerCase() === searchLower)
    );

    return filtered;
  } catch (error) {
    console.error("❌ Error leyendo productos desde sessionStorage:", error);
    return [];
  }
};
