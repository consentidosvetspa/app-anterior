import { db, collection, getDocs } from './firebase.js';

const contenedor = document.getElementById('tarjetasContenedor');
const filtroTipo = document.getElementById('filtroTipo');
const filtroRaza = document.getElementById('filtroRaza');

let precios = [];

const ordenServicios = [
  "Tradicional",
  "Plus",
  "Tradicional + maquina",
  "Plus + maquina",
  "Tradicional tijera",
  "Plus + tijera",
  "Combo peluditos",
  "Combo michis",
  "Nudos simple",
  "Nudo complejo"
];

// Cargar precios desde Firestore
async function cargarPrecios() {
  try {
    const snapshot = await getDocs(collection(db, "precios"));
    precios = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    mostrarTarjetas(precios);
  } catch (error) {
    console.error("Error al cargar precios:", error);
    contenedor.innerHTML = "<p>Error al cargar precios.</p>";
  }
}

// Mostrar tarjetas filtradas y máximo 9
function mostrarTarjetas(lista) {
  const tipoValor = filtroTipo.value.toLowerCase();
  const razaValor = filtroRaza.value.toLowerCase();

  let filtrados = lista.filter(item => {
    const tipoMatch = tipoValor === "" || item.tipo.toLowerCase() === tipoValor;
    const razaMatch = item.razas.some(r => r.toLowerCase().includes(razaValor));
    return tipoMatch && razaMatch;
  });

  contenedor.innerHTML = "";
  filtrados.forEach(item => {
    let serviciosOrdenados = {};
    ordenServicios.forEach(serv => {
      if(item.servicios[serv] !== undefined) {
        serviciosOrdenados[serv] = item.servicios[serv];
      }
    });

    Object.keys(serviciosOrdenados).forEach(servicio => {
      if(contenedor.children.length >= 12) return;
      const tarjeta = document.createElement('div');
      tarjeta.className = "tarjeta";
      tarjeta.innerHTML = `
        <h3>${servicio.replace("Servicio","").trim()}</h3>
        <p><strong>Tipo:</strong> ${item.tipo}</p>
        <p><strong>Razas:</strong> ${item.razas.join(", ")}</p>
        <p><strong>Precio:</strong> $${serviciosOrdenados[servicio].toLocaleString()}</p>
      `;
      contenedor.appendChild(tarjeta);
    });
  });
}

[filtroTipo, filtroRaza].forEach(input => {
  input.addEventListener('input', () => mostrarTarjetas(precios));
});

cargarPrecios();
