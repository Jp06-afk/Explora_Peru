/* script.js */
// --- DATOS FICTICIOS ---
const DESTINATIONS = [
  {
    id: 'd1',
    name: 'Ruta Laguna Humantay (Cusco)',
    price: 180,
    duration: '1 día (12 horas)',
    interest: 'Aventura',
    availability: 'Fin de semana',
    details: 'Incluye transporte compartido desde Cusco, desayuno básico y caminata guiada. Nivel físico moderado.'
  },
  {
    id: 'd2',
    name: 'Circuito Histórico Ayacucho',
    price: 320,
    duration: '3 días / 2 noches',
    interest: 'Cultura',
    availability: '3 días',
    details: 'Incluye hospedaje en hostal céntrico, visita a templos coloniales y talleres de retablos.'
  }
];

const LODGINGS = [
  {
    id: 'h1',
    name: 'Eco-Albergue Valle Sagrado',
    price: 320,
    capacity: 5,
    location: 'Urubamba, Cusco',
    services: ['Zona infantil', 'Cocina equipada'],
    cancellation: 'Gratuita hasta 48h antes',
    childRestriction: 'Niños menores de 12 años deben estar acompañados en áreas de jardín.',
    details: 'Habitaciones familiares conectadas, cunas disponibles sin costo y menú infantil.'
  },
  {
    id: 'h2',
    name: 'Bungalows Costa Paracas',
    price: 460,
    capacity: 6,
    location: 'Paracas, Ica',
    services: ['Zona infantil'],
    cancellation: 'Reembolso del 50% hasta 24h antes',
    childRestriction: 'Uso obligatorio de chaleco en piscina familiar; máximo 3 niños por bungalow.',
    details: 'Acceso directo a playa tranquila, juegos de mesa y vigilancia permanente.'
  }
];

const ACTIVITIES = [
  {
    id: 'a1',
    name: 'Paseo Circuito Mágico del Agua',
    location: 'Lima',
    difficulty: 'Baja',
    conditions: ['Rampas', 'Sin escaleras', 'Descansos frecuentes'],
    details: 'Senderos planos pavimentados, bancas cada 50 metros y servicios higiénicos adaptados.'
  },
  {
    id: 'a2',
    name: 'Mirador de Yanahuara y Centro',
    location: 'Arequipa',
    difficulty: 'Baja',
    conditions: ['Rampas', 'Asistencia guía'],
    details: 'Acceso mediante rampas laterales, recorrido corto en superficie adoquinada plana con guía de apoyo.'
  },
  {
    id: 'a3',
    name: 'Taller Textil en Chinchero',
    location: 'Cusco',
    difficulty: 'Moderada',
    conditions: ['Descansos frecuentes', 'Asistencia guía'],
    details: 'Actividad sentada bajo techo; presenta dos escalones bajos en el ingreso principal.'
  }
];

// --- ESTADO GLOBAL Y PERSISTENCIA ---
const STORAGE_KEY = 'explora_peru_state_v1';

