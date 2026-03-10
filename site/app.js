/* ============================================
   SensorVault — MQTT + Charts + Interactivity
   ============================================ */

// ─── State ──────────────────────────────────
let mqttClient = null;
let isConnected = false;

const sensorData = {
  temperature: { current: null, min: null, max: null, history: [] },
  humidity: { current: null, min: null, max: null, history: [] },
  light: { current: null, min: null, max: null, history: [] },
};

const MAX_HISTORY = 50; // max data points on chart

// ─── Chart Setup ────────────────────────────
const chartOptions = (label, borderColor, bgColor) => ({
  type: "line",
  data: {
    labels: [],
    datasets: [
      {
        label,
        data: [],
        borderColor,
        backgroundColor: bgColor,
        borderWidth: 2,
        tension: 0.4,
        fill: true,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: borderColor,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: true,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        labels: { color: "#8892b0", font: { size: 12 } },
      },
      tooltip: {
        backgroundColor: "rgba(10, 14, 26, 0.9)",
        titleColor: "#e8eaf6",
        bodyColor: "#e8eaf6",
        borderColor: "rgba(255,255,255,0.1)",
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        ticks: { color: "#8892b0", maxTicksLimit: 8, font: { size: 10 } },
        grid: { color: "rgba(255,255,255,0.04)" },
      },
      y: {
        ticks: { color: "#8892b0", font: { size: 10 } },
        grid: { color: "rgba(255,255,255,0.04)" },
      },
    },
    animation: { duration: 600, easing: "easeInOutQuart" },
  },
});

const chartTemp = new Chart(
  document.getElementById("chartTemp"),
  chartOptions("Temperature (°C)", "#ff0844", "rgba(255,8,68,0.08)"),
);
const chartHumid = new Chart(
  document.getElementById("chartHumid"),
  chartOptions("Humidity (%)", "#0072ff", "rgba(0,114,255,0.08)"),
);
const chartLight = new Chart(
  document.getElementById("chartLight"),
  chartOptions("Light (lux)", "#ffd200", "rgba(255,210,0,0.08)"),
);

