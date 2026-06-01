/**
 * data.js — Datos  para RadioScan
 * Contiene pacientes y estudios de demostración.
 */

// ─── IMÁGENES PLACEHOLDER (radiografías reales de dominio público / Unsplash) ───
const IMGS = {
  torax1:   "https://upload.wikimedia.org/wikipedia/commons/c/ca/Chest_radiograph_of_a_lung_with_Kerley_B_lines.jpg",
  torax2:   "https://upload.wikimedia.org/wikipedia/commons/5/53/Medical_X-Ray_imaging_HLD04_nevit.jpg",
  mano:     "https://upload.wikimedia.org/wikipedia/commons/3/32/Human-Hands-Front-Back.jpg",
  craneo:   "https://upload.wikimedia.org/wikipedia/commons/6/65/X-ray_of_ground_glass_density_of_the_skull_by_renal_osteodystrophy.jpg",
  columna:  "https://upload.wikimedia.org/wikipedia/commons/a/ae/Lumbar_MRI_t2-tse-rst-sagittal_05.jpg",
  mri:      "https://upload.wikimedia.org/wikipedia/commons/3/36/MRI_head_side.jpg",
  tomo:     "https://upload.wikimedia.org/wikipedia/commons/3/34/CT_scan_of_a_pacchionian_body_-_transverse_plane.jpg",
};

// ─── PACIENTES ───
window.pacientesDB = [
  { id: "PAC-001", nombre: "María González", edad: 45, sexo: "Femenino",  ultimaVisita: "22/5/2026" },
  { id: "PAC-002", nombre: "Juan Pérez",      edad: 52, sexo: "Masculino", ultimaVisita: "20/5/2026" },
  { id: "PAC-003", nombre: "Ana Martínez",    edad: 38, sexo: "Femenino",  ultimaVisita: "21/5/2026" },
  { id: "PAC-004", nombre: "Carlos López",    edad: 61, sexo: "Masculino", ultimaVisita: "21/5/2026" },
  { id: "PAC-005", nombre: "Laura Sánchez",   edad: 29, sexo: "Femenino",  ultimaVisita: "22/5/2026" },
  { id: "PAC-006", nombre: "Pedro Ramírez",   edad: 47, sexo: "Masculino", ultimaVisita: "22/5/2026" },
];

// ─── ESTUDIOS ───
window.estudiosDB = [
  { id: "EST-001", pacienteId: "PAC-001", paciente: "María González", tipo: "Radiografía de Tórax",    fecha: "19/5/2026", estado: "COMPLETADO", img: IMGS.torax1,  confianza: 92, hallazgos: ["ok:Campos pulmonares con adecuada transparencia","ok:Silueta cardíaca de tamaño y morfología normal","warn:Pequeña opacidad en lóbulo inferior derecho","ok:Diafragmas bien definidos","ok:No se observan fracturas costales"], recomendaciones: ["Se sugiere realizar seguimiento con nueva radiografía en 2 semanas","Correlación clínica recomendada para la opacidad observada","Considerar tomografía computarizada si los síntomas persisten"] },
  { id: "EST-002", pacienteId: "PAC-002", paciente: "Juan Pérez",     tipo: "Radiografía de Mano",     fecha: "20/5/2026", estado: "COMPLETADO", img: IMGS.mano,   confianza: 88, hallazgos: ["ok:Densidad ósea conservada","warn:Discreta disminución del espacio articular en IFP del 3.° dedo","ok:No se identifican fracturas","ok:Partes blandas sin alteraciones significativas"], recomendaciones: ["Evaluación reumatológica recomendada","Radiografías comparativas en 3 meses","Considerar estudio de densitometría"] },
  { id: "EST-003", pacienteId: "PAC-003", paciente: "Ana Martínez",   tipo: "Resonancia Magnética",    fecha: "21/5/2026", estado: "EN PROCESO",  img: IMGS.mri,   confianza: null, hallazgos: [], recomendaciones: [] },
  { id: "EST-004", pacienteId: "PAC-004", paciente: "Carlos López",   tipo: "Radiografía de Columna",  fecha: "21/5/2026", estado: "PENDIENTE",   img: IMGS.columna, confianza: null, hallazgos: [], recomendaciones: [] },
  { id: "EST-005", pacienteId: "PAC-005", paciente: "Laura Sánchez",  tipo: "Tomografía",              fecha: "22/5/2026", estado: "COMPLETADO", img: IMGS.tomo,  confianza: 95, hallazgos: ["ok:Parénquima cerebral de aspecto normal","ok:Sistema ventricular sin dilatación","ok:No se identifican lesiones ocupantes de espacio","ok:Estructuras de la línea media centradas"], recomendaciones: ["Control clínico en 6 meses","Sin hallazgos agudos que requieran intervención inmediata"] },
  { id: "EST-006", pacienteId: "PAC-006", paciente: "Pedro Ramírez",  tipo: "Radiografía de Tórax",    fecha: "22/5/2026", estado: "COMPLETADO", img: IMGS.torax2, confianza: 90, hallazgos: ["warn:Infiltrado en lóbulo inferior izquierdo compatible con neumonía","ok:Silueta cardíaca en límites normales","ok:No se observa derrame pleural","ok:Tráquea centrada"], recomendaciones: ["Tratamiento antibiótico inmediato recomendado","Control radiológico en 2 semanas","Hospitalización a criterio del médico tratante"] },
  { id: "EST-007", pacienteId: "PAC-002", paciente: "Juan Pérez",     tipo: "Radiografía de Cráneo",   fecha: "18/5/2026", estado: "COMPLETADO", img: IMGS.craneo, confianza: 97, hallazgos: ["ok:Bóveda craneana íntegra","ok:Sin lesiones osteolíticas ni osteoblásticas","ok:Senos paranasales libres","ok:Región selar de morfología normal"], recomendaciones: ["Sin hallazgos patológicos significativos","Control anual de rutina"] },
  { id: "EST-008", pacienteId: "PAC-001", paciente: "María González", tipo: "Tomografía",              fecha: "17/5/2026", estado: "COMPLETADO", img: IMGS.tomo,  confianza: 87, hallazgos: ["ok:Parénquima hepático homogéneo","warn:Nódulo de 8mm en segmento VI hepático","ok:Bazo y páncreas sin alteraciones","ok:Riñones de tamaño normal"], recomendaciones: ["Seguimiento con ecografía en 3 meses para nódulo hepático","Correlación con marcadores tumorales","Revisión con gastroenterólogo"] },
];

// Conteo de estudios por paciente
window.estudiosDB.forEach(e => {
  const p = window.pacientesDB.find(p => p.id === e.pacienteId);
  if (p) p.totalEstudios = (p.totalEstudios || 0) + 1;
});
