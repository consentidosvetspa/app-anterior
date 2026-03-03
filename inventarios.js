import { db, collection, getDocs } from "./firebase.js";

// Referencia a la colección de compras
const comprasRef = collection(db, "compras");

// Elementos del DOM
const tabla = document.getElementById("tablaInventario");
const filtroMes = document.getElementById("filtroMes");
const filtroProveedor = document.getElementById("filtroProveedor");
const filtroProducto = document.getElementById("filtroProducto");
const burbuja = document.getElementById("burbuja");

let compras = []; // Aquí guardaremos todas las compras

// 🧩 Mostrar burbuja de mensaje
function mostrarBurbuja(mensaje, tipo = "exito") {
  burbuja.textContent = mensaje;
  burbuja.className = `burbuja mostrar ${tipo}`;
  setTimeout(() => {
    burbuja.classList.remove("mostrar");
  }, 3000);
}

// 🧩 Obtener y renderizar compras
async function cargarCompras() {
  try {
    const snapshot = await getDocs(comprasRef);
    compras = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    renderizarTabla(compras);
  } catch (error) {
    console.error("Error al cargar compras:", error);
    mostrarBurbuja("Error al cargar los registros", "error");
  }
}

// 🧩 Renderizar tabla
function renderizarTabla(datos) {
  tabla.innerHTML = "";

  if (datos.length === 0) {
    tabla.innerHTML = `<tr><td colspan="7" style="text-align:center;">No hay registros para mostrar</td></tr>`;
    return;
  }

  datos.forEach(compra => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${compra.fecha || ""}</td>
      <td>${compra.proveedor || ""}</td>
      <td>${compra.producto || ""}</td>
      <td>${compra.tipo || ""}</td>
      <td>${compra.cantidad || 0}</td>
      <td>$${Number(compra.precio || 0).toLocaleString()}</td>
      <td>$${Number(compra.unitario || 0).toLocaleString()}</td>
    `;
    tabla.appendChild(tr);
  });
}

// 🧩 Filtrar los registros
function aplicarFiltros() {
  let resultados = [...compras];

  // Filtro por mes
  const mesSeleccionado = filtroMes.value;
  if (mesSeleccionado) {
    resultados = resultados.filter(c => {
      if (!c.fecha) return false;
      const mes = c.fecha.split("-")[1];
      return mes === mesSeleccionado;
    });
  }

  // Filtro por proveedor
  const proveedorFiltro = filtroProveedor.value.toLowerCase();
  if (proveedorFiltro) {
    resultados = resultados.filter(c =>
      c.proveedor?.toLowerCase().includes(proveedorFiltro)
    );
  }

  // Filtro por producto
  const productoFiltro = filtroProducto.value.toLowerCase();
  if (productoFiltro) {
    resultados = resultados.filter(c =>
      c.producto?.toLowerCase().includes(productoFiltro)
    );
  }

  renderizarTabla(resultados);
}

// 🧩 Escuchadores de eventos
[filtroMes, filtroProveedor, filtroProducto].forEach(filtro => {
  filtro.addEventListener("input", aplicarFiltros);
  filtro.addEventListener("change", aplicarFiltros);
});

// 🧩 Cargar compras al iniciar
cargarCompras();
