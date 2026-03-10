#include <Adafruit_Sensor.h>
#include <DHT.h>

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>

// Credentials
const char* ssid = "Huawei Y7";
const char* password = "12345678";
const char* mqtt_broker = "24e1871158284517be3fd3a18d23a9ec.s1.eu.hivemq.cloud";
const char* mqtt_user = "esp_board";
const char* mqtt_pass = "u3uh%dPJ";

WiFiClientSecure espClient;
PubSubClient client(espClient);


#define DHTPIN 15     // Define the pin connected to the sensor's Data pin
#define DHTTYPE DHT11   // Define the sensor type as DHT11

#define LDR 32
#define LIGHT 22
#define BUZZER 23
#define AC 21

DHT dht(DHTPIN, DHTTYPE);

WiFiClientSecure wifiClient;
PubSubClient mqttClient(wifiClient);

void setupMQTT() {
  mqttClient.setServer(mqtt_broker, 8883);
}

void reconnect() {
  Serial.println("Connecting to MQTT Broker...");
  while (!mqttClient.connected()) {
    Serial.println("Reconnecting to MQTT Broker...");
    String clientId = "ESP32Client-";
    clientId += String(random(0xffff), HEX);
    
    if (mqttClient.connect(clientId.c_str(), mqtt_user, mqtt_pass)) {
      Serial.println("Connected to MQTT Broker.");
    } else {
      Serial.print("Failed, rc=");
      Serial.print(mqttClient.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

void setup() {
  // put your setup code here, to run once:
   WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  wifiClient.setInsecure(); // Use this only for testing, it allows connecting without a root certificate
  
  setupMQTT();
  
  Serial.begin(115200);
  dht.begin();
  pinMode(LIGHT, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(AC, OUTPUT);
  delay(200);
}

void loop() {
  if (!mqttClient.connected()) {
    reconnect();
  }
  mqttClient.loop();

  int ldrInput = analogRead(LDR);
  if(ldrInput < 2500){
    digitalWrite(LIGHT, HIGH);
  }else{
    digitalWrite(LIGHT, LOW);
  }
  bool warning = false;
  float temp = dht.readTemperature();
  float humidity = dht.readHumidity();
  if(temp > 25.5){
    digitalWrite(BUZZER, HIGH);
    if(warning == false){
      mqttClient.publish("esp32_message", "High Temp Detected!");
      warning = true;
    }
  }else if(temp > 24.0){
    digitalWrite(AC, HIGH);
  }else if(temp < 23.5){
      digitalWrite(AC, LOW);
  }
    
  if(temp < 25.0 && warning == true){
    digitalWrite(BUZZER, LOW);
    mqttClient.publish("esp32_message", "ok");
    warning = false;
  }
  
  Serial.print("Temp : ");
  Serial.print(temp);
  Serial.print("C/");
  Serial.print("Hum   : ");
  Serial.print(humidity);
  Serial.println("%");

  mqttClient.publish("esp32_temp", String(temp).c_str());
  mqttClient.publish("esp32_hum", String(humidity).c_str());
  mqttClient.publish("esp32_light", String(((float)ldrInput/4095)*100).c_str());
  
  delay(2000);
}
