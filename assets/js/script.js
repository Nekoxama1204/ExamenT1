// ==========================================
// CONFIGURACIÓN
// ==========================================
// ¡IMPORTANTE! Pega aquí la URL de tu proyecto de MockAPI (Resource: /devices)
const API_URL = 'https://698f51f2dcc9a4df204a571a.mockapi.io/devices'; 

// Variables globales
let devicesData = [];
let myChart = null;
let historyLog = []; // Simulación de base de datos de logs local para la sesión

// ==========================================
// INICIALIZACIÓN
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    fetchDevices();
    setupEventListeners();
    
    // Tasa de refresco de 2 segundos para monitoreo
    setInterval(() => {
        // Solo refrescar si estamos en la pestaña de monitoreo para ahorrar recursos
        if (document.querySelector('#pills-monitor-tab').classList.contains('active')) {
            updateMonitoringUI();
        }
    }, 2000);
});

// ==========================================
// LÓGICA CRUD (ADMINISTRACIÓN)
// ==========================================
async function fetchDevices() {
    try {
        const response = await fetch(API_URL);
        devicesData = await response.json();
        renderAdminTable();
        renderControlPanel();
    } catch (error) {
        console.error('Error fetching data:', error);
    }
}

async function createDevice(e) {
    e.preventDefault();
    const name = document.getElementById('devName').value;
    const type = document.getElementById('devType').value;
    
    // Valores iniciales por defecto
    const newDevice = {
        name: name,
        type: type,
        status: false,
        value: 0, // Velocidad, Volumen o Intensidad inicial
        aux: type === 'rgb' ? '#ff0000' : 'Detenido', // Color o Estado movimiento
        lastUpdate: new Date().toLocaleTimeString()
    };

    await fetch(API_URL, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(newDevice)
    });

    // Cerrar modal y recargar
    const modal = bootstrap.Modal.getInstance(document.getElementById('addDeviceModal'));
    modal.hide();
    document.getElementById('addDeviceForm').reset();
    fetchDevices();
}

async function deleteDevice(id) {
    if(confirm('¿Seguro que deseas eliminar este dispositivo IoT?')) {
        await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        fetchDevices();
    }
}