let state = {
  user: null, // { name, email, segment, pref }
  savedDestinations: [],
  itinerary: [],
  s1RejectedAI: [],
  compareLodgings: ['h1', 'h2'],
  bookings: [],
  s2RejectedAI: [],
  accessiblePlan: [],
  s3RejectedAI: []
};

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      state = { ...state, ...JSON.parse(raw) };
    } catch (e) {
      console.error('Error leyendo localStorage', e);
    }
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getTodayISO() {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

function showFeedback(msg) {
  const bar = document.getElementById('global-feedback');
  bar.textContent = msg;
  bar.classList.add('show');
  setTimeout(() => bar.classList.remove('show'), 4000);
}

// --- NAVEGACIÓN ---
function switchView(viewName) {
  document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

  const target = document.getElementById(`view-${viewName}`);
  const navBtn = document.querySelector(`.nav-btn[data-view="${viewName}"]`);
  if (target) target.classList.add('active');
  if (navBtn) navBtn.classList.add('active');
}

// --- PERFIL Y REGISTRO LOCAL ---
let pendingRegistration = null;

function applyUserPreferences() {
  const greeting = document.getElementById('user-greeting');
  const authBox = document.getElementById('profile-auth-container');
  const activeBox = document.getElementById('profile-active-container');

  if (state.user) {
    greeting.textContent = `Hola, ${state.user.name}`;
    authBox.classList.add('hidden');
    activeBox.classList.remove('hidden');

    document.getElementById('prof-display-name').textContent = state.user.name;
    document.getElementById('edit-name').value = state.user.name;
    document.getElementById('edit-email').value = state.user.email;
    document.getElementById('edit-segment').value = state.user.segment;
    document.getElementById('edit-pref').value = state.user.pref || '';

    // Reutilizar preferencia numérica en presupuestos IA si aplica
    const numPref = parseInt(state.user.pref, 10);
    if (!isNaN(numPref) && numPref > 0) {
      document.getElementById('s1-ai-budget').value = numPref;
      document.getElementById('s2-ai-budget').value = numPref;
    }
  } else {
    greeting.textContent = 'Modo: Visitante';
    authBox.classList.remove('hidden');
    activeBox.classList.add('hidden');
  }
}

function initProfile() {
  const regForm = document.getElementById('register-form');
  const reviewBox = document.getElementById('register-review-box');

  regForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const segment = document.getElementById('reg-segment').value;
    const pref = document.getElementById('reg-pref').value.trim();

    if (!name || !email) return;
    pendingRegistration = { name, email, segment, pref };
    document.getElementById('review-summary').textContent =
      `Nombre: ${name} | Correo: ${email} | Segmento: ${segment} | Preferencia: ${pref || 'Ninguna'}`;
    reviewBox.classList.remove('hidden');
  });

  document.getElementById('reg-edit-btn').addEventListener('click', () => {
    reviewBox.classList.add('hidden');
  });

  document.getElementById('reg-confirm-btn').addEventListener('click', () => {
    if (!pendingRegistration) return;
    state.user = pendingRegistration;
    saveState();
    reviewBox.classList.add('hidden');
    regForm.reset();
    applyUserPreferences();
    renderS1AI();
    renderS2AI();
    showFeedback(`Cuenta local creada. Bienvenido/a, ${state.user.name}.`);
    switchView(state.user.segment);
  });

  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.user && saved.user.email.toLowerCase() === email) {
        state.user = saved.user;
        applyUserPreferences();
        showFeedback(`Sesión iniciada como ${state.user.name}.`);
        return;
      }
    }
    showFeedback('No se encontró una cuenta local con ese correo. Regístrate primero.');
  });

  document.getElementById('guest-mode-btn').addEventListener('click', () => {
    state.user = null;
    applyUserPreferences();
    showFeedback('Navegando en modo visitante.');
    switchView('inicio');
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    if (confirm('¿Deseas cerrar tu sesión local? Tus datos permanecerán guardados en este navegador.')) {
      document.getElementById('profile-auth-container').classList.remove('hidden');
      document.getElementById('profile-active-container').classList.add('hidden');
      document.getElementById('user-greeting').textContent = 'Modo: Visitante';
      showFeedback('Sesión cerrada.');
    }
  });

  document.getElementById('edit-profile-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.user) return;
    state.user.name = document.getElementById('edit-name').value.trim();
    state.user.email = document.getElementById('edit-email').value.trim();
    state.user.segment = document.getElementById('edit-segment').value;
    state.user.pref = document.getElementById('edit-pref').value.trim();
    saveState();
    applyUserPreferences();
    renderS1AI();
    renderS2AI();
    showFeedback('Perfil y preferencias actualizados.');
  });
}

