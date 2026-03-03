// agenda_citas.js
import { db, collection, getDocs, addDoc, deleteDoc, doc } from './firebase.js';

// --- Referencias DOM ---
const formCita = document.getElementById('formCita');
const tipoClienteSelect = document.getElementById('tipoCliente');
const mascotaIdInput = document.getElementById('mascotaId');
const clienteInfoSpan = document.getElementById('clienteSeleccionadoInfo');
const clienteNuevoContainer = document.getElementById('clienteNuevoContainer');
const clienteModal = document.getElementById('clienteModal');
const closeModalBtn = document.getElementById('closeModal');
const searchBox = document.getElementById('searchBox');
const searchList = document.getElementById('searchList');
const seleccionarClienteBtn = document.getElementById('seleccionarClienteBtn');

const selectServicios = document.getElementById('servicio');
const inputFecha = document.getElementById('fecha');
const inputHora = document.getElementById('hora');
const btnAgendarCita = document.getElementById('agendarCitaBtn');

const filtroDuracion = document.getElementById('filtroDuracion');

const citasBody = document.getElementById('citasBody');
const diasSemanaHeader = document.getElementById('diasSemana');
const rangoFechasSpan = document.getElementById('rangoFechas');
const btnAnterior = document.getElementById('anteriorSemana');
const btnSiguiente = document.getElementById('siguienteSemana');

const detalleModal = document.getElementById('detalleModal');
const cerrarDetalleBtn = document.getElementById('cerrarDetalle');
const btnEliminarCita = document.getElementById('btnEliminarCita');
const detalleHora = document.getElementById('detalleHora');
const detalleNombreMascota = document.getElementById('detalleNombreMascota');
const detalleServicio = document.getElementById('detalleServicio');
const detalleRaza = document.getElementById('detalleRaza');
const detalleDuracion = document.getElementById('detalleDuracion');

// --- Estado ---
let clientes = [];
let citas = []; // id, fecha, hora, duracion, startMin, endMin, raza
let serviciosUnicos = new Set();
let semanaActual = new Date();
let slotSeleccionado = null;
let citaSeleccionadaId = null;

const nombresDias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

// Jornada y slots
const INTERVALO = 15;
const minutosInicio = 7 * 60;   // 07:00 -> 420
const minutosFin = 19 * 60;     // 19:00 -> 1140
const DURACION_MAXIMA = 180;

// Layout measurement (aprox. altura de cada celda en px, se usa para tamaño visual del bloque)
const CELL_PX = 27; // corresponde a tu height:25 + borders/padding aproximado

const pad = n => String(n).padStart(2, '0');

function tiempoA_Minutos(hora) {
    if (!hora) return 0;
    if (hora instanceof Date) return hora.getHours() * 60 + hora.getMinutes();
    if (typeof hora === 'string') {
        if (hora.includes('T')) {
            const d = new Date(hora);
            return d.getHours() * 60 + d.getMinutes();
        }
        const parts = hora.split(':').map(Number);
        return (parts[0] || 0) * 60 + (parts[1] || 0);
    }
    return 0;
}

function minutosA_HoraStr(totalMinutos) {
    const h = Math.floor(totalMinutos / 60);
    const m = totalMinutos % 60;
    return `${pad(h)}:${pad(m)}`;
}

