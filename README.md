# SensorVault — ESP32 IoT Environment Monitor

> Real-time temperature, humidity, and light monitoring system using an ESP32, MQTT, and a web dashboard.

---

## 📌 Project Overview

SensorVault is a micro-project built for the **SCS2315 Electronics** module at UCSC. It uses an **ESP32** to read environmental sensor data (temperature, humidity, and light level), publishes it to an **MQTT broker** (HiveMQ Cloud), and displays it on a sleek real-time **web dashboard**.

---

## 🗂️ Project Structure

```
Micro Project/
├── Final_Lab/
│   └── Final_Lab.ino       # Main ESP32 firmware (sensors, WiFi, MQTT, automation)
├── LCD_COM/
│   └── LCD_COM.ino         # Arduino sketch for 16x2 LCD serial display
└── site/
    ├── index.html           # SensorVault web dashboard (UI)
    ├── style.css            # Dashboard styles
    └── app.js               # MQTT client, charts, and interactivity
```

---

## ⚙️ Hardware Components

| Component       | Description                          | Pin (ESP32) |
|-----------------|--------------------------------------|-------------|
| DHT11 Sensor    | Temperature & Humidity sensor        | GPIO 15     |
| LDR             | Light Dependent Resistor             | GPIO 32     |
| LED / Light     | Automatic light control output       | GPIO 22     |
| Buzzer          | High-temperature alert               | GPIO 23     |
| AC Relay        | Air conditioning control output      | GPIO 21     |
| 16x2 LCD        | Serial display (LCD_COM sketch)      | Pins 2–12   |

---

## 🔌 Features

### ESP32 Firmware (`Final_Lab.ino`)
- Connects to WiFi and a **HiveMQ Cloud MQTT broker** over TLS (port 8883)
- Reads **temperature** and **humidity** from the DHT11 sensor every 2 seconds
- Reads **light level** from the LDR and maps it to a percentage
- **Automation logic:**
  - 💡 Automatically turns ON the light when it's dark (`LDR < 2500`)
  - ❄️ Turns ON the AC relay when temperature exceeds 24°C
  - 🔔 Triggers the buzzer and sends an MQTT alert when temperature exceeds 25.5°C
- Publishes sensor data to MQTT topics:
  - `esp32_temp` — temperature (°C)
  - `esp32_hum` — humidity (%)
  - `esp32_light` — light level (%)
  - `esp32_message` — status/alert messages

### LCD Display (`LCD_COM.ino`)
- Reads serial input and displays it on a **16x2 LCD** (HD44780 compatible)
- Supports two-line display split by `/` delimiter

### Web Dashboard (`site/`)
- Live MQTT data via **Paho MQTT WebSocket** client
- Real-time **line charts** for temperature, humidity, and light (Chart.js)
- Animated gauge indicators and min/max tracking
- Animated particle background
- Connection status indicator and activity log

---

## 🚀 Getting Started

### 1. Flash the ESP32
1. Open `Final_Lab/Final_Lab.ino` in the **Arduino IDE**
2. Install the required libraries:
   - `DHT sensor library` (Adafruit)
   - `Adafruit Unified Sensor`
   - `PubSubClient`
   - `WiFi` (built-in for ESP32)
3. Update WiFi and MQTT credentials in the sketch:
   ```cpp
   const char* ssid     = "YOUR_WIFI_SSID";
   const char* password = "YOUR_WIFI_PASSWORD";
   const char* mqtt_broker = "YOUR_HIVEMQ_BROKER";
   const char* mqtt_user   = "YOUR_MQTT_USER";
   const char* mqtt_pass   = "YOUR_MQTT_PASS";
   ```
4. Select your ESP32 board and upload

### 2. Run the Web Dashboard
1. Open `site/index.html` in any modern browser  
   *(or serve via a local HTTP server for full functionality)*
2. Enter your HiveMQ broker credentials in the connection panel
3. Click **Connect** — live sensor data will stream in automatically

---

## 📡 MQTT Topics

| Topic            | Direction  | Description                    |
|------------------|------------|--------------------------------|
| `esp32_temp`     | ESP32 → UI | Temperature in °C              |
| `esp32_hum`      | ESP32 → UI | Humidity in %                  |
| `esp32_light`    | ESP32 → UI | Light level in %               |
| `esp32_message`  | ESP32 → UI | Alert or status messages       |

---

## 🛠️ Dependencies

### Arduino / ESP32
- [Adafruit DHT Sensor Library](https://github.com/adafruit/DHT-sensor-library)
- [Adafruit Unified Sensor](https://github.com/adafruit/Adafruit_Sensor)
- [PubSubClient](https://github.com/knolleary/pubsubclient)

### Web Dashboard
- [Paho MQTT JS Client](https://cdnjs.cloudflare.com/ajax/libs/paho-mqtt/1.0.1/mqttws31.min.js)
- [Chart.js v4](https://www.chartjs.org/)

---

## 📸 Dashboard Preview

> SensorVault features a dark-themed UI with animated particle background, live gauges, real-time line charts, and an activity log panel.

---

## 👤 Author

**Januda Withanage**  
BSc (Hons) in Computer Science — University of Colombo School of Computing (UCSC)  
SCS2315 Electronics — Micro Project (2nd Year, Semester 2)

---

## 📄 License

This project is for academic purposes only.