// --- SEGMENTO 1: EXPLORAR ---
function renderS1Cards() {
  const query = document.getElementById('s1-search').value.toLowerCase();
  const maxBudget = Number(document.getElementById('s1-budget').value);
  const interest = document.getElementById('s1-interest').value;
  const container = document.getElementById('s1-cards-container');

  const filtered = DESTINATIONS.filter(d =>
    d.name.toLowerCase().includes(query) &&
    d.price <= maxBudget &&
    (!interest || d.interest === interest)
  );

  if (filtered.length === 0) {
    container.innerHTML = '<div class="card"><p>No se encontraron destinos con los filtros aplicados.</p></div>';
    return;
  }

  container.innerHTML = filtered.map(d => `
    <article class="card">
      <h2>${d.name}</h2>
      <p><strong>Precio:</strong> S/ ${d.price} | <strong>Duración:</strong> ${d.duration}</p>
      <p><strong>Interés:</strong> ${d.interest}</p>
      <details>
        <summary>Ver detalles del destino</summary>
        <p>${d.details}</p>
      </details>
      <div class="btn-row">
        <button type="button" class="btn btn-secondary" onclick="saveDestination('${d.id}')">Guardar</button>
        <button type="button" class="btn btn-primary" onclick="preselectItinerary('${d.id}')">Agregar al itinerario</button>
      </div>
    </article>
  `).join('');
}

window.saveDestination = function(id) {
  if (state.savedDestinations.includes(id)) {
    showFeedback('Este destino ya está en tu lista de guardados.');
    return;
  }
  state.savedDestinations.push(id);
  saveState();
  renderS1Saved();
  showFeedback('Destino guardado en favoritos.');
};

window.removeSavedDestination = function(id) {
  state.savedDestinations = state.savedDestinations.filter(item => item !== id);
  saveState();
  renderS1Saved();
  showFeedback('Destino retirado de guardados.');
};

window.preselectItinerary = function(id) {
  const select = document.getElementById('s1-itin-dest');
  select.value = id;
  select.focus();
  showFeedback('Destino seleccionado en el formulario de itinerario.');
};

function renderS1Saved() {
  const list = document.getElementById('s1-saved-list');
  if (state.savedDestinations.length === 0) {
    list.innerHTML = '<li>No tienes destinos guardados aún.</li>';
    return;
  }
  list.innerHTML = state.savedDestinations.map(id => {
    const dest = DESTINATIONS.find(d => d.id === id);
    if (!dest) return '';
    return `
      <li>
        <span><strong>${dest.name}</strong> (S/ ${dest.price})</span>
        <button type="button" class="btn btn-danger btn-sm" onclick="removeSavedDestination('${id}')">Quitar</button>
      </li>
    `;
  }).join('');
}

function renderS1Itinerary() {
  const list = document.getElementById('s1-itinerary-list');
  if (state.itinerary.length === 0) {
    list.innerHTML = '<li>Tu itinerario está vacío. Agrega una actividad arriba.</li>';
    return;
  }
  list.innerHTML = state.itinerary.map((item, idx) => `
    <li>
      <div>
        <strong>${item.name}</strong><br>
        <small>Fecha: ${item.date} | Horario: ${item.start} - ${item.end}</small>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-secondary btn-sm" onclick="editItineraryTime(${idx})">Editar horario</button>
        <button type="button" class="btn btn-danger btn-sm" onclick="removeItineraryItem(${idx})">Eliminar</button>
      </div>
    </li>
  `).join('');
}

window.editItineraryTime = function(index) {
  const item = state.itinerary[index];
  const newStart = prompt('Nuevo horario de inicio (HH:MM):', item.start);
  const newEnd = prompt('Nuevo horario de fin (HH:MM):', item.end);
  if (!newStart || !newEnd) return;
  if (newStart >= newEnd) {
    showFeedback('Error: La hora de inicio debe ser menor a la de fin.');
    return;
  }
  const overlap = state.itinerary.some((other, i) =>
    i !== index && other.date === item.date && newStart < other.end && newEnd > other.start
  );
  if (overlap) {
    showFeedback('Error: El nuevo horario se superpone con otra actividad.');
    return;
  }
  state.itinerary[index].start = newStart;
  state.itinerary[index].end = newEnd;
  saveState();
  renderS1Itinerary();
  showFeedback('Horario actualizado.');
};

window.removeItineraryItem = function(index) {
  if (confirm('¿Eliminar esta actividad del itinerario?')) {
    state.itinerary.splice(index, 1);
    saveState();
    renderS1Itinerary();
    showFeedback('Actividad eliminada del itinerario.');
  }
};