function renderAdminTable() {
    const tbody = document.getElementById('adminTableBody');
    tbody.innerHTML = '';
    
    devicesData.forEach(dev => {
        const row = `
            <tr>
                <td>${dev.id}</td>
                <td><span class="fw-bold">${dev.name}</span></td>
                <td><span class="badge bg-secondary">${dev.type.toUpperCase()}</span></td>
                <td>
                    <span class="badge ${dev.status ? 'bg-success' : 'bg-danger'}">
                        ${dev.status ? 'ON' : 'OFF'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="deleteDevice(${dev.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

// ==========================================
// LÓGICA DE CONTROL (INTERRUPTORES)
// ==========================================
function renderControlPanel() {
    const container = document.getElementById('controlContainer');
    container.innerHTML = '';

    devicesData.forEach(dev => {
        let specificControls = '';

        // Generar controles específicos según el tipo
        if (dev.type === 'car') {
            specificControls = `
                <div class="mt-3 text-center">
                    <p class="mb-1 text-muted">Movimiento: <strong>${dev.aux}</strong></p>
                    <div class="btn-group">
                        <button class="btn btn-outline-primary" onclick="updateDevice('${dev.id}', {aux: 'Avanzando'})"><i class="fas fa-arrow-up"></i></button>
                        <button class="btn btn-outline-primary" onclick="updateDevice('${dev.id}', {aux: 'Detenido'})"><i class="fas fa-stop"></i></button>
                        <button class="btn btn-outline-primary" onclick="updateDevice('${dev.id}', {aux: 'Retrocediendo'})"><i class="fas fa-arrow-down"></i></button>
                    </div>
                </div>
            `;
        } else if (dev.type === 'rgb') {
            specificControls = `
                <div class="mt-3">
                    <label class="form-label">Color e Intensidad (${dev.value}%)</label>
                    <input type="color" class="form-control form-control-color w-100" value="${dev.aux}" 
                        onchange="updateDevice('${dev.id}', {aux: this.value})">
                    <input type="range" class="form-range mt-2" min="0" max="100" value="${dev.value}"
                        onchange="updateDevice('${dev.id}', {value: this.value})">
                </div>
            `;
        } else if (dev.type === 'speaker') {
            specificControls = `
                <div class="mt-3">
                    <label class="form-label">Volumen (${dev.value}%)</label>
                    <input type="range" class="form-range" min="0" max="100" value="${dev.value}"
                        onchange="updateDevice('${dev.id}', {value: this.value})">
                </div>
            `;
        }
        else if (dev.type === 'reactor') {
    // Lógica visual: Si la temperatura (value) es mayor a 80, es CRÍTICO
    const tempColor = dev.value > 80 ? 'danger' : (dev.value > 50 ? 'warning' : 'success');
    const coreStatus = dev.value > 90 ? 'PELIGRO DE FUSIÓN' : (dev.status ? 'Estable' : 'Enfriando');
    
    specificControls = `
        <div class="mt-3">
            <label class="form-label d-flex justify-content-between">
                <span>Temperatura del Núcleo</span>
                <span class="badge bg-${tempColor}">${dev.value}°C</span>
            </label>
            
            <div class="progress mb-3" style="height: 20px;">
                <div class="progress-bar progress-bar-striped progress-bar-animated bg-${tempColor}" 
                     role="progressbar" style="width: ${dev.value}%">
                </div>
            </div>

            <div class="alert alert-${dev.status ? 'primary' : 'danger'} py-2 text-center small">
                <strong>Estado:</strong> ${dev.status ? 'Refrigeración Activa ❄️' : 'REFRIGERACIÓN APAGADA 🔥'}
            </div>

            <label class="form-label mt-2">Posición Barras de Control (Potencia)</label>
            <input type="range" class="form-range" min="0" max="100" value="${dev.value}"
                onchange="updateDevice('${dev.id}', {value: this.value, aux: '${coreStatus}'})">
            <div class="form-text text-white-50">Mover slider simula reacción en cadena</div>
        </div>
    `;
}

        const card = `
            <div class="col-md-4 mb-4">
                <div class="card control-card shadow h-100">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <h5 class="card-title mb-0"><i class="fas fa-microchip me-2"></i>${dev.name}</h5>
                            <div class="form-check form-switch">
                                <input class="form-check-input" type="checkbox" 
                                    ${dev.status ? 'checked' : ''} 
                                    onchange="updateDevice('${dev.id}', {status: this.checked})">
                            </div>
                        </div>
                        <div class="status-indicator mb-3">
                            Estado: <span class="fw-bold ${dev.status ? 'text-success' : 'text-muted'}">
                                ${dev.status ? 'ENCENDIDO' : 'APAGADO'}
                            </span>
                        </div>
                        <hr>
                        ${dev.status ? specificControls : '<div class="text-center text-muted mt-4"><i class="fas fa-power-off fa-2x"></i><p>Dispositivo Apagado</p></div>'}
                    </div>
                </div>
            </div>
        `;
        container.innerHTML += card;
    });
}

async function updateDevice(id, changes) {
    // Actualizar timestamp
    changes.lastUpdate = new Date().toLocaleTimeString();
    
    // Actualización optimista (UI primero)
    await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(changes)
    });
    
    // Registrar en log local
    const device = devicesData.find(d => d.id == id);
    addToHistory(device.name, changes);
    
    fetchDevices(); // Refrescar datos
}

// ==========================================
// MONITOREO (GRÁFICAS Y TABLA)
// ==========================================
async function updateMonitoringUI() {
    // Obtener datos frescos sin re-renderizar todo el control para no cortar interacciones
    const response = await fetch(API_URL);
    const freshData = await response.json();
    
    updateChart(freshData);
}

function addToHistory(name, changes) {
    let action = '';
    let val = '-';
    
    if('status' in changes) { action = changes.status ? 'Encendido' : 'Apagado'; }
    else if('value' in changes) { action = 'Ajuste Valor'; val = changes.value; }
    else if('aux' in changes) { action = 'Cambio Aux'; val = changes.aux; }
    
    const log = {
        time: new Date().toLocaleTimeString(),
        device: name,
        action: action,
        val: val
    };
    
    historyLog.unshift(log); // Agregar al inicio
    if (historyLog.length > 10) historyLog.pop(); // Mantener solo 10
    
    renderHistoryTable();
}

function renderHistoryTable() {
    const tbody = document.getElementById('historyTableBody');
    tbody.innerHTML = '';
    historyLog.forEach(log => {
        tbody.innerHTML += `
            <tr>
                <td>${log.time}</td>
                <td>${log.device}</td>
                <td>${log.action}</td>
                <td>${log.val}</td>
            </tr>
        `;
    });
}

function updateChart(data) {
    const ctx = document.getElementById('statusChart').getContext('2d');
    
    const labels = data.map(d => d.name);
    // Para graficar, usamos el 'value' (volumen/velocidad/intensidad)
    // Si está apagado, graficamos 0
    const values = data.map(d => d.status ? d.value : 0);
    const backgroundColors = data.map(d => d.status ? 'rgba(13, 110, 253, 0.6)' : 'rgba(200, 200, 200, 0.2)');

    if (myChart) {
        myChart.data.labels = labels;
        myChart.data.datasets[0].data = values;
        myChart.data.datasets[0].backgroundColor = backgroundColors;
        myChart.update();
    } else {
        myChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Nivel de Actividad (Volumen/Velocidad/Intensidad)',
                    data: values,
                    backgroundColor: backgroundColors,
                    borderColor: 'rgba(13, 110, 253, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: { beginAtZero: true, max: 100 }
                },
                animation: false // Desactivar animación para refresco suave
            }
        });
    }
}

function setupEventListeners() {
    document.getElementById('addDeviceForm').addEventListener('submit', createDevice);
}