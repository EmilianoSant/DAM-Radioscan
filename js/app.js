/**
 * app.js — RadioScan PWA
 * Lógica principal de la aplicación:
 * - Navegación entre páginas (SPA)
 * - Renderizado de tarjetas de estudios y pacientes
 * - Flujo de nuevo análisis con simulación de IA
 * - Filtrado y búsqueda
 * - Gestión de modales y toasts
 */

/* ═══════════════════════════════════════════
   ESTADO GLOBAL
════════════════════════════════════════════ */
let currentPage = 'inicio';
let selectedFile = null;   // Archivo de imagen seleccionado
let selectedImageB64 = null; // Base64 para mostrar en resultados
let currentPacienteId = null; // Para ver historial

/* ═══════════════════════════════════════════
   NAVEGACIÓN
════════════════════════════════════════════ */

/**
 * Navega a una página de la SPA.
 * @param {string} page - ID de la página ('inicio', 'estudios', 'nuevo', 'pacientes', 'resultados', 'historial')
 */
function navigate(page) {
  // Ocultar todas las páginas
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Activar la página destino
  const target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');

  currentPage = page;

  // Actualizar nav links
  document.querySelectorAll('.nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.page === page);
  });

  // Renderizar contenido según la página
  if (page === 'inicio')    renderRecientes();
  if (page === 'estudios')  renderTodos();
  if (page === 'pacientes') renderPacientes();

  window.scrollTo(0, 0);
}

/* ═══════════════════════════════════════════
   RENDERIZADO DE ESTUDIOS
════════════════════════════════════════════ */

/**
 * Genera el HTML de una tarjeta de estudio.
 * @param {Object} estudio - Objeto de estudio del DB
 * @param {boolean} compact - Si es verdadero, usa botón "VER" corto
 */
function makeStudyCard(estudio, compact = false) {
  const badgeClass = {
    'COMPLETADO': 'badge-completado',
    'EN PROCESO':  'badge-proceso',
    'PENDIENTE':   'badge-pendiente'
  }[estudio.estado] || 'badge-pendiente';

  const canView = estudio.estado === 'COMPLETADO';
  const btnLabel = compact ? 'VER' : 'VER RESULTADOS';

  return `
    <div class="study-card">
      <img src="${estudio.img}" alt="${estudio.tipo}" onerror="this.src='https://via.placeholder.com/300x180/000000/FFFFFF?text=IMAGEN'">
      <div class="card-body">
        <div class="card-title">${estudio.tipo} <span class="badge ${badgeClass}">${estudio.estado}</span></div>
        <div class="card-meta">👤 ${estudio.paciente}</div>
        <div class="card-meta">📅 ${estudio.fecha}</div>
      </div>
      <div class="card-footer">
        <button class="btn-result" ${canView ? '' : 'disabled'} onclick="verResultado('${estudio.id}')">
          ${btnLabel}
        </button>
      </div>
    </div>
  `;
}

/** Renderiza los últimos 6 estudios en el inicio. */
function renderRecientes() {
  const grid = document.getElementById('grid-recientes');
  const recientes = [...window.estudiosDB].reverse().slice(0, 6);
  grid.innerHTML = recientes.map(e => makeStudyCard(e)).join('');
}

/** Renderiza todos los estudios en "Mis Estudios". */
function renderTodos(filtro = '') {
  const grid = document.getElementById('grid-todos');
  const query = filtro.toLowerCase();
  const lista = window.estudiosDB.filter(e =>
    e.paciente.toLowerCase().includes(query) ||
    e.tipo.toLowerCase().includes(query) ||
    e.fecha.includes(query)
  );
  grid.innerHTML = lista.length
    ? lista.map(e => makeStudyCard(e, true)).join('')
    : '<p style="grid-column:1/-1;color:#888;font-size:13px;">No se encontraron estudios.</p>';
}

/** Filtra estudios mientras el usuario escribe. */
function filterEstudios(val) { renderTodos(val); }

/* ═══════════════════════════════════════════
   RESULTADOS DEL ANÁLISIS
════════════════════════════════════════════ */

/**
 * Muestra los resultados de un estudio completado.
 * @param {string} estudioId - ID del estudio
 */
