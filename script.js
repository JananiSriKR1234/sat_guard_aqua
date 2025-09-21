const sensorState = { ph: null, turbidity: null, temp: null };
let simInterval = null;

// DOM references
const phEl = document.getElementById('ph');
const turbEl = document.getElementById('turbidity');
const tempEl = document.getElementById('temp');
const gpsEl = document.getElementById('gps');
const lastUpdateEl = document.getElementById('lastUpdate');
const precisionSummary = document.getElementById('precisionSummary');
const dataSourceEl = document.getElementById('dataSource');

// Live chart
const liveCtx = document.getElementById('liveChart').getContext('2d');
const liveChart = new Chart(liveCtx, {
  type: 'line',
  data: { labels: [], datasets: [
    { label:'pH', data:[], tension:0.3 },
    { label:'Turbidity', data:[], tension:0.3 },
    { label:'Temp', data:[], tension:0.3 }
  ]},
  options: { responsive:true }
});

// Comparison chart
const compCtx = document.getElementById('compareChart').getContext('2d');
const compareChart = new Chart(compCtx, {
  type:'bar',
  data:{ labels:['pH','Turbidity','Temp'], datasets:[
    { label:'Sensor', data:[0,0,0] },
    { label:'Satellite', data:[0,0,0] }
  ]},
  options:{ responsive:true }
});

// Simulation
function simulateSensorData(){
  return {
    ph: +(6.5 + Math.random()*2).toFixed(2),
    turbidity: +(1 + Math.random()*8).toFixed(2),
    temp: +(20 + Math.random()*10).toFixed(1)
  };
}
function updateSensorUI(r){
  sensorState.ph = r.ph; sensorState.turbidity = r.turbidity; sensorState.temp = r.temp;
  phEl.textContent = r.ph;
  turbEl.textContent = r.turbidity;
  tempEl.textContent = r.temp;
  lastUpdateEl.textContent = new Date().toLocaleString();
}
function pushToLiveChart(r){
  const now = new Date().toLocaleTimeString();
  liveChart.data.labels.push(now);
  if(liveChart.data.labels.length>20) liveChart.data.labels.shift();
  liveChart.data.datasets[0].data.push(r.ph);
  liveChart.data.datasets[1].data.push(r.turbidity);
  liveChart.data.datasets[2].data.push(r.temp);
  compareChart.update();
  liveChart.update();
}

// Simulation controls
document.getElementById('simulate').onclick = ()=>{
  if(simInterval) return;
  simInterval = setInterval(()=>{
    const r = simulateSensorData();
    updateSensorUI(r);
    pushToLiveChart(r);
    runComparison();
  }, 3000);
};
document.getElementById('stopSim').onclick = ()=>{
  if(simInterval){ clearInterval(simInterval); simInterval=null; }
};

// Satellite upload
const satInput = document.getElementById('satInput');
const satPreview = document.getElementById('satPreview');
let satImageData = null;

satInput.onchange = e=>{
  const f = e.target.files?.[0]; if(!f) return;
  const reader = new FileReader();
  reader.onload = ()=>{
    satImageData = reader.result;
    satPreview.innerHTML = `<img src=\"${satImageData}\"/>`;
    runComparison();
  };
  reader.readAsDataURL(f);
};
document.getElementById('clearSat').onclick = ()=>{
  satImageData = null;
  satPreview.textContent = 'Drop or upload satellite image here';
};

// Comparison logic
function deriveSatelliteEstimates(){
  if(!satImageData) return { ph:null, turbidity:null, temp:null };
  return {
    ph: +(sensorState.ph ? sensorState.ph-0.1 : 7.0).toFixed(2),
    turbidity: +(sensorState.turbidity ? sensorState.turbidity+0.5 : 3.5).toFixed(2),
    temp: +(sensorState.temp ? sensorState.temp-0.5 : 25).toFixed(1)
  };
}
function runComparison(){
  if(sensorState.ph==null) return;
  const sat = deriveSatelliteEstimates();
  const sensorVals = [sensorState.ph, sensorState.turbidity, sensorState.temp];
  const satVals = [sat.ph, sat.turbidity, sat.temp];
  compareChart.data.datasets[0].data = sensorVals;
  compareChart.data.datasets[1].data = satVals;
  compareChart.update();
  precisionSummary.textContent = `Comparison → pH: ${sensorVals[0]} vs ${satVals[0]}, Turbidity: ${sensorVals[1]} vs ${satVals[1]}, Temp: ${sensorVals[2]} vs ${satVals[2]}`;
}

// GPS
if(navigator.geolocation){
  navigator.geolocation.getCurrentPosition(pos=>{
    gpsEl.textContent = `Location: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
  });
}