// ─── Particle Background ────────────────────
(function initParticles() {
  const canvas = document.getElementById("particleCanvas");
  const ctx = canvas.getContext("2d");
  let particles = [];
  const PARTICLE_COUNT = 60;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  class Particle {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.size = Math.random() * 2 + 0.5;
      this.speedX = (Math.random() - 0.5) * 0.4;
      this.speedY = (Math.random() - 0.5) * 0.4;
      this.opacity = Math.random() * 0.4 + 0.1;
    }
    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
      if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 240, 255, ${this.opacity})`;
      ctx.fill();
    }
  }

  for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Particle());

  function drawLines() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(0, 240, 255, ${0.06 * (1 - dist / 150)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      p.update();
      p.draw();
    });
    drawLines();
    requestAnimationFrame(animate);
  }
  animate();
})();

// ─── Logging ────────────────────────────────
function addLog(message, type = "info") {
  const container = document.getElementById("logContainer");
  const now = new Date();
  const time = now.toLocaleTimeString("en-GB");
  const entry = document.createElement("div");
  entry.className = `log-entry ${type}`;
  entry.innerHTML = `<span class="log-time">${time}</span><span class="log-msg">${message}</span>`;
  container.appendChild(entry);
  container.scrollTop = container.scrollHeight;

  // Keep log limited
  while (container.children.length > 200) {
    container.removeChild(container.firstChild);
  }
}

// ─── Gauge Update ───────────────────────────
// The SVG arc is 270° = 3/4 of full circle.
// circumference = 2 * π * 85 ≈ 534; arc length ≈ 534 * 0.75 ≈ 400 (approx, set in HTML dasharray)
// dashoffset goes from 400 (empty) → 133 (full arc shown).
function setGauge(elementId, percent) {
  const el = document.getElementById(elementId);
  if (!el) return;
  const clamped = Math.max(0, Math.min(100, percent));
  // Arc length = 401 (270° of r=85 circle)
  // offset 401 = empty, offset 0 = full arc
  const offset = 401 - (401 * clamped) / 100;
  el.style.strokeDashoffset = offset;
}

// ─── Update Sensor Display ──────────────────
function updateSensor(type, value) {
  const v = parseFloat(value);
  if (isNaN(v)) return;

  const data = sensorData[type];
  data.current = v;
  if (data.min === null || v < data.min) data.min = v;
  if (data.max === null || v > data.max) data.max = v;

  const timeLabel = new Date().toLocaleTimeString("en-GB");
  data.history.push({ time: timeLabel, value: v });
  if (data.history.length > MAX_HISTORY) data.history.shift();

  // Update card values
  if (type === "temperature") {
    document.getElementById("valueTemp").textContent = v.toFixed(1);
    document.getElementById("minTemp").textContent = data.min.toFixed(1);
    document.getElementById("maxTemp").textContent = data.max.toFixed(1);
    // Gauge: assume range 0–60 °C
    setGauge("gaugeTemp", (v / 60) * 100);
    updateChart(chartTemp, data.history);
    flashCard("cardTemp");
  } else if (type === "humidity") {
    document.getElementById("valueHumid").textContent = v.toFixed(1);
    document.getElementById("minHumid").textContent = data.min.toFixed(1);
    document.getElementById("maxHumid").textContent = data.max.toFixed(1);
    setGauge("gaugeHumid", v); // 0–100%
    updateChart(chartHumid, data.history);
    flashCard("cardHumid");
  } else if (type === "light") {
    document.getElementById("valueLight").textContent = v.toFixed(1);
    document.getElementById("minLight").textContent = data.min.toFixed(1);
    document.getElementById("maxLight").textContent = data.max.toFixed(1);
    // Gauge: 0–100% scale
    setGauge("gaugeLight", v);
    updateChart(chartLight, data.history);
    flashCard("cardLight");
  }
}

function flashCard(cardId) {
  const card = document.getElementById(cardId);
  card.classList.remove("flash");
  void card.offsetWidth; // reflow
  card.classList.add("flash");
}

function updateChart(chart, history) {
  chart.data.labels = history.map((h) => h.time);
  chart.data.datasets[0].data = history.map((h) => h.value);
  chart.update("none");
}

// ─── MQTT Connection ────────────────────────
function toggleConnection() {
  if (isConnected) {
    disconnect();
  } else {
    connect();
  }
}

function connect() {
  const host = "24e1871158284517be3fd3a18d23a9ec.s1.eu.hivemq.cloud";
  const port = 8884;
  const user = "esp_board";
  const pass = "u3uh%dPJ";

  if (!host) {
    addLog("Error: HiveMQ host is required.", "error");
    return;
  }

  const clientId = "sensorvault_" + Math.random().toString(16).substr(2, 8);
  addLog(`Connecting to ${host}:${port} ...`, "info");

  // Create Paho MQTT client (WSS)
  mqttClient = new Paho.MQTT.Client(host, port, "/mqtt", clientId);

  mqttClient.onConnectionLost = function (responseObject) {
    isConnected = false;
    setConnectionUI(false);
    if (responseObject.errorCode !== 0) {
      addLog("Connection lost: " + responseObject.errorMessage, "error");
    }
  };

  mqttClient.onMessageArrived = function (message) {
    handleMessage(message.destinationName, message.payloadString);
  };

  const connectOptions = {
    useSSL: true,
    timeout: 10,
    onSuccess: onConnectSuccess,
    onFailure: onConnectFailure,
  };

  if (user) connectOptions.userName = user;
  if (pass) connectOptions.password = pass;

  mqttClient.connect(connectOptions);
}

function onConnectSuccess() {
  isConnected = true;
  setConnectionUI(true);
  addLog("Connected to HiveMQ Cloud!", "info");

  // Subscribe to configured topics
  const topics = [
    "esp32_temp",
    "esp32_hum",
    "esp32_light",
    "esp32_message",
  ].filter(Boolean);

  topics.forEach((topic) => {
    mqttClient.subscribe(topic, { qos: 0 });
    addLog(`Subscribed to: ${topic}`, "info");
  });
}

function onConnectFailure(err) {
  isConnected = false;
  setConnectionUI(false);
  addLog(
    "Connection failed: " + (err.errorMessage || "Unknown error"),
    "error",
  );
}

function disconnect() {
  if (mqttClient && isConnected) {
    mqttClient.disconnect();
    isConnected = false;
    setConnectionUI(false);
    addLog("Disconnected.", "warn");
  }
}

function setConnectionUI(connected) {
  const dot = document.querySelector(".status-dot");
  const text = document.querySelector(".status-text");
  const btn = document.getElementById("btnConnect");
  const btnText = document.getElementById("btnConnectText");

  if (connected) {
    dot.className = "status-dot online";
    text.textContent = "Connected";
    btn.classList.add("connected");
    btnText.textContent = "Disconnect";
  } else {
    dot.className = "status-dot offline";
    text.textContent = "Disconnected";
    btn.classList.remove("connected");
    btnText.textContent = "Connect";
  }
}

// ─── Message Handler ────────────────────────
function handleMessage(topic, payload) {
  const topicTemp = "esp32_temp";
  const topicHumid = "esp32_hum";
  const topicLight = "esp32_light";
  const topicMessage = "esp32_message";

  addLog(`[${topic}] ${payload}`, "data");

  // ESP32 message → show or dismiss warning banner
  if (topic === topicMessage) {
    if (payload.trim().toLowerCase() === "ok") {
      dismissAlert();
    } else {
      showAlert(payload);
    }
    return;
  }

  // Individual topic handling
  if (topic === topicTemp) {
    updateSensor("temperature", payload);
    return;
  }
  if (topic === topicHumid) {
    updateSensor("humidity", payload);
    return;
  }
  if (topic === topicLight) {
    updateSensor("light", payload);
    return;
  }

  // All-in-one JSON topic (e.g., {"temperature":25.3,"humidity":60,"light":512})
  if (topic === topicAll) {
    try {
      const obj = JSON.parse(payload);
      if (obj.temperature !== undefined)
        updateSensor("temperature", obj.temperature);
      if (obj.humidity !== undefined) updateSensor("humidity", obj.humidity);
      if (obj.light !== undefined) updateSensor("light", obj.light);
    } catch (e) {
      addLog("Failed to parse JSON from " + topic, "error");
    }
    return;
  }

  // Fallback: try parsing as JSON anyway
  try {
    const obj = JSON.parse(payload);
    if (obj.temperature !== undefined)
      updateSensor("temperature", obj.temperature);
    if (obj.humidity !== undefined) updateSensor("humidity", obj.humidity);
    if (obj.light !== undefined) updateSensor("light", obj.light);
  } catch (_) {
    // Not JSON, ignore or handle as raw
  }
}

// ─── Alert Banner ───────────────────────────
let alertTimeout = null;

function showAlert(message) {
  const banner = document.getElementById("alertBanner");
  const text = document.getElementById("alertText");
  const time = document.getElementById("alertTime");

  text.textContent = message;
  time.textContent = new Date().toLocaleTimeString("en-GB");

  // Reset animation
  banner.classList.remove("visible", "pulse");
  void banner.offsetWidth;
  banner.classList.add("visible", "pulse");

  // Auto-dismiss after 15 seconds
  clearTimeout(alertTimeout);
  alertTimeout = setTimeout(() => {
    banner.classList.remove("pulse");
  }, 15000);

  addLog(`⚠ ESP32 Alert: ${message}`, "error");
}

function dismissAlert() {
  const banner = document.getElementById("alertBanner");
  banner.classList.remove("visible", "pulse");
  clearTimeout(alertTimeout);
}

// ─── Initialize with sample values ──────────
addLog(
  "SensorVault initialized. Enter your HiveMQ Cloud credentials and click Connect.",
  "info",
);