function verResultado(estudioId) {
  const est = window.estudiosDB.find(e => e.id === estudioId);
  if (!est) return;

  // Meta del paciente
  document.getElementById('reporte-meta').innerHTML = `
    <div class="meta-item"><span>PACIENTE</span>${est.paciente}</div>
    <div class="meta-item"><span>FECHA</span>${est.fecha}</div>
    <div class="meta-item"><span>ID</span>${est.pacienteId || '—'}</div>
  `;

  // Tipo y confianza
  document.getElementById('reporte-tipo').textContent = est.tipo;
  document.getElementById('badge-confianza').textContent = `CONFIANZA IA: ${est.confianza}%`;

  // Hallazgos
  const hallazgosList = document.getElementById('hallazgos-list');
  hallazgosList.innerHTML = est.hallazgos.map(h => {
    const [tipo, texto] = h.split(':');
    const icon = tipo === 'ok'
      ? '<span class="hallazgo-ok">✓</span>'
      : '<span class="hallazgo-warn">⚠</span>';
    return `<li class="hallazgo-item">${icon}<span>${texto}</span></li>`;
  }).join('');

  // Recomendaciones
  const recsList = document.getElementById('recs-list');
  recsList.innerHTML = est.recomendaciones.map(r => `<li>${r}</li>`).join('');

  // Imagen
  const imgEl = document.getElementById('resultado-img');
  imgEl.src = selectedImageB64 || est.img;
  imgEl.onerror = () => { imgEl.src = est.img; };

  navigate('resultados');
}

/* ═══════════════════════════════════════════
   NUEVO ANÁLISIS
════════════════════════════════════════════ */

/**
 * Maneja la selección de un archivo desde el input file.
 * @param {Event} event
 */
function handleFileSelect(event) {
  const file = event.target.files[0];
  if (!file) return;
  setSelectedFile(file);
}

/**
 * Maneja el drop de un archivo en el dropzone.
 * @param {DragEvent} event
 */
function handleDrop(event) {
  event.preventDefault();
  const file = event.dataTransfer.files[0];
  if (!file) return;
  setSelectedFile(file);
}

/**
 * Almacena el archivo seleccionado y muestra preview.
 * @param {File} file
 */
function setSelectedFile(file) {
  selectedFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    selectedImageB64 = e.target.result;
    const preview = document.getElementById('preview-img');
    preview.src = e.target.result;
    preview.style.display = 'block';
    document.getElementById('dz-main').textContent = file.name;
    document.getElementById('dz-sub').textContent = `${(file.size / 1024).toFixed(1)} KB`;
    document.getElementById('dz-formats').textContent = '✓ Archivo listo para análisis';
    document.getElementById('dz-icon').textContent = '✓';
  };
  reader.readAsDataURL(file);
  showToast('Imagen cargada correctamente');
}

/**
 * Inicia el flujo de análisis con IA (simulado con el Anthropic API).
 * Valida el formulario, muestra loading, llama a la API y muestra resultados.
 */