function normalizeHoraStr(horaStr) {
    if (!horaStr) return '';
    if (horaStr.includes('T')) {
        const d = new Date(horaStr);
        return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    const parts = horaStr.split(':');
    const hh = Number(parts[0] || 0);
    const mm = Number(parts[1] || 0);
    return `${pad(hh)}:${pad(mm)}`;
}

// slots list (every INTERVALO from minutosInicio to minutosFin - INTERVALO)
const horasSlots = [];
for (let m = minutosInicio; m <= minutosFin - INTERVALO; m += INTERVALO) {
    horasSlots.push(minutosA_HoraStr(m));
}

// Helper solapamiento (se mantiene para posibles chequeos, pero no bloquea)
function haySolapamientoMinutos(inicioA, finA, inicioB, finB) {
    return !(finA <= inicioB || inicioA >= finB);
}

// Antes: bloqueaba. Ahora solo informa si hay solapamiento (no lo usaremos para impedir agendar)
function conflictaConCitasExistentes(fechaStr, inicioMin, durMin) {
    const finMin = inicioMin + Number(durMin || 0);
    for (const c of citas) {
        if (c.fecha !== fechaStr) continue;
        const cStart = Number(c.startMin);
        const cEnd = Number(c.endMin);
        if (haySolapamientoMinutos(inicioMin, finMin, cStart, cEnd)) return true;
    }
    return false;
}

// Paleta de colores para columnas (se repite si hay más columnas)
const COLOR_PALETTE = [
    '#E74C3C', '#2E86AB', '#9B59B6', '#F39C12', '#16A085', '#D35400', '#1F618D', '#7DCEA0'
];

// --- Carga inicial ---
async function cargarDatosIniciales() {
    try {
        const [snapshotClientes, snapshotPrecios, snapshotCitas] = await Promise.all([
            getDocs(collection(db, "clientes")),
            getDocs(collection(db, "precios")),
            getDocs(collection(db, "citas"))
        ]);

        clientes = snapshotClientes.docs.map(d => ({ id: d.id, ...d.data() }));
        const precios = snapshotPrecios.docs.map(d => d.data());

        citas = snapshotCitas.docs.map(d => {
            const data = d.data();
            const fecha = data.fecha;
            const hora = normalizeHoraStr((data.hora || '').toString().trim());
            const dur = Number(data.duracion) || 0;
            const startMin = tiempoA_Minutos(hora);
            const endMin = startMin + dur;
            // raza puede venir en la cita (si fue guardada) o vacío
            const raza = data.raza || '';
            return { id: d.id, ...data, fecha, hora, duracion: dur, startMin, endMin, raza };
        });

        console.log("Citas cargadas:", JSON.parse(JSON.stringify(citas)));
        poblarSelectServicios(precios);
        renderizarAgenda();
    } catch (err) {
        console.error("Error cargando datos:", err);
        alert("Error cargando datos. Revisa la consola.");
    }
}

function poblarSelectServicios(listaPrecios) {
    serviciosUnicos = new Set();
    listaPrecios.forEach(doc => {
        if (!doc || !doc.servicios) return;
        Object.keys(doc.servicios).forEach(s => serviciosUnicos.add(s));
    });
    selectServicios.innerHTML = '<option value="">-- Selecciona un servicio --</option>';
    Array.from(serviciosUnicos).sort().forEach(servicio => {
        const opt = document.createElement('option');
        opt.value = servicio;
        opt.textContent = servicio;
        selectServicios.appendChild(opt);
    });
}

// --- Clientes ---
tipoClienteSelect.addEventListener('change', manejarCambioTipoCliente);
function manejarCambioTipoCliente() {
    mascotaIdInput.value = '';
    clienteInfoSpan.style.display = 'none';
    clienteNuevoContainer.style.display = 'none';
    seleccionarClienteBtn.style.display = 'none';
    if (tipoClienteSelect.value === 'existente') {
        clienteModal.style.display = 'block';
        searchBox.value = '';
        searchList.innerHTML = '<p>Ingresa un término para empezar la búsqueda.</p>';
    } else if (tipoClienteSelect.value === 'nuevo') {
        clienteNuevoContainer.style.display = 'flex';
    }
}

searchBox.addEventListener('keyup', filtrarClientes);
function filtrarClientes() {
    const term = searchBox.value.toLowerCase().trim();
    searchList.innerHTML = '';
    if (term.length < 3) {
        searchList.innerHTML = '<p>Ingresa al menos 3 caracteres.</p>';
        seleccionarClienteBtn.style.display = 'none';
        return;
    }
    const resultados = clientes.filter(c =>
        (c.nombreMascota || '').toLowerCase().includes(term) ||
        (c.nombreDueno || '').toLowerCase().includes(term) ||
        (c.celular || '').includes(term)
    );
    if (resultados.length === 0) { searchList.innerHTML = '<p>No se encontraron clientes.</p>'; seleccionarClienteBtn.style.display = 'none'; return; }
    resultados.forEach(c => {
        const div = document.createElement('div');
        div.className = 'search-item';
        div.dataset.id = c.id;
        div.innerHTML = `<strong>${c.nombreMascota}</strong> (Dueño: ${c.nombreDueno}, Cel: ${c.celular})`;
        div.onclick = (e) => {
            document.querySelectorAll('.search-item').forEach(it => it.classList.remove('selected'));
            e.currentTarget.classList.add('selected');
            seleccionarClienteBtn.style.display = 'block';
        };
        searchList.appendChild(div);
    });
}

seleccionarClienteBtn.addEventListener('click', () => {
    const sel = document.querySelector('.search-item.selected');
    if (!sel) { alert('Selecciona un cliente'); return; }
    const clienteId = sel.dataset.id;
    const cliente = clientes.find(c => c.id === clienteId);
    mascotaIdInput.value = clienteId;
    clienteInfoSpan.textContent = `Cliente: ${cliente.nombreMascota} (${cliente.nombreDueno})`;
    clienteInfoSpan.style.display = 'inline';
    clienteModal.style.display = 'none';
    btnAgendarCita.style.display = 'none';
    slotSeleccionado = null;
});

closeModalBtn.onclick = () => clienteModal.style.display = 'none';
window.onclick = (evt) => {
    if (evt.target === clienteModal) clienteModal.style.display = 'none';
    if (evt.target === detalleModal) { detalleModal.style.display = 'none'; citaSeleccionadaId = null; }
};

filtroDuracion.addEventListener('change', () => {
    document.getElementById('duracion').value = filtroDuracion.value;
    renderizarAgenda();
});

// --- Renderizar agenda ---
// slotMap: referencia a cada celda (no ocultamos celdas para permitir selección aun con solapamientos)
let slotMap = {};
function renderizarAgenda() {
    const duracionSeleccionada = Number(parseInt(filtroDuracion.value || 0));
    const lunes = getMonday(semanaActual);
    const fechasSemana = [];
    for (let i = 0; i < 7; i++) { const f = new Date(lunes); f.setDate(lunes.getDate() + i); fechasSemana.push(f); }

    // encabezado
    diasSemanaHeader.innerHTML = '<th class="hora">Hora</th>';
    fechasSemana.forEach((fecha, idx) => {
        const th = document.createElement('th');
        th.innerHTML = `${nombresDias[idx]}<br><span>${formatarDDMM(fecha)}</span>`;
        diasSemanaHeader.appendChild(th);
    });
    rangoFechasSpan.textContent = `${formatarDDMM(fechasSemana[0])} - ${formatarDDMM(fechasSemana[6])} (${fechasSemana[0].getFullYear()})`;

    // limpiar
    citasBody.innerHTML = '';
    slotMap = {};

    // Construimos la tabla: una celda por slot (NO ocultamos ni usamos rowSpan)
    horasSlots.forEach(hora => {
        const fila = document.createElement('tr');

        if (hora.endsWith(':00')) {
            const thHora = document.createElement('th');
            thHora.className = 'hora';
            thHora.textContent = hora;
            thHora.rowSpan = Math.ceil(60 / INTERVALO);
            fila.appendChild(thHora);
        }

        fechasSemana.forEach(fecha => {
            const fechaStr = formatarFecha(fecha);
            const td = document.createElement('td');
            td.dataset.fecha = fechaStr;
            td.dataset.hora = hora;
            td.dataset.duracion = duracionSeleccionada;

            // validaciones básicas por fin de jornada / duración máxima (solo informativas)
            const startMin = tiempoA_Minutos(hora);
            const finMin = startMin + duracionSeleccionada;
            if (duracionSeleccionada > DURACION_MAXIMA) {
                td.classList.add('bloqueado');
                td.title = `Duración excede el máximo (${DURACION_MAXIMA} min)`;
                td.onclick = manejarSeleccionSlot;
            } else if (finMin > minutosFin) {
                td.classList.add('bloqueado');
                td.title = 'Termina después de 19:00';
                td.onclick = manejarSeleccionSlot;
            } else {
                td.classList.add('slot-libre');
                td.title = `Disponible (${duracionSeleccionada} min)`;
                td.onclick = manejarSeleccionSlot;
            }

            fila.appendChild(td);
            slotMap[`${fechaStr}_${hora}`] = td;
        });

        if (fila.cells.length > 0) citasBody.appendChild(fila);
    });

    // --- Preparar layout horizontal para solapamientos ---
    // Para cada día, agrupamos citas que se encadenan/solapan (overlap groups).
    const citasPorDia = {};
    citas.forEach(c => {
        if (!c.fecha || typeof c.startMin === 'undefined') return;
        if (!citasPorDia[c.fecha]) citasPorDia[c.fecha] = [];
        citasPorDia[c.fecha].push(c);
    });

    // resultados: asignación de col y totalCols por cita id
    const posicionamiento = {}; // id -> { col, totalCols, color }

    Object.keys(citasPorDia).forEach(fecha => {
        const lista = citasPorDia[fecha].slice().sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

        // formar grupos encadenados (si next.start < groupEnd => mismo grupo)
        const grupos = [];
        let currentGrupo = [];
        let grupoEnd = -1;
        for (const c of lista) {
            if (currentGrupo.length === 0) {
                currentGrupo.push(c);
                grupoEnd = c.endMin;
            } else {
                if (c.startMin < grupoEnd) {
                    currentGrupo.push(c);
                    grupoEnd = Math.max(grupoEnd, c.endMin);
                } else {
                    grupos.push({ items: currentGrupo, grupoEnd });
                    currentGrupo = [c];
                    grupoEnd = c.endMin;
                }
            }
        }
        if (currentGrupo.length > 0) grupos.push({ items: currentGrupo, grupoEnd });

        // para cada grupo, asignar columnas (greedy) y calcular totalCols del grupo
        grupos.forEach(gr => {
            const colsEnds = []; // colsEnds[i] = endMin ocupado en la columna i
            // ordenar por start (ya ordenado)
            gr.items.sort((a,b)=>a.startMin - b.startMin || b.endMin - a.endMin);
            for (const ap of gr.items) {
                let assigned = false;
                for (let ci = 0; ci < colsEnds.length; ci++) {
                    if (ap.startMin >= colsEnds[ci]) {
                        // puede usar esta columna
                        posicionamiento[ap.id] = { col: ci, totalCols: null }; // totalCols set later
                        colsEnds[ci] = ap.endMin;
                        assigned = true;
                        break;
                    }
                }
                if (!assigned) {
                    // nueva columna
                    colsEnds.push(ap.endMin);
                    posicionamiento[ap.id] = { col: colsEnds.length - 1, totalCols: null };
                }
            }
            // una vez asignadas columnas, setear totalCols para cada item del grupo
            const total = colsEnds.length;
            gr.items.forEach(ap => {
                posicionamiento[ap.id].totalCols = total;
            });
        });
    });

    // Ahora dibujar visualmente las citas como bloques ABSOLUTOS (permite solapamiento lateral)
    citas.forEach((c, idx) => {
        if (!c.fecha || typeof c.startMin === 'undefined') return;
        const startKey = `${c.fecha}_${minutosA_HoraStr(c.startMin)}`;
        const startTd = slotMap[startKey];
        if (!startTd) return; // si está fuera del rango mostrado, ignorar

        const spans = Math.max(1, Math.ceil((c.endMin - c.startMin) / INTERVALO));
        const heightPx = spans * CELL_PX - 4; // pequeño ajuste para que no toque bordes

        const pos = posicionamiento[c.id] || { col: 0, totalCols: 1 };
        const col = pos.col;
        const totalCols = pos.totalCols || 1;

        // calcular izquierda y ancho en %
        const leftPercent = (col * 100) / totalCols;
        const widthPercent = 100 / totalCols;

        const div = document.createElement('div');
        div.className = 'cita-slot';
        div.style.height = `${heightPx}px`;
        // horizontal positioning: usar left% y width%
        div.style.left = `${leftPercent}%`;
        div.style.width = `calc(${widthPercent}% - 6px)`; // pequeño ajuste para separación
        div.style.backgroundColor = COLOR_PALETTE[col % COLOR_PALETTE.length];
        div.dataset.citaId = c.id;
        div.title = `${c.nombreMascota} — ${c.servicio} (${c.duracion}m)`;

        // contenido: nombre + servicio + raza
        const nombreDiv = document.createElement('div');
        nombreDiv.className = 'cita-nombre';
        nombreDiv.textContent = `${c.nombreMascota} (${c.duracion}m)`;

        const servicioDiv = document.createElement('div');
        servicioDiv.className = 'cita-servicio';
        servicioDiv.textContent = c.servicio || '';

        const razaDiv = document.createElement('div');
        razaDiv.className = 'cita-raza';
        // priorizar la raza guardada en la cita; si no existe, intentar obtenerla de los clientes (si almacenaste allí)
        razaDiv.textContent = c.raza || ( (() => {
            const cli = clientes.find(x => x.id === c.mascotaId);
            return cli ? (cli.raza || '') : '';
        })() ) || '';

        div.appendChild(nombreDiv);
        div.appendChild(servicioDiv);
        div.appendChild(razaDiv);

        // click -> detalle
        div.onclick = (ev) => { ev.stopPropagation(); abrirDetalleCita(c.id); };

        // Insertamos el bloque en el startTd. Visualmente se extenderá hacia abajo.
        startTd.appendChild(div);
    });

    // limpiar selección visual
    document.querySelectorAll('.slot-provisional, .slot-seleccionado').forEach(el => {
        el.classList.remove('slot-provisional', 'slot-seleccionado');
        if (!el.classList.contains('bloqueado') && !el.classList.contains('cita-slot')) el.classList.add('slot-libre');
    });

    slotSeleccionado = null;
    btnAgendarCita.style.display = 'none';
}

// --- Selección y pintado (usa slotMap + validación ligera) ---
function manejarSeleccionSlot(ev) {
    const td = ev.currentTarget;
    if (!td.classList.contains('slot-libre')) return;

    // limpiar previas
    document.querySelectorAll('.slot-provisional, .slot-seleccionado').forEach(el => {
        el.classList.remove('slot-provisional', 'slot-seleccionado');
        if (!el.classList.contains('bloqueado') && !el.classList.contains('cita-slot')) el.classList.add('slot-libre');
    });

    const dur = Number(parseInt(td.dataset.duracion) || 0);
    const slotsNecesarios = Math.ceil(dur / INTERVALO);
    const fecha = td.dataset.fecha;
    const inicioCompleto = tiempoA_Minutos(td.dataset.hora);
    const finCompleto = inicioCompleto + dur;

    console.log(`Intentando seleccionar: fecha=${fecha}, inicio=${td.dataset.hora}, dur=${dur}min => [${inicioCompleto},${finCompleto})`);

    // validaciones numéricas (solo fin jornada y duración máxima)
    if (dur > DURACION_MAXIMA) {
        alert(`La duración excede el máximo de ${DURACION_MAXIMA} minutos.`);
        return;
    }
    if (finCompleto > minutosFin) {
        alert(`La cita terminaría después de ${minutosA_HoraStr(minutosFin)}.`);
        return;
    }

    // Coleccionar celdas a pintar usando slotMap (no bloqueamos por solapamiento)
    const slotsParaPintar = [];
    let horaActual = td.dataset.hora;
    for (let i = 0; i < slotsNecesarios; i++) {
        const key = `${fecha}_${horaActual}`;
        const cel = slotMap[key];
        if (!cel) {
            console.warn('Celda no encontrada en slotMap para', key);
            alert('Error interno: celda no disponible para pintar.');
            return;
        }
        if (getComputedStyle(cel).display === 'none') { alert('Advertencia: Celda no visible (oculta)'); return; }
        slotsParaPintar.push(cel);
        const nextMin = tiempoA_Minutos(horaActual) + INTERVALO;
        horaActual = minutosA_HoraStr(nextMin);
    }

    // pintar (visual selección)
    slotsParaPintar.forEach((c, idx) => {
        c.classList.remove('slot-libre');
        c.classList.add(idx === 0 ? 'slot-seleccionado' : 'slot-provisional');
    });

    slotSeleccionado = td;
    inputFecha.value = td.dataset.fecha;
    inputHora.value = td.dataset.hora;
    document.getElementById('duracion').value = td.dataset.duracion;
    btnAgendarCita.style.display = 'block';
}

// --- Navegación y eventos ---
filtroDuracion.addEventListener('change', renderizarAgenda);
btnAnterior.addEventListener('click', () => { semanaActual.setDate(semanaActual.getDate() - 7); renderizarAgenda(); });
btnSiguiente.addEventListener('click', () => { semanaActual.setDate(semanaActual.getDate() + 7); renderizarAgenda(); });
btnAgendarCita.addEventListener('click', manejarEnvio);

// --- Guardar cita ---
async function manejarEnvio() {
    const tipoCliente = tipoClienteSelect.value;
    const mascotaId = mascotaIdInput.value;
    const servicio = selectServicios.value;
    const fecha = inputFecha.value;
    const hora = normalizeHoraStr(inputHora.value || document.getElementById('hora').value);
    const dur = Number(parseInt(document.getElementById('duracion').value || 0));

    if (!tipoCliente || !servicio || !slotSeleccionado || (tipoCliente === 'existente' && !mascotaId)) {
        alert("Por favor, selecciona tipo de cliente, servicio y un slot de tiempo.");
        return;
    }

    let clienteData = {};
    if (tipoCliente === 'nuevo') {
        clienteData.nombreDueno = document.getElementById('nombreDueno').value;
        clienteData.celular = document.getElementById('celular').value;
        clienteData.nombreMascota = document.getElementById('nombreMascota').value;
        clienteData.tipoMascota = document.getElementById('tipoMascota').value;
        clienteData.raza = document.getElementById('raza') ? document.getElementById('raza').value : '';
        if (!clienteData.nombreDueno || !clienteData.celular || !clienteData.nombreMascota || !clienteData.tipoMascota) {
            alert("Completa todos los campos del cliente nuevo.");
            return;
        }
    } else {
        clienteData = clientes.find(c => c.id === mascotaId) || {};
        if (!clienteData) { alert("Mascota no encontrada"); return; }
    }

    // NOTA: permitimos solapamiento. No rechazamos por conflicto.
    const startMin = tiempoA_Minutos(hora);

    btnAgendarCita.textContent = 'Agendando...';
    btnAgendarCita.disabled = true;

    try {
        let finalMascotaId = mascotaId;
        if (tipoCliente === 'nuevo') {
            // Guardamos cliente (incluyendo info de la mascota y la raza)
            const nuevoRef = await addDoc(collection(db, "clientes"), clienteData);
            finalMascotaId = nuevoRef.id;
            clientes.push({ id: finalMascotaId, ...clienteData });
        }

        const citaData = {
            mascotaId: finalMascotaId,
            nombreMascota: clienteData.nombreMascota,
            nombreDueno: clienteData.nombreDueno,
            celular: clienteData.celular,
            servicio,
            fecha,
            hora: normalizeHoraStr(hora),
            duracion: dur,
            raza: clienteData.raza || '', // guardamos raza en la cita para mostrarla fácilmente
            timestamp: new Date().toISOString()
        };

        const nuevaRef = await addDoc(collection(db, "citas"), citaData);

        citas.push({
            id: nuevaRef.id,
            ...citaData,
            startMin: tiempoA_Minutos(citaData.hora),
            endMin: tiempoA_Minutos(citaData.hora) + Number(citaData.duracion),
            raza: citaData.raza || ''
        });

        // limpiar y re-render
        slotSeleccionado = null;
        formCita.reset();
        tipoClienteSelect.value = '';
        clienteInfoSpan.style.display = 'none';
        clienteNuevoContainer.style.display = 'none';

        renderizarAgenda();
        alert(`🎉 Cita para ${citaData.nombreMascota} agendada para el ${citaData.fecha} a las ${citaData.hora}`);
    } catch (err) {
        console.error('Error al guardar cita:', err);
        alert('Error al agendar la cita. Revisa consola.');
    } finally {
        btnAgendarCita.textContent = '✅ Agendar Cita';
        btnAgendarCita.disabled = false;
    }
}

// --- Modal detalle y eliminar ---
function abrirDetalleCita(id) {
    const cita = citas.find(c => c.id === id);
    if (!cita) { alert('Cita no encontrada'); return; }
    citaSeleccionadaId = id;
    detalleHora.textContent = cita.hora || '';
    detalleNombreMascota.textContent = cita.nombreMascota || '';
    detalleServicio.textContent = cita.servicio || '';
    detalleRaza.textContent = cita.raza || ( (() => {
        const cli = clientes.find(x => x.id === cita.mascotaId);
        return cli ? (cli.raza || '') : '';
    })() ) || '';
    detalleDuracion.textContent = String(cita.duracion || '');
    detalleModal.style.display = 'block';
}

cerrarDetalleBtn.addEventListener('click', () => { detalleModal.style.display = 'none'; citaSeleccionadaId = null; });

btnEliminarCita.addEventListener('click', async () => {
    if (!citaSeleccionadaId) return;
    const ok = confirm('¿Eliminar esta cita?');
    if (!ok) return;
    try {
        await deleteDoc(doc(db, "citas", citaSeleccionadaId));
        citas = citas.filter(c => c.id !== citaSeleccionadaId);
        detalleModal.style.display = 'none';
        citaSeleccionadaId = null;
        renderizarAgenda();
        alert('Cita eliminada');
    } catch (err) {
        console.error('Error eliminando cita:', err);
        alert('Error al eliminar cita.');
    }
});

// --- util fechas ---
function getMonday(d) {
    d = new Date(d);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
}
function formatarFecha(date) { return date.toISOString().split('T')[0]; }
function formatarDDMM(date) { return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }); }

// iniciar
cargarDatosIniciales();
