/*
 * Helyosinth - Servidor WiFi base para Nodo Maestro (ESP32 DevKit)
 * Expone el endpoint HTTP GET http://192.168.4.1/datos en formato JSON
 * compatible directamente con la app Android Helyosinth (sin servidores intermedios).
 */

#include <WiFi.h>
#include <WebServer.h>

const char* AP_SSID = "Helyosinth_Biorrefineria";
const char* AP_PASS = "helyosinth2026";

WebServer server(80);

void handleDatos() {
  // Reemplazar estas variables por las lecturas reales de INA219, PH-4502C, DS18B20 y JSN-SR04T
  float phMucilago = 6.15;
  float tempTanque = 31.4;
  int nivelTanque = 70;
  float voltajeMfc = 0.82;
  float corrienteMa = 2.30;
  float voltajeBateria = 3.91;

  // Datos recibidos del Nodo Esclavo por ESP-NOW
  int humedadSuelo = 61;
  float phSuelo = 6.10;
  float tempAmbiente = 23.2;
  int humedadAmbiente = 70;
  int luminosidadLux = 27400;

  String json = "{";
  json += "\"ph_mucilago\":" + String(phMucilago, 2) + ",";
  json += "\"temp_tanque\":" + String(tempTanque, 1) + ",";
  json += "\"nivel_tanque\":" + String(nivelTanque) + ",";
  json += "\"voltaje_mfc\":" + String(voltajeMfc, 3) + ",";
  json += "\"corriente_ma\":" + String(corrienteMa, 2) + ",";
  json += "\"voltaje_bateria\":" + String(voltajeBateria, 2) + ",";
  json += "\"humedad_suelo\":" + String(humedadSuelo) + ",";
  json += "\"ph_suelo\":" + String(phSuelo, 2) + ",";
  json += "\"temp_ambiente\":" + String(tempAmbiente, 1) + ",";
  json += "\"humedad_ambiente\":" + String(humedadAmbiente) + ",";
  json += "\"luminosidad_lux\":" + String(luminosidadLux);
  json += "}";

  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", json);
}

void setup() {
  Serial.begin(115200);
  WiFi.softAP(AP_SSID, AP_PASS);
  Serial.print("Red WiFi Helyosinth iniciada. IP: ");
  Serial.println(WiFi.softAPIP()); // Por defecto 192.168.4.1

  server.on("/datos", HTTP_GET, handleDatos);
  server.begin();
}

void loop() {
  server.handleClient();
}