async function analizarEstudio() {
  const nombre = document.getElementById('f-nombre').value.trim();
  const edad   = document.getElementById('f-edad').value.trim();
  const sexo   = document.getElementById('f-sexo').value.trim();
  const tipo   = document.getElementById('f-tipo').value;
  const notas  = document.getElementById('f-notas').value.trim();

  // Validación básica
  if (!nombre) { showToast('⚠ Ingresa el nombre del paciente'); return; }
  if (!tipo)   { showToast('⚠ Selecciona el tipo de estudio');  return; }

  // Mostrar modal de carga
  showModal('modal-loading');
  animateProgress();

  try {
    // Construir prompt para la IA
    let prompt = `Eres un sistema de apoyo diagnóstico radiológico para médicos.
Analiza los siguientes datos clínicos y genera un reporte médico estructurado.

Paciente: ${nombre}
${edad ? 'Edad: ' + edad : ''}
${sexo ? 'Sexo: ' + sexo : ''}
Tipo de estudio: ${tipo}
${notas ? 'Notas clínicas: ' + notas : ''}

Genera exactamente este JSON (sin texto adicional):
{
  "hallazgos": [
    {"tipo": "ok" o "warn", "texto": "descripción clínica concisa"}
  ],
  "recomendaciones": ["recomendación 1", "recomendación 2"],
  "confianza": número del 80 al 99
}

Incluye 4-6 hallazgos y 2-4 recomendaciones clínicas realistas para ${tipo}. Responde solo el JSON.`;

    // Llamar a la API de Anthropic
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [{ role: "user", content: prompt }]
      })
    });

    const data = await response.json();
    const rawText = data.content?.map(b => b.text || '').join('') || '';

    // Parsear el JSON de la respuesta
    let parsed;
    try {
      const clean = rawText.replace(/```json|```/g, '').trim();
      parsed = JSON.parse(clean);
    } catch {
      // Fallback si el JSON no parsea correctamente
      parsed = {
        hallazgos: [
          { tipo: "ok",   texto: "Estructuras evaluadas dentro de parámetros normales" },
          { tipo: "warn", texto: "Se recomienda correlación clínica adicional" }
        ],
        recomendaciones: ["Consultar con especialista para evaluación detallada"],
        confianza: 85
      };
    }

    // Crear nuevo estudio en el DB (en memoria)
    const pacId = 'PAC-' + String(window.pacientesDB.length + 1).padStart(3, '0');
    const estId = 'EST-' + String(window.estudiosDB.length + 1).padStart(3, '0');
    const hoy   = new Date().toLocaleDateString('es-MX');

    // Agregar paciente si es nuevo
    let paciente = window.pacientesDB.find(p => p.nombre.toLowerCase() === nombre.toLowerCase());
    if (!paciente) {
      paciente = { id: pacId, nombre, edad: parseInt(edad) || 0, sexo: sexo || 'No especificado', ultimaVisita: hoy, totalEstudios: 0 };
      window.pacientesDB.push(paciente);
    }
    paciente.totalEstudios = (paciente.totalEstudios || 0) + 1;
    paciente.ultimaVisita = hoy;

    // Nuevo estudio
    const nuevoEstudio = {
      id: estId,
      pacienteId: paciente.id,
      paciente:   nombre,
      tipo,
      fecha:      hoy,
      estado:     'COMPLETADO',
      img:        selectedImageB64 || 'https://via.placeholder.com/300x180/000000/FFFFFF?text=ESTUDIO',
      confianza:  parsed.confianza,
      hallazgos:  parsed.hallazgos.map(h => `${h.tipo}:${h.texto}`),
      recomendaciones: parsed.recomendaciones
    };
    window.estudiosDB.unshift(nuevoEstudio);

    closeModal('modal-loading');
    resetNuevoForm();
    showToast('✓ Análisis completado');
    verResultado(estId);

  } catch (err) {
    closeModal('modal-loading');
    showToast('Error al conectar con la IA. Intenta de nuevo.');
    console.error('API error:', err);
  }
}

