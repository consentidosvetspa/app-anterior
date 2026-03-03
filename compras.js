import { db, collection, addDoc, getDocs } from "./firebase.js";

const form = document.getElementById("form-compras");
const burbuja = document.getElementById("burbuja");

// Campos del formulario
const fecha = document.getElementById("fecha");
const proveedor = document.getElementById("proveedor");
const producto = document.getElementById("producto");
const tipo = document.getElementById("tipo");
const cantidad = document.getElementById("cantidad");
const precio = document.getElementById("precio");
const unitario = document.getElementById("unitario");

// 🔹 Datalists
const listaProveedores = document.getElementById("lista-proveedores");
const listaProductos = document.getElementById("lista-productos");
const listaTipos = document.getElementById("lista-tipos");

// ✅ Cargar sugerencias existentes desde Firebase
async function cargarSugerencias() {
  try {
    const querySnapshot = await getDocs(collection(db, "compras"));
    const proveedoresSet = new Set();
    const productosSet = new Set();
    const tiposSet = new Set();

    querySnapshot.forEach(doc => {
      const data = doc.data();
      if (data.proveedor) proveedoresSet.add(data.proveedor);
      if (data.producto) productosSet.add(data.producto);
      if (data.tipo) tiposSet.add(data.tipo);
    });

    // Llenar los datalist
    listaProveedores.innerHTML = [...proveedoresSet].map(p => `<option value="${p}">`).join("");
    listaProductos.innerHTML = [...productosSet].map(p => `<option value="${p}">`).join("");
    listaTipos.innerHTML = [...tiposSet].map(p => `<option value="${p}">`).join("");
  } catch (error) {
    console.error("❌ Error al cargar sugerencias:", error);
  }
}

// 🔹 Calcular precio unitario automáticamente
function calcularUnitario() {
  const cantidadVal = parseFloat(cantidad.value);
  const precioVal = parseFloat(precio.value);
  if (cantidadVal > 0 && precioVal > 0) {
    unitario.value = (precioVal / cantidadVal).toFixed(2);
  } else {
    unitario.value = "";
  }
}

cantidad.addEventListener("input", calcularUnitario);
precio.addEventListener("input", calcularUnitario);

// 🔹 Mostrar burbuja de confirmación
function mostrarBurbuja(mensaje, tipo = "exito") {
  burbuja.textContent = mensaje;
  burbuja.className = `burbuja mostrar ${tipo}`;
  setTimeout(() => {
    burbuja.classList.remove("mostrar");
  }, 3000);
}

// 🔹 Guardar compra en Firebase
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    await addDoc(collection(db, "compras"), {
      fecha: fecha.value,
      proveedor: proveedor.value.trim(),
      producto: producto.value.trim(),
      tipo: tipo.value.trim(),
      cantidad: parseFloat(cantidad.value),
      precio: parseFloat(precio.value),
      unitario: parseFloat(unitario.value),
      timestamp: new Date()
    });

    mostrarBurbuja("✅ Compra guardada correctamente", "exito");
    form.reset();
    unitario.value = "";
    await cargarSugerencias(); // Actualizar listas
  } catch (error) {
    console.error("❌ Error al guardar la compra:", error);
    mostrarBurbuja("❌ Error al guardar la compra", "error");
  }
});

// 🔹 Inicializar sugerencias al cargar la página
cargarSugerencias();
