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
        // Solo refrescar si estamos en la pestaña de monitoreo...
        if (document.querySelector('#pills-monitor-tab').classList.contains('active')) {
            updateMonitoringUI();
        }

        // --- AGREGAR ESTA LÍNEA AQUÍ ---
        checkNuclearSafety(); // Vigilar reactores siempre (en cualquier pestaña)
        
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
    // Verificar si hay agenda guardada (parsear el JSON si existe)
    let scheduledText = '<span class="text-muted small">Sin programación</span>';
    if (dev.schedule) {
        try {
            const sch = JSON.parse(dev.schedule);
            scheduledText = `<span class="badge bg-info text-dark"><i class="fas fa-clock me-1"></i> ${sch.time} (${sch.action ? 'ON' : 'OFF'})</span>`;
        } catch(e) {}
    }

    specificControls = `
        <div class="mt-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <label class="form-label mb-0">Color e Intensidad</label>
                <button class="btn btn-sm btn-outline-light" onclick="openScheduleModal('${dev.id}')">
                    <i class="far fa-calendar-alt"></i>
                </button>
            </div>
            <div class="mb-2 text-end">${scheduledText}</div>

            <input type="color" class="form-control form-control-color w-100" value="${dev.aux}" 
                onchange="updateDevice('${dev.id}', {aux: this.value})">
            <input type="range" class="form-range mt-2" min="0" max="100" value="${dev.value}"
                onchange="updateDevice('${dev.id}', {value: this.value})">
        </div>
    `;
} else if (dev.type === 'speaker') {
    specificControls = `
        <div class="mt-3">
            <label class="form-label d-flex justify-content-between">
                Volumen <span class="badge bg-primary">${dev.value}%</span>
            </label>
            <input type="range" class="form-range" min="0" max="100" value="${dev.value}"
                onchange="checkSpeakerVolume('${dev.id}', this.value)">
                
            <div class="progress mt-2" style="height: 5px;">
                <div class="progress-bar ${dev.value > 89 ? 'bg-danger' : 'bg-success'}" role="progressbar" style="width: ${dev.value}%"></div>
            </div>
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

// ==========================================
// LÓGICA DE PROGRAMACIÓN (SCHEDULING)
// ==========================================

// 1. Abrir el modal y cargar datos si existen
function openScheduleModal(id) {
    const device = devicesData.find(d => d.id == id);
    document.getElementById('scheduleDevId').value = id;
    
    // Resetear form
    document.getElementById('schTime').value = '';
    document.getElementById('schAction').value = 'true';
    
    // Si ya tiene agenda, llenarla
    if (device.schedule) {
        try {
            const sch = JSON.parse(device.schedule);
            document.getElementById('schTime').value = sch.time;
            document.getElementById('schAction').value = sch.action.toString();
            if(sch.action) {
                document.getElementById('schColor').value = sch.color;
                document.getElementById('schIntensity').value = sch.value;
            }
        } catch(e) { console.log('Error parsing schedule'); }
    }
    
    toggleSchFields();
    new bootstrap.Modal(document.getElementById('scheduleModal')).show();
}

// 2. Mostrar/Ocultar campos de color según si es Encender o Apagar
function toggleSchFields() {
    const isTurnOn = document.getElementById('schAction').value === 'true';
    document.getElementById('schSettings').style.display = isTurnOn ? 'block' : 'none';
}

// 3. Guardar la programación en MockAPI
async function saveSchedule() {
    const id = document.getElementById('scheduleDevId').value;
    const time = document.getElementById('schTime').value;
    const action = document.getElementById('schAction').value === 'true';
    
    if (!time) return alert("Por favor selecciona una hora");

    const scheduleData = {
        time: time,
        action: action,
        color: document.getElementById('schColor').value,
        value: document.getElementById('schIntensity').value
    };

    // Guardamos el objeto como un String JSON en el campo 'schedule'
    await updateDevice(id, { schedule: JSON.stringify(scheduleData) });
    
    // Cerrar modal
    bootstrap.Modal.getInstance(document.getElementById('scheduleModal')).hide();
}

// 4. Borrar la programación
async function clearSchedule() {
    const id = document.getElementById('scheduleDevId').value;
    await updateDevice(id, { schedule: '' }); // Limpiar campo
    bootstrap.Modal.getInstance(document.getElementById('scheduleModal')).hide();
}

// 5. EL CEREBRO: Revisar cada minuto si hay que ejecutar algo
setInterval(() => {
    const now = new Date();
    // Formato HH:MM (ej. "07:15")
    const currentTime = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
    const currentSeconds = now.getSeconds();

    // Solo revisar en el segundo 0 para no ejecutarlo 60 veces en el mismo minuto
    if (currentSeconds === 0) {
        devicesData.forEach(dev => {
            if (dev.schedule) {
                try {
                    const sch = JSON.parse(dev.schedule);
                    
                    // Si la hora coincide...
                    if (sch.time === currentTime) {
                        console.log(`⏰ Ejecutando programación para ${dev.name}`);
                        
                        // Preparamos los cambios
                        let changes = { status: sch.action };
                        
                        // Si es encender, aplicamos también color e intensidad
                        if (sch.action) {
                            changes.aux = sch.color;
                            changes.value = sch.value;
                        }

                        // ¡Ejecutar!
                        updateDevice(dev.id, changes);
                        
                        // Opcional: Mostrar alerta en pantalla
                        alert(`⏰ EJECUTADO: ${dev.name} se ha ${sch.action ? 'Encendido' : 'Apagado'} según lo programado.`);
                    }
                } catch (e) { console.error('Error en schedule', e); }
            }
        });
    }
}, 1000); // Revisar cada segundo

// ==========================================
// LÓGICA DE SEGURIDAD AUDITIVA
// ==========================================

let speakerIdPending = null; // Variable temporal para saber qué bocina corregir

function checkSpeakerVolume(id, value) {
    // Convertir a número por si acaso
    const vol = parseInt(value);

    // Si el volumen es 90 o más, lanzamos la alerta
    if (vol >= 90) {
        speakerIdPending = id; // Guardamos el ID de la bocina peligrosa
        
        // Primero actualizamos visualmente (opcional, para que se vea que subió)
        updateDevice(id, {value: vol}); 
        
        // Mostramos el modal de advertencia
        const modal = new bootstrap.Modal(document.getElementById('volumeAlertModal'));
        modal.show();
    } else {
        // Si es un volumen seguro, actualizamos normal
        updateDevice(id, {value: vol});
    }
}

function applySafeVolume() {
    if (speakerIdPending) {
        // 1. Aplicar el volumen recomendado (65%)
        updateDevice(speakerIdPending, {value: 65});
        
        // 2. Cerrar el modal
        const modalEl = document.getElementById('volumeAlertModal');
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        modalInstance.hide();
        
        // 3. Notificación visual rápida (opcional)
        alert("✅ Niveles de audio restablecidos a zona segura.");
        
        // Limpiar variable
        speakerIdPending = null;
    }
}

// ==========================================
// PROTOCOLO SCRAM (SEGURIDAD NUCLEAR)
// ==========================================

let meltdownActive = false; // Para que no se abra la ventana mil veces
let scramTimer = null;

// Esta función se debe llamar dentro del setInterval que ya tienes (ver paso 3)
function checkNuclearSafety() {
    // Buscar si hay ALGÚN reactor encendido y caliente (> 80%)
    const criticalReactor = devicesData.find(d => 
        d.type === 'reactor' && d.status === true && d.value >= 80
    );

    if (criticalReactor && !meltdownActive) {
        triggerMeltdownSequence();
    }
}

function triggerMeltdownSequence() {
    meltdownActive = true;
    let timeLeft = 5;
    
    // Mostrar Modal de Alerta
    const modalEl = document.getElementById('meltdownModal');
    const modal = new bootstrap.Modal(modalEl);
    modal.show();
    
    // Elemento del contador visual
    const countDisplay = document.getElementById('scramCountdown');
    countDisplay.innerText = timeLeft;

    // Iniciar cuenta regresiva
    scramTimer = setInterval(() => {
        timeLeft--;
        countDisplay.innerText = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(scramTimer);
            scramAllReactors(); // ¡SE ACABÓ EL TIEMPO! APAGAR TODO
        }
    }, 1000);
}

async function scramAllReactors() {
    // 1. Detener el contador si el usuario presionó el botón antes
    clearInterval(scramTimer);

    // 2. Cerrar el modal de alerta roja
    const meltdownModal = bootstrap.Modal.getInstance(document.getElementById('meltdownModal'));
    meltdownModal.hide();

    // 3. Buscar TODOS los reactores (no solo el caliente) y apagarlos
    const allReactors = devicesData.filter(d => d.type === 'reactor');
    
    // Usamos Promise.all para apagarlos todos al mismo tiempo (paralelo)
    const shutdownPromises = allReactors.map(reactor => {
        return updateDevice(reactor.id, {
            status: false,       // Apagar
            value: 0,            // Enfriar a 0
            aux: 'SCRAM SYSTEM'  // Marcar quién lo apagó
        });
    });

    await Promise.all(shutdownPromises);

    // 4. Mostrar el reporte de éxito
    const reportModal = new bootstrap.Modal(document.getElementById('postScramModal'));
    reportModal.show();

    // 5. Resetear la bandera para que el sistema vuelva a vigilar en el futuro
    setTimeout(() => {
        meltdownActive = false;
    }, 5000); // Esperar un poco para evitar bucles inmediatos
}