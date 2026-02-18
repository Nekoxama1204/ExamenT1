# 🌐 IoT Dashboard - Sistema de Gestión Centralizada

![Project Status](https://img.shields.io/badge/Status-Finalizado-success)
![Version](https://img.shields.io/badge/Version-1.0.0-blue)
![Tech](https://img.shields.io/badge/Tech-HTML5%20%7C%20JS%20%7C%20Bootstrap5-orange)

## 📑 Descripción General
Este proyecto es una solución **Single Page Application (SPA)** desarrollada para la materia de **Introducción al IoT**. El objetivo principal es la administración, control y monitoreo en tiempo real de dispositivos inteligentes mediante una arquitectura Cliente-Servidor simulada con **MockAPI**.

La aplicación destaca por su interfaz futurista y la implementación de **lógica de negocio compleja**, incluyendo protocolos de seguridad automatizados y programación de tareas, superando las funciones básicas de un CRUD tradicional.

---

## 🚀 Dispositivos y Funcionalidades Específicas

El sistema gestiona cuatro tipos de dispositivos con comportamientos únicos:

### 1. ☢️ Reactor Nuclear (Experimental)
El componente más complejo del sistema. Simula la operación de un núcleo de fisión.
* **Variables:** Temperatura del núcleo (0-100°C) y Sistema de Refrigeración (ON/OFF).
* **Lógica Avanzada (Protocolo SCRAM):**
    * Monitoreo constante de temperatura en segundo plano.
    * **Alerta Crítica:** Si la temperatura supera el **80%**, se activa una cuenta regresiva de 5 segundos.
    * **Auto-Contención:** Si el usuario no interviene, el sistema fuerza el apagado de **TODOS** los reactores y restablece sus valores a 0 para evitar una fusión del núcleo.

### 2. 💡 Iluminación RGB Inteligente
Control de ambientación con capacidad de automatización.
* **Variables:** Color (Hexadecimal) e Intensidad (0-100%).
* **Lógica Avanzada (Scheduling):**
    * Permite **programar una hora específica** para el encendido o apagado automático.
    * El sistema verifica cada minuto la agenda guardada en la nube y ejecuta la acción sin intervención del usuario.

### 3. 🔊 Sistema de Audio (Bocina IoT)
Gestión de audio con enfoque en la salud del usuario.
* **Variables:** Nivel de Volumen (0-100%).
* **Lógica Avanzada (Guardián Auditivo):**
    * Detecta intentos de subir el volumen por encima del **90%**.
    * Bloquea la acción mostrando una advertencia de salud.
    * Ofrece un botón de "Volumen Seguro" que ajusta automáticamente el nivel al **65%**.

### 4. 🏎️ Vehículo Autónomo (Carrito RC)
Telemetría básica de movilidad.
* **Variables:** Estado de movimiento (Avanzando, Detenido, Retrocediendo).
* **Control:** Interfaz de botones direccionales directos.

---

## 🛠️ Stack Tecnológico

* **Frontend:** HTML5, CSS3 (Animaciones personalizadas).
* **Framework UI:** Bootstrap 5 (Diseño Responsivo y Modales).
* **Lógica:** JavaScript Vanilla (ES6+).
* **Backend / Persistencia:** MockAPI (RESTful API).
* **Visualización de Datos:** Chart.js para gráficas en tiempo real.

---

## 👨‍💻 Autor

Diseñado y Desarrollado por:  
**Ing. Gael Quiroz Bautista** *Tecnológico Nacional de México - Campus Pachuca* *Ingeniería en Sistemas Computacionales* 📅 2026