import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue } from 'firebase/database';
import './App.css';

const firebaseConfig = {
  apiKey: "AIzaSyBq_5hpdlyvo8IUhSRIyZhCgtVnmAdV7zU",
  authDomain: "touch-sensor-84fa0.firebaseapp.com",
  databaseURL: "https://touch-sensor-84fa0-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "touch-sensor-84fa0",
  storageBucket: "touch-sensor-84fa0.firebasestorage.app",
  messagingSenderId: "1075797850210",
  appId: "1:1075797850210:web:0331d5458f1729a0b3f93b",
  measurementId: "G-F5B4FDK67W"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

function App() {
  const [sensorData, setSensorData] = useState({
    gasLevel: 0,
    humidity: 0,
    pulseRate: 0,
    temperature: 0
  });
  
  const [settings, setSettings] = useState({
    gasThreshold: 0,
    humidityMax: 0,
    humidityMin: 0,
    tempMax: 0,
    tempMin: 0
  });
  
  const [status, setStatus] = useState({
    alert: false,
    lastUpdate: '',
    message: ''
  });

  const [history, setHistory] = useState({
    gasLevel: [],
    humidity: [],
    pulseRate: [],
    temperature: []
  });

  useEffect(() => {
    const dataRef = ref(database, 'smart_incubator');
    
    const unsubscribe = onValue(dataRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Update sensor readings
        if (data.readings) {
          const newReadings = {
            gasLevel: data.readings.gasLevel || 0,
            humidity: data.readings.humidity || 0,
            pulseRate: data.readings.pulseRate || 0,
            temperature: data.readings.temperature || 0
          };
          setSensorData(newReadings);
          
          // Update history (keep last 20 readings)
          setHistory(prev => ({
            gasLevel: [...prev.gasLevel.slice(-19), newReadings.gasLevel],
            humidity: [...prev.humidity.slice(-19), newReadings.humidity],
            pulseRate: [...prev.pulseRate.slice(-19), newReadings.pulseRate],
            temperature: [...prev.temperature.slice(-19), newReadings.temperature]
          }));
        }
        
        // Update settings
        if (data.settings) {
          setSettings({
            gasThreshold: data.settings.gasThreshold || 0,
            humidityMax: data.settings.humidityMax || 0,
            humidityMin: data.settings.humidityMin || 0,
            tempMax: data.settings.tempMax || 0,
            tempMin: data.settings.tempMin || 0
          });
        }
        
        // Update status
        if (data.status) {
          setStatus({
            alert: data.status.alert || false,
            lastUpdate: data.status.lastUpdate || '',
            message: data.status.message || ''
          });
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const WaveGraph = ({ data, color, max = 100 }) => {
    const width = 300;
    const height = 80;
    const padding = 10;
    
    if (data.length < 2) return <div className="wave-graph" />;
    
    const maxValue = Math.max(...data, max);
    const minValue = Math.min(...data, 0);
    const range = maxValue - minValue || 1;
    
    const points = data.map((value, index) => {
      const x = (index / (data.length - 1)) * (width - 2 * padding) + padding;
      const y = height - padding - ((value - minValue) / range) * (height - 2 * padding);
      return `${x},${y}`;
    }).join(' ');
    
    return (
      <svg className="wave-graph" viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id={`gradient-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style={{ stopColor: color, stopOpacity: 0.5 }} />
            <stop offset="100%" style={{ stopColor: color, stopOpacity: 0.1 }} />
          </linearGradient>
        </defs>
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points={`${padding},${height - padding} ${points} ${width - padding},${height - padding}`}
          fill={`url(#gradient-${color})`}
          opacity="0.3"
        />
      </svg>
    );
  };

  return (
    <div className="App">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>🥚 Smart Incubator Monitor</h1>
          <div className="status-badge">
            <span className={`status-indicator ${status.alert ? 'alert' : 'normal'}`}></span>
            <span>{status.alert ? 'Alert' : 'Normal'}</span>
          </div>
        </div>
        {status.message && (
          <div className={`status-message ${status.alert ? 'alert' : ''}`}>
            {status.message}
          </div>
        )}
        <div className="last-update">
          Last Update: {status.lastUpdate || 'Waiting for data...'}
        </div>
      </header>

      <div className="dashboard-container">
        <div className="cards-grid">
          {/* Temperature Card */}
          <div className="sensor-card temperature-card">
            <div className="card-header">
              <div className="card-icon">🌡️</div>
              <h3>Temperature</h3>
            </div>
            <div className="card-value">
              <span className="value">{sensorData.temperature}</span>
              <span className="unit">°C</span>
            </div>
            <div className="card-range">
              Range: {settings.tempMin}°C - {settings.tempMax}°C
            </div>
            <WaveGraph data={history.temperature} color="#ff6b6b" max={50} />
          </div>

          {/* Humidity Card */}
          <div className="sensor-card humidity-card">
            <div className="card-header">
              <div className="card-icon">💧</div>
              <h3>Humidity</h3>
            </div>
            <div className="card-value">
              <span className="value">{sensorData.humidity}</span>
              <span className="unit">%</span>
            </div>
            <div className="card-range">
              Range: {settings.humidityMin}% - {settings.humidityMax}%
            </div>
            <WaveGraph data={history.humidity} color="#4ecdc4" max={100} />
          </div>

          {/* Pulse Rate Card */}
          <div className="sensor-card pulse-card">
            <div className="card-header">
              <div className="card-icon">❤️</div>
              <h3>Pulse Rate</h3>
            </div>
            <div className="card-value">
              <span className="value">{sensorData.pulseRate}</span>
              <span className="unit">BPM</span>
            </div>
            <div className="card-range">
              Heart Rate Monitor
            </div>
            <WaveGraph data={history.pulseRate} color="#ff6b9d" max={120} />
          </div>

          {/* Gas Level Card */}
          <div className="sensor-card gas-card">
            <div className="card-header">
              <div className="card-icon">💨</div>
              <h3>Gas Level</h3>
            </div>
            <div className="card-value">
              <span className="value">{sensorData.gasLevel}</span>
              <span className="unit">PPM</span>
            </div>
            <div className="card-range">
              Threshold: {settings.gasThreshold} PPM
            </div>
            <WaveGraph data={history.gasLevel} color="#95e1d3" max={500} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;