function renderS1AI() {
  const budget = Number(document.getElementById('s1-ai-budget').value);
  const interest = document.getElementById('s1-ai-interest').value;
  const avail = document.getElementById('s1-ai-avail').value;
  const box = document.getElementById('s1-ai-result');

  const candidates = DESTINATIONS.filter(d => !state.s1RejectedAI.includes(d.id));
  const match = candidates.find(d => d.price <= budget && (d.interest === interest || d.availability === avail));

  if (!match) {
    box.innerHTML = `
      <p>No hay más recomendaciones disponibles con estos criterios o ya fueron descartadas.</p>
      <button type="button" class="btn btn-secondary btn-sm" onclick="resetS1AI()">Restablecer sugerencias descartadas</button>
    `;
    return;
  }

  const reasons = [];
  if (match.price <= budget) reasons.push(`dentro de tu presupuesto (S/ ${match.price})`);
  if (match.interest === interest) reasons.push(`coincide con tu interés en ${interest}`);
  if (match.availability === avail) reasons.push(`se ajusta a ${avail}`);

  box.innerHTML = `
    <p><strong>Destino recomendado:</strong> ${match.name}</p>
    <p><strong>Motivo:</strong> Seleccionado porque está ${reasons.join(', ')}.</p>
    <div class="btn-row">
      <button type="button" class="btn btn-accent btn-sm" onclick="acceptS1AI('${match.id}')">Aceptar para revisar</button>
      <button type="button" class="btn btn-secondary btn-sm" onclick="rejectS1AI('${match.id}')">Rechazar</button>
    </div>
  `;
}

window.acceptS1AI = function(id) {
  preselectItinerary(id);
  showFeedback('Sugerencia seleccionada en el formulario para tu revisión.');
};

window.rejectS1AI = function(id) {
  state.s1RejectedAI.push(id);
  renderS1AI();
};

window.resetS1AI = function() {
  state.s1RejectedAI = [];
  renderS1AI();
};

function initS1() {
  const destSelect = document.getElementById('s1-itin-dest');
  destSelect.innerHTML = DESTINATIONS.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
  const dateInput = document.getElementById('s1-itin-date');
  dateInput.min = getTodayISO();
  dateInput.value = getTodayISO();

  ['s1-search', 's1-budget', 's1-interest'].forEach(id => {
    document.getElementById(id).addEventListener('input', renderS1Cards);
  });

  document.getElementById('s1-clear-filters').addEventListener('click', () => {
    document.getElementById('s1-search').value = '';
    document.getElementById('s1-budget').value = '9999';
    document.getElementById('s1-interest').value = '';
    renderS1Cards();
  });

  document.getElementById('s1-itinerary-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('s1-itin-feedback');
    msgEl.textContent = '';

    const destId = destSelect.value;
    const date = dateInput.value;
    const start = document.getElementById('s1-itin-start').value;
    const end = document.getElementById('s1-itin-end').value;

    if (date < getTodayISO()) {
      msgEl.textContent = 'La fecha no puede ser anterior a hoy.';
      return;
    }
    if (start >= end) {
      msgEl.textContent = 'La hora de inicio debe ser anterior a la hora de fin.';
      return;
    }
    const duplicate = state.itinerary.some(item => item.destId === destId && item.date === date);
    if (duplicate) {
      msgEl.textContent = 'Este destino ya está programado para esa misma fecha.';
      return;
    }
    const overlap = state.itinerary.some(item => item.date === date && start < item.end && end > item.start);
    if (overlap) {
      msgEl.textContent = 'Existe un cruce de horarios con otra actividad en esa fecha.';
      return;
    }

    const dest = DESTINATIONS.find(d => d.id === destId);
    state.itinerary.push({ destId, name: dest.name, date, start, end });
    saveState();
    renderS1Itinerary();
    showFeedback('Actividad agregada al itinerario.');
  });

  document.getElementById('s1-ai-calc').addEventListener('click', renderS1AI);

  renderS1Cards();
  renderS1Saved();
  renderS1Itinerary();
  renderS1AI();
}

