// ==========================================
// GESTION DES TÂCHES
// ==========================================

let tasks = JSON.parse(localStorage.getItem('tasks')) || [];

// Afficher les tâches
function renderTasks() {
  const taskList = document.getElementById('taskList');
  taskList.innerHTML = '';
  
  if (tasks.length === 0) {
    taskList.innerHTML = '<li style="justify-content: center; color: #999;">Aucune tâche pour le moment 😊</li>';
    return;
  }
  
  tasks.forEach((task, index) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <span>${task}</span>
      <button onclick="deleteTask(${index})">❌</button>
    `;
    taskList.appendChild(li);
  });
}

// Ajouter une tâche
function addTask() {
  const input = document.getElementById('taskInput');
  const taskText = input.value.trim();
  
  if (taskText) {
    tasks.push(taskText);
    localStorage.setItem('tasks', JSON.stringify(tasks));
    input.value = '';
    renderTasks();
    
    // Animation
    const taskList = document.getElementById('taskList');
    const lastTask = taskList.lastElementChild;
    if (lastTask) {
      lastTask.style.animation = 'none';
      setTimeout(() => {
        lastTask.style.animation = 'slideIn 0.3s ease';
      }, 10);
    }
  }
}

// Supprimer une tâche
function deleteTask(index) {
  tasks.splice(index, 1);
  localStorage.setItem('tasks', JSON.stringify(tasks));
  renderTasks();
}

// ==========================================
// MÉTÉO
// ==========================================

async function loadWeather() {
  const weatherDiv = document.getElementById('weather');
  
  try {
    // Demander la permission de géolocalisation
    if (!navigator.geolocation) {
      weatherDiv.innerHTML = '<p>❌ Géolocalisation non supportée</p>';
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        
        try {
          const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
          );
          
          if (!response.ok) throw new Error('Erreur API');
          
          const data = await response.json();
          const temp = Math.round(data.current_weather.temperature);
          const windSpeed = Math.round(data.current_weather.windspeed);
          
          // Emoji selon température
          let emoji = '🌤️';
          if (temp < 0) emoji = '❄️';
          else if (temp < 10) emoji = '🌥️';
          else if (temp > 25) emoji = '☀️';
          
          weatherDiv.innerHTML = `
            <p>${emoji} ${temp}°C • 💨 ${windSpeed} km/h</p>
          `;
        } catch (error) {
          weatherDiv.innerHTML = '<p>❌ Erreur de chargement météo</p>';
        }
      },
      (error) => {
        weatherDiv.innerHTML = '<p>❌ Géolocalisation refusée</p>';
      }
    );
  } catch (error) {
    weatherDiv.innerHTML = '<p>❌ Erreur météo</p>';
  }
}

// ==========================================
// NOTIFICATIONS
// ==========================================

async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    alert('Les notifications ne sont pas supportées');
    return false;
  }
  
  if (Notification.permission === 'granted') {
    return true;
  }
  
  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
  
  return false;
}

async function testNotification() {
  const granted = await requestNotificationPermission();
  
  if (granted) {
    new Notification('📝 ToDoList Météo', {
      body: 'Les notifications fonctionnent ! 🎉',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: 'test-notification',
      requireInteraction: false
    });
  } else {
    alert('Permission de notification refusée');
  }
}

// ==========================================
// SERVICE WORKER
// ==========================================

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js')
    .then((registration) => {
      console.log('✅ Service Worker enregistré:', registration.scope);
      updateStatus('✅ PWA activée - Fonctionne hors ligne');
    })
    .catch((error) => {
      console.log('❌ Erreur Service Worker:', error);
      updateStatus('❌ Mode en ligne uniquement');
    });
}

// ==========================================
// DÉTECTION ONLINE/OFFLINE
// ==========================================

window.addEventListener('online', () => {
  document.body.classList.remove('offline');
  updateStatus('✅ Connexion rétablie');
  loadWeather();
});

window.addEventListener('offline', () => {
  document.body.classList.add('offline');
  updateStatus('📡 Mode hors ligne');
});

function updateStatus(message) {
  const status = document.getElementById('status');
  status.textContent = message;
}

// ==========================================
// INITIALISATION
// ==========================================

window.addEventListener('DOMContentLoaded', () => {
  renderTasks();
  loadWeather();
  
  // Demander permission notifications au premier clic
  document.addEventListener('click', () => {
    requestNotificationPermission();
  }, { once: true });
  
  // Status initial
  if (navigator.onLine) {
    updateStatus('✅ En ligne');
  } else {
    document.body.classList.add('offline');
    updateStatus('📡 Mode hors ligne');
  }
});