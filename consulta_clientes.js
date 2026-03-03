import { db, collection, getDocs, doc, deleteDoc, updateDoc } from './firebase.js';

const lista = document.getElementById('listaClientes');
const filtros = document.querySelectorAll('.filtros input');
const modal = document.getElementById('modalEditar');
const formEditar = document.getElementById('formEditar');
const cerrarModalBtn = document.getElementById('cerrarModal');

let clientes = [];
let clienteActualId = null;

// 🔹 Cargar clientes desde Firebase
async function cargarClientes() {
  try {
    const snapshot = await getDocs(collection(db, "clientes"));
    clientes = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    mostrar(clientes);
  } catch (error) {
    console.error("Error al cargar clientes:", error);
    lista.innerHTML = `<tr><td colspan="6">Ocurrió un error al cargar los clientes.</td></tr>`;
  }
}

// 🔹 Mostrar clientes en tabla
function mostrar(clientesFiltrados) {
  lista.innerHTML = "";
  if (clientesFiltrados.length === 0) {
    lista.innerHTML = `<tr><td colspan="6">No hay clientes registrados o no coinciden con la búsqueda.</td></tr>`;
    return;
  }

  clientesFiltrados.forEach(c => {
    const fila = document.createElement('tr');
    fila.innerHTML = `
      <td>${c.nombreMascota}</td>
      <td>${c.raza || "-"}</td>
      <td>${c.nombreDueno}</td>
      <td>${c.celular}</td>
      <td>
        <button class="editar" data-id="${c.id}">✏️</button>
        <button class="eliminar" data-id="${c.id}">❌</button>
      </td>
    `;
    lista.appendChild(fila);
  });
}

// 🔹 Abrir modal para editar
lista.addEventListener('click', (e) => {
  if (e.target.classList.contains('editar')) {
    const id = e.target.dataset.id;
    const cliente = clientes.find(c => c.id === id);
    if (!cliente) return;

    clienteActualId = id;
    document.getElementById('editNombreMascota').value = cliente.nombreMascota;
    document.getElementById('editRaza').value = cliente.raza || "";
    document.getElementById('editNombreDueno').value = cliente.nombreDueno;
    document.getElementById('editCelular').value = cliente.celular;
    modal.style.display = 'flex';
  }
});

// 🔹 Cerrar modal
cerrarModalBtn.addEventListener('click', () => {
  modal.style.display = 'none';
  clienteActualId = null;
});

// 🔹 Guardar cambios
formEditar.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!clienteActualId) return;

  const docRef = doc(db, "clientes", clienteActualId);
  try {
    await updateDoc(docRef, {
      nombreMascota: formEditar.editNombreMascota.value,
      raza: formEditar.editRaza.value,
      nombreDueno: formEditar.editNombreDueno.value,
      celular: formEditar.editCelular.value
    });
    alert("Cliente actualizado con éxito 🐾");
    modal.style.display = 'none';
    cargarClientes();
  } catch (error) {
    console.error("Error al actualizar cliente:", error);
    alert("Error al actualizar el cliente.");
  }
});

// 🔹 Eliminar cliente
lista.addEventListener('click', async (e) => {
  if (e.target.classList.contains('eliminar')) {
    const id = e.target.dataset.id;
    const cliente = clientes.find(c => c.id === id);
    if (confirm(`¿Seguro que deseas eliminar a ${cliente.nombreMascota}?`)) {
      try {
        await deleteDoc(doc(db, "clientes", id));
        alert("Cliente eliminado correctamente 🐾");
        cargarClientes();
      } catch (error) {
        console.error("Error eliminando cliente:", error);
        alert("Ocurrió un error al eliminar el cliente.");
      }
    }
  }
});

// 🔹 Filtrar clientes
function filtrar() {
  const nMascota = document.getElementById("filtroNombreMascota").value.toLowerCase();
  const raza = document.getElementById("filtroRaza").value.toLowerCase();
  const dueno = document.getElementById("filtroDueno").value.toLowerCase();
  const celular = document.getElementById("filtroCelular").value.toLowerCase();

  const filtrados = clientes.filter(c =>
    c.nombreMascota.toLowerCase().includes(nMascota) &&
    (c.raza || "").toLowerCase().includes(raza) &&
    c.nombreDueno.toLowerCase().includes(dueno) &&
    c.celular.toLowerCase().includes(celular)
  );
  mostrar(filtrados);
}

filtros.forEach(input => input.addEventListener('input', filtrar));

// 🔹 Inicializar
cargarClientes();