// --- SEGMENTO 2: VIAJE FAMILIAR ---
function renderS2Cards() {
  const query = document.getElementById('s2-search').value.toLowerCase();
  const maxPrice = Number(document.getElementById('s2-price').value);
  const minCap = Number(document.getElementById('s2-capacity').value);
  const service = document.getElementById('s2-service').value;
  const container = document.getElementById('s2-cards-container');

  const filtered = LODGINGS.filter(h =>
    (h.name.toLowerCase().includes(query) || h.location.toLowerCase().includes(query)) &&
    h.price <= maxPrice &&
    h.capacity >= minCap &&
    (!service || h.services.includes(service))
  );

  if (filtered.length === 0) {
    container.innerHTML = '<div class="card"><p>No hay alojamientos familiares que coincidan con los filtros.</p></div>';
    return;
  }

  container.innerHTML = filtered.map(h => `
    <article class="card">
      <h2>${h.name}</h2>
      <p><strong>Precio/noche:</strong> S/ ${h.price} | <strong>Capacidad:</strong> ${h.capacity} personas</p>
      <p><strong>Ubicación:</strong> ${h.location}</p>
      <details>
        <summary>Ver detalles y restricciones</summary>
        <p>${h.details}</p>
        <p><strong>Restricción niños:</strong> ${h.childRestriction}</p>
      </details>
      <div class="btn-row">
        <button type="button" class="btn btn-secondary" onclick="addToCompare('${h.id}')">Comparar</button>
        <button type="button" class="btn btn-primary" onclick="openBookingModal('${h.id}')">Reservar</button>
      </div>
    </article>
  `).join('');
}

window.addToCompare = function(id) {
  if (state.compareLodgings.includes(id)) {
    showFeedback('Este alojamiento ya figura en la tabla comparativa.');
    return;
  }
  state.compareLodgings.push(id);
  saveState();
  renderS2Compare();
  showFeedback('Alojamiento agregado a la comparación.');
};

window.removeFromCompare = function(id) {
  state.compareLodgings = state.compareLodgings.filter(item => item !== id);
  saveState();
  renderS2Compare();
  showFeedback('Alojamiento retirado de la comparación.');
};

function renderS2Compare() {
  const tbody = document.getElementById('s2-compare-body');
  if (state.compareLodgings.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7">No hay alojamientos en comparación. Usa el botón "Comparar" en las tarjetas.</td></tr>';
    return;
  }
  tbody.innerHTML = state.compareLodgings.map(id => {
    const h = LODGINGS.find(item => item.id === id);
    if (!h) return '';
    return `
      <tr>
        <td><strong>${h.name}</strong></td>
        <td>S/ ${h.price}</td>
        <td>${h.capacity} personas</td>
        <td>${h.location}</td>
        <td>${h.services.join(', ')}</td>
        <td>${h.cancellation}</td>
        <td><button type="button" class="btn btn-danger btn-sm" onclick="removeFromCompare('${h.id}')">Retirar</button></td>
      </tr>
    `;
  }).join('');
}

window.openBookingModal = function(hotelId) {
  const hotel = LODGINGS.find(h => h.id === hotelId);
  if (!hotel) return;
  const modal = document.getElementById('booking-modal');
  document.getElementById('modal-hotel-title').textContent = `Reservar: ${hotel.name}`;
  document.getElementById('book-hotel-id').value = hotel.id;
  document.getElementById('book-restrictions-info').textContent =
    `Capacidad máxima: ${hotel.capacity} personas. Restricción: ${hotel.childRestriction}`;
  document.getElementById('booking-error').textContent = '';
  document.getElementById('book-auth-check').checked = false;

  const today = getTodayISO();
  const checkin = document.getElementById('book-checkin');
  const checkout = document.getElementById('book-checkout');
  checkin.min = today;
  checkin.value = today;
  checkout.min = today;

  modal.showModal();
};

