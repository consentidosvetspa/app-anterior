import { db } from './firebase.js';
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const form = document.getElementById('clienteForm');
const celularInput = document.getElementById('celular');
const burbuja = document.getElementById('burbuja');

// 🔢 Solo permitir números en el campo "celular"
celularInput.addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/\D/g, '');
});

// 🌸 Función para mostrar la burbuja de confirmación
function mostrarBurbuja(mensaje, tipo = 'exito') {
  burbuja.textContent = mensaje;
  burbuja.className = `burbuja mostrar ${tipo}`;
  setTimeout(() => {
    burbuja.classList.remove('mostrar');
  }, 3000);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const mascota = form.nombreMascota.value.trim();
  const tipo = form.tipoMascota.value;
  const raza = form.raza.value.trim();
  const dueno = form.nombreDueno.value.trim();
  const celular = form.celular.value.trim();

  // ✅ Validación del número de celular
  if (!/^3\d{9}$/.test(celular)) {
    mostrarBurbuja("Número inválido: debe tener 10 dígitos y comenzar en 3.", "error");
    return;
  }

  try {
    await addDoc(collection(db, "clientes"), {
      nombreMascota: mascota,
      tipoMascota: tipo,
      raza: raza,
      nombreDueno: dueno,
      celular: celular,
      fechaRegistro: serverTimestamp()
    });

    mostrarBurbuja("Cliente guardado con éxito 🐾", "exito");
    form.reset();
  } catch (err) {
    console.error("Error al guardar cliente:", err);
    mostrarBurbuja("Error al guardar el cliente 😿", "error");
  }
});