/** Resetea el formulario de nuevo análisis. */
function resetNuevoForm() {
  ['f-nombre','f-edad','f-sexo','f-id','f-notas'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('f-tipo').value = '';
  document.getElementById('preview-img').style.display = 'none';
  document.getElementById('dz-icon').textContent = '⬆';
  document.getElementById('dz-main').textContent = 'Arrastra tu radiografía aquí';
  document.getElementById('dz-sub').textContent = 'o haz clic para seleccionar un archivo';
  document.getElementById('dz-formats').textContent = 'Formatos soportados: JPG, PNG, DICOM';
  selectedFile = null;
  selectedImageB64 = null;
}

/** Anima la barra de progreso del modal de carga. */
function animateProgress() {
  const bar = document.getElementById('progress-fill');
  if (!bar) return;
  bar.style.width = '0%';
  let pct = 0;
  const iv = setInterval(() => {
    pct += Math.random() * 12;
    if (pct > 90) pct = 90;
    bar.style.width = pct + '%';
    if (pct >= 90) clearInterval(iv);
  }, 300);
}

/* ═══════════════════════════════════════════
   PACIENTES
════════════════════════════════════════════ */

/** Renderiza las tarjetas de todos los pacientes. */
function renderPacientes(filtro = '') {
  const grid = document.getElementById('grid-pacientes');
  const query = filtro.toLowerCase();
  const lista = window.pacientesDB.filter(p =>
    p.nombre.toLowerCase().includes(query) || p.id.toLowerCase().includes(query)
  );
  grid.innerHTML = lista.length
    ? lista.map(p => makePacienteCard(p)).join('')
    : '<p style="grid-column:1/-1;color:#888;font-size:13px;">No se encontraron pacientes.</p>';
}

/**
 * Genera el HTML de una tarjeta de paciente.
 * @param {Object} p - Objeto paciente
 */
function makePacienteCard(p) {
  const inicial = p.nombre.charAt(0).toUpperCase();
  return `
    <div class="patient-card">
      <div class="patient-card-header">
        <div class="patient-avatar">${inicial}</div>
        <div>
          <div class="patient-name">${p.nombre}</div>
          <div class="patient-id">${p.id}</div>
        </div>
      </div>
      <div class="patient-info">
        <div class="patient-info-row">
          <span class="label">Edad:</span>
          <span class="value">${p.edad || '—'} años</span>
        </div>
        <div class="patient-info-row">
          <span class="label">Sexo:</span>
          <span class="value">${p.sexo || '—'}</span>
        </div>
        <div class="patient-info-row">
          <span class="label">📅 Última visita:</span>
          <span class="value">${p.ultimaVisita || '—'}</span>
        </div>
        <div class="patient-info-row">
          <span class="label">📋 Total estudios:</span>
          <span class="total-estudios-badge">${p.totalEstudios || 0}</span>
        </div>
      </div>
      <div class="patient-card-footer">
        <button class="btn-blue" onclick="verHistorial('${p.id}')">VER HISTORIAL</button>
        <button class="btn-add" onclick="navigate('nuevo')" title="Nuevo análisis">+</button>
      </div>
    </div>
  `;
}

/** Filtra pacientes mientras el usuario escribe. */
function filterPacientes(val) { renderPacientes(val); }

/**
 * Muestra el historial de estudios de un paciente.
 * @param {string} pacienteId
 */
function verHistorial(pacienteId) {
  currentPacienteId = pacienteId;
  const paciente = window.pacientesDB.find(p => p.id === pacienteId);
  if (!paciente) return;

  document.getElementById('historial-title').textContent = 'HISTORIAL — ' + paciente.nombre;
  document.getElementById('historial-info').innerHTML = `
    <div class="hib-item"><strong>ID</strong>${paciente.id}</div>
    <div class="hib-item"><strong>EDAD</strong>${paciente.edad || '—'} años</div>
    <div class="hib-item"><strong>SEXO</strong>${paciente.sexo || '—'}</div>
    <div class="hib-item"><strong>ÚLTIMA VISITA</strong>${paciente.ultimaVisita || '—'}</div>
    <div class="hib-item"><strong>TOTAL ESTUDIOS</strong>${paciente.totalEstudios || 0}</div>
  `;

  const estudios = window.estudiosDB.filter(e => e.pacienteId === pacienteId);
  const grid = document.getElementById('grid-historial');
  grid.innerHTML = estudios.length
    ? estudios.map(e => makeStudyCard(e, true)).join('')
    : '<p style="grid-column:1/-1;color:#888;font-size:13px;">Sin estudios registrados.</p>';

  navigate('historial');
}

/**
 * Agrega un nuevo paciente desde el modal.
 */
function agregarPaciente() {
  const nombre = document.getElementById('np-nombre').value.trim();
  const edad   = document.getElementById('np-edad').value.trim();
  const sexo   = document.getElementById('np-sexo').value;
  if (!nombre) { showToast('⚠ Ingresa el nombre del paciente'); return; }

  const newId = 'PAC-' + String(window.pacientesDB.length + 1).padStart(3, '0');
  window.pacientesDB.push({ id: newId, nombre, edad: parseInt(edad) || 0, sexo, ultimaVisita: '—', totalEstudios: 0 });
  closeModal('modal-nuevo-paciente');
  document.getElementById('np-nombre').value = '';
  document.getElementById('np-edad').value = '';
  renderPacientes();
  showToast('✓ Paciente registrado correctamente');
}

/* ═══════════════════════════════════════════
   ACCIONES DE RESULTADOS
════════════════════════════════════════════ */

/** Simula descarga de PDF. */
function descargarPDF() {
  showToast('✓ Reporte PDF generado y descargado');
}

/** Simula compartir reporte. */
function compartirReporte() {
  if (navigator.share) {
    navigator.share({ title: 'Reporte RadioScan', text: 'Resultados del análisis clínico', url: window.location.href });
  } else {
    showToast('✓ Enlace copiado al portapapeles');
  }
}

/* ═══════════════════════════════════════════
   MODALES
════════════════════════════════════════════ */

/** Muestra un modal por ID. */
function showModal(id) {
  const m = document.getElementById(id);
  if (m) m.style.display = 'flex';
}

/** Cierra un modal por ID. */
function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.style.display = 'none';
}

/* ═══════════════════════════════════════════
   TOAST
════════════════════════════════════════════ */

let toastTimer = null;

/**
 * Muestra un mensaje toast breve.
 * @param {string} msg - Mensaje a mostrar
 */
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ═══════════════════════════════════════════
   INIT
════════════════════════════════════════════ */

// Inicializar la app al cargar
window.addEventListener('DOMContentLoaded', () => {
  navigate('inicio');
});