function renderS2Bookings() {
  const list = document.getElementById('s2-bookings-list');
  if (state.bookings.length === 0) {
    list.innerHTML = '<li>Aún no tienes reservas familiares registradas.</li>';
    return;
  }
  list.innerHTML = state.bookings.map((b, idx) => `
    <li>
      <div>
        <strong>${b.hotelName}</strong> <span class="status-tag">${b.status}</span><br>
        <small>Ingreso: ${b.checkin} | Salida: ${b.checkout} | ${b.adults} adultos, ${b.children} niños</small>
      </div>
      <button type="button" class="btn btn-danger btn-sm" onclick="cancelBooking(${idx})">Cancelar reserva</button>
    </li>
  `).join('');
}

window.cancelBooking = function(idx) {
  if (confirm('¿Confirmas que deseas cancelar esta reserva simulada?')) {
    state.bookings[idx].status = 'Cancelada';
    saveState();
    renderS2Bookings();
    showFeedback('Estado de reserva actualizado a Cancelada.');
  }
};

function renderS2AI() {
  const budget = Number(document.getElementById('s2-ai-budget').value);
  const members = Number(document.getElementById('s2-ai-members').value);
  const service = document.getElementById('s2-ai-service').value;
  const box = document.getElementById('s2-ai-result');

  const candidates = LODGINGS.filter(h => !state.s2RejectedAI.includes(h.id));
  const match = candidates.find(h => h.price <= budget && h.capacity >= members && h.services.includes(service));

  if (!match) {
    box.innerHTML = `
      <p>No hay alojamientos disponibles que cumplan todos esos criterios o ya fueron rechazados.</p>
      <button type="button" class="btn btn-secondary btn-sm" onclick="resetS2AI()">Restablecer sugerencias</button>
    `;
    return;
  }

  box.innerHTML = `
    <p><strong>Alojamiento recomendado:</strong> ${match.name}</p>
    <p><strong>Motivo:</strong> Tiene capacidad para ${match.capacity} personas (requieres ${members}), precio S/ ${match.price} y cuenta con ${service}.</p>
    <div class="btn-row">
      <button type="button" class="btn btn-accent btn-sm" onclick="acceptS2AI('${match.id}')">Aceptar y comparar</button>
      <button type="button" class="btn btn-secondary btn-sm" onclick="rejectS2AI('${match.id}')">Rechazar</button>
    </div>
  `;
}

window.acceptS2AI = function(id) {
  addToCompare(id);
};

window.rejectS2AI = function(id) {
  state.s2RejectedAI.push(id);
  renderS2AI();
};

window.resetS2AI = function() {
  state.s2RejectedAI = [];
  renderS2AI();
};

function initS2() {
  ['s2-search', 's2-price', 's2-capacity', 's2-service'].forEach(id => {
    document.getElementById(id).addEventListener('input', renderS2Cards);
  });

  document.getElementById('s2-clear-filters').addEventListener('click', () => {
    document.getElementById('s2-search').value = '';
    document.getElementById('s2-price').value = '9999';
    document.getElementById('s2-capacity').value = '1';
    document.getElementById('s2-service').value = '';
    renderS2Cards();
  });

  const modal = document.getElementById('booking-modal');
  document.getElementById('modal-close-btn').addEventListener('click', () => modal.close());
  document.getElementById('modal-cancel-btn').addEventListener('click', () => modal.close());

  document.getElementById('booking-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errEl = document.getElementById('booking-error');
    errEl.textContent = '';

    const hotelId = document.getElementById('book-hotel-id').value;
    const hotel = LODGINGS.find(h => h.id === hotelId);
    const checkin = document.getElementById('book-checkin').value;
    const checkout = document.getElementById('book-checkout').value;
    const adults = Number(document.getElementById('book-adults').value);
    const children = Number(document.getElementById('book-children').value);
    const authorized = document.getElementById('book-auth-check').checked;

    if (checkin < getTodayISO() || checkout <= checkin) {
      errEl.textContent = 'Verifica las fechas: la salida debe ser posterior al ingreso.';
      return;
    }
    if (adults + children > hotel.capacity) {
      errEl.textContent = `La cantidad total (${adults + children}) supera la capacidad máxima (${hotel.capacity}).`;
      return;
    }
    if (hotel.id === 'h2' && children > 3) {
      errEl.textContent = 'Restricción del alojamiento: máximo 3 niños por bungalow.';
      return;
    }
    if (!authorized) {
      errEl.textContent = 'Debes autorizar y confirmar la reserva antes de continuar.';
      return;
    }

    const duplicate = state.bookings.some(b => b.hotelId === hotelId && b.checkin === checkin && b.status !== 'Cancelada');
    if (duplicate) {
      errEl.textContent = 'Ya existe una reserva activa para este alojamiento en la misma fecha.';
      return;
    }

    state.bookings.push({
      hotelId,
      hotelName: hotel.name,
      checkin,
      checkout,
      adults,
      children,
      status: 'Confirmada (Simulación)'
    });
    saveState();
    renderS2Bookings();
    modal.close();
    showFeedback(`Reserva simulada confirmada en ${hotel.name}.`);
  });

  document.getElementById('s2-ai-calc').addEventListener('click', renderS2AI);

  renderS2Cards();
  renderS2Compare();
  renderS2Bookings();
  renderS2AI();
}

