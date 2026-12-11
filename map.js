const map = L.map('map').setView([54.984, 73.375], 14);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);
const group = L.featureGroup().addTo(map);
const field = document.querySelector('#search');
const list = document.querySelector('#list');
const count = document.querySelector('#count');

async function loadMap() {
  const response = await fetch('zones.geojson');
  if (!response.ok) throw new Error('Failed to load parking zones');
  const data = await response.json();
  const zones = data.features.map(feature => {
    const { number, address, approximate, portalNumber } = feature.properties;
    const popup = document.createElement('div');
    const heading = document.createElement('strong');
    heading.textContent = 'Зона № ' + number;
    const location = document.createElement('div');
    location.textContent = address;
    popup.append(heading, location);
    if (approximate || portalNumber !== number) {
      const note = document.createElement('small');
      note.textContent = approximate
        ? 'Примерное место по адресу. Границы участка не опубликованы.'
        : 'Номер в городском сервисе — ' + portalNumber;
      popup.append(note);
    }
    const layer = L.geoJSON(feature, {
      style: { color: '#d10d2a', weight: 5, opacity: .96, fillOpacity: .13,
        dashArray: approximate ? '7 6' : null },
      pointToLayer: (_, latlng) => L.circleMarker(latlng, {
        radius: 7, color: '#d10d2a', weight: 4, dashArray: '4 3', fillOpacity: .13
      })
    }).bindPopup(popup).addTo(group);
    const button = document.createElement('button');
    const label = document.createElement('span');
    label.className = 'num';
    label.textContent = number;
    button.append(label, address);
    button.addEventListener('click', () => {
      map.fitBounds(layer.getBounds(), { maxZoom: 18, padding: [40, 40] });
      layer.openPopup();
    });
    return { number, address, button, layer };
  });
  const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е');
  function filter() {
    const query = normalize(field.value.trim());
    const terms = query.split(/\s+/).filter(Boolean);
    const matches = zones.filter(({number, address}) => /^\d+$/.test(query)
      ? number === Number(query) : terms.every(term => normalize(address).includes(term)));
    const visible = new Set(matches);
    zones.forEach(zone => {
      if (visible.has(zone)) group.addLayer(zone.layer);
      else group.removeLayer(zone.layer);
    });
    list.replaceChildren(...matches.map(zone => zone.button));
    count.textContent = 'На карте ' + matches.length + ' из ' + zones.length + ' зон';
    if (query && group.getBounds().isValid()) {
      map.fitBounds(group.getBounds(), { padding: [26, 26], maxZoom: 17 });
    }
  }
  field.addEventListener('input', filter);
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter' && list.children.length === 1) list.firstElementChild.click();
  });
  filter();
  map.fitBounds(group.getBounds(), { padding: [30, 30], maxZoom: 15 });
}
loadMap().catch(error => {
  count.textContent = 'Не удалось загрузить парковочные зоны. Обновите страницу.';
  console.error(error);
});