// --- SEGMENTO 3: TURISMO ACCESIBLE ---
function renderS3Cards() {
  const diff = document.getElementById('s3-difficulty').value;
  const access = document.getElementById('s3-access').value;
  const loc = document.getElementById('s3-location').value;
  const container = document.getElementById('s3-cards-container');

  const filtered = ACTIVITIES.filter(a =>
    (!diff || a.difficulty === diff) &&
    (!access || a.conditions.includes(access)) &&
    (!loc || a.location === loc)
  );

  if (filtered.length === 0) {
    container.innerHTML = '<div class="card"><p>No hay actividades que coincidan con los filtros seleccionados.</p></div>';
    return;
  }

  container.innerHTML = filtered.map(a => `
    <article class="card">
      <h2>${a.name}</h2>
      <p><strong>Ubicación:</strong> ${a.location}</p>
      <p><strong>Dificultad:</strong> ${a.difficulty}</p>
      <details>
        <summary>Ver condiciones y detalles</summary>
        <p>${a.details}</p>
        <p><strong>Condiciones:</strong> ${a.conditions.join(', ')}</p>
      </details>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" onclick="addToAccessiblePlan('${a.id}')">Agregar al plan</button>
      </div>
    </article>
  `).join('');
}

function verifyAccessibility() {
  const errEl = document.getElementById('s3-verify-error');
  errEl.textContent = '';

  const checkedPrefs = Array.from(document.querySelectorAll('#s3-prefs-group input:checked')).map(cb => cb.value);
  const actId = document.getElementById('s3-activity-select').value;

  if (checkedPrefs.length === 0 || !actId) {
    errEl.textContent = 'Debes marcar al menos una preferencia y seleccionar una actividad.';
    return;
  }

  const activity = ACTIVITIES.find(a => a.id === actId);
  const compatible = checkedPrefs.filter(p => activity.conditions.includes(p));
  const pending = checkedPrefs.filter(p => !activity.conditions.includes(p));
  const percent = Math.round((compatible.length / checkedPrefs.length) * 100);

  const bar = document.getElementById('s3-progress-bar');
  bar.style.width = `${percent}%`;
  bar.textContent = `${percent}% compatible`;

  document.getElementById('s3-verify-summary').innerHTML =
    `Actividad evaluada: <strong>${activity.name}</strong> (${compatible.length} de ${checkedPrefs.length} condiciones seleccionadas coinciden).`;

  const warningHTML = pending.length > 0
    ? `<div class="info-box"><strong>Advertencia de condiciones pendientes/incompatibles:</strong> No cumple con: ${pending.join(', ')}.</div>`
    : `<div class="info-box"><strong>Compatible:</strong> Cumple todas tus preferencias seleccionadas.</div>`;

  document.getElementById('s3-verify-details').innerHTML = `
    <div class="info-box"><strong>Condiciones compatibles:</strong> ${compatible.length ? compatible.join(', ') : 'Ninguna'}</div>
    ${warningHTML}
  `;
}

window.addToAccessiblePlan = function(id) {
  if (state.accessiblePlan.includes(id)) {
    showFeedback('Esta actividad ya forma parte de tu plan accesible.');
    return;
  }
  state.accessiblePlan.push(id);
  saveState();
  renderS3Plan();
  showFeedback('Actividad agregada a tu plan de viaje accesible.');
};

window.removeFromAccessiblePlan = function(id) {
  if (confirm('¿Retirar esta actividad del plan accesible?')) {
    state.accessiblePlan = state.accessiblePlan.filter(item => item !== id);
    saveState();
    renderS3Plan();
    showFeedback('Actividad retirada del plan.');
  }
};

function renderS3Plan() {
  const list = document.getElementById('s3-plan-list');
  if (state.accessiblePlan.length === 0) {
    list.innerHTML = '<li>Tu plan accesible aún no tiene actividades agregadas.</li>';
    return;
  }
  list.innerHTML = state.accessiblePlan.map(id => {
    const act = ACTIVITIES.find(a => a.id === id);
    if (!act) return '';
    return `
      <li>
        <span><strong>${act.name}</strong> (${act.location} - Dificultad: ${act.difficulty})</span>
        <button type="button" class="btn btn-danger btn-sm" onclick="removeFromAccessiblePlan('${id}')">Eliminar</button>
      </li>
    `;
  }).join('');
}

function renderS3AI() {
  const mobility = document.getElementById('s3-ai-mobility').value;
  const diff = document.getElementById('s3-ai-diff').value;
  const support = document.getElementById('s3-ai-support').value;
  const box = document.getElementById('s3-ai-result');

  const candidates = ACTIVITIES.filter(a => !state.s3RejectedAI.includes(a.id));
  const match = candidates.find(a =>
    a.difficulty === diff && (a.conditions.includes(mobility) || a.conditions.includes(support))
  );

  if (!match) {
    box.innerHTML = `
      <p>No hay más actividades sugeridas con esos criterios o ya fueron descartadas.</p>
      <button type="button" class="btn btn-secondary btn-sm" onclick="resetS3AI()">Restablecer sugerencias</button>
    `;
    return;
  }

  box.innerHTML = `
    <p><strong>Actividad recomendada:</strong> ${match.name} (${match.location})</p>
    <p><strong>Motivo:</strong> Tiene dificultad ${match.difficulty} y ofrece ${match.conditions.join(', ')}.</p>
    <div class="btn-row">
      <button type="button" class="btn btn-accent btn-sm" onclick="acceptS3AI('${match.id}')">Seleccionar para verificar</button>
      <button type="button" class="btn btn-secondary btn-sm" onclick="rejectS3AI('${match.id}')">Rechazar</button>
    </div>
  `;
}

window.acceptS3AI = function(id) {
  const select = document.getElementById('s3-activity-select');
  select.value = id;
  select.focus();
  showFeedback('Actividad seleccionada en el verificador para tu revisión.');
};

window.rejectS3AI = function(id) {
  state.s3RejectedAI.push(id);
  renderS3AI();
};

window.resetS3AI = function() {
  state.s3RejectedAI = [];
  renderS3AI();
};

function initS3() {
  const select = document.getElementById('s3-activity-select');
  select.innerHTML = '<option value="">-- Elige una actividad --</option>' +
    ACTIVITIES.map(a => `<option value="${a.id}">${a.name} (${a.location})</option>`).join('');

  ['s3-difficulty', 's3-access', 's3-location'].forEach(id => {
    document.getElementById(id).addEventListener('change', renderS3Cards);
  });

  document.getElementById('s3-clear-filters').addEventListener('click', () => {
    document.getElementById('s3-difficulty').value = '';
    document.getElementById('s3-access').value = '';
    document.getElementById('s3-location').value = '';
    renderS3Cards();
  });

  document.getElementById('s3-verify-btn').addEventListener('click', verifyAccessibility);
  document.getElementById('s3-ai-calc').addEventListener('click', renderS3AI);

  renderS3Cards();
  renderS3Plan();
  renderS3AI();
}

// --- INICIALIZACIÓN GENERAL ---
document.addEventListener('DOMContentLoaded', () => {
  loadState();

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.goto));
  });

  initProfile();
  applyUserPreferences();
  initS1();
  initS2();
  initS3();
});