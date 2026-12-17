var NASA_KEY = "DEMO_KEY";
var APOD_URL = "https://api.nasa.gov/planetary/apod";
var LAUNCHES_URL = "https://lldev.thespacedevs.com/2.3.0/launches/upcoming/?limit=10";
var PLANETS_URL = "https://solar-system-opendata-proxy.vercel.app/api/planets";

var menuLinks = document.querySelectorAll(".menu-link");
var sections = document.querySelectorAll(".section");

for (var i = 0; i < menuLinks.length; i++) {
  menuLinks[i].addEventListener("click", function (e) {
    e.preventDefault();
    showSection(this.dataset.section);
  });
}

function showSection(id) {
  for (var i = 0; i < sections.length; i++) {
    if (sections[i].id == id) {
      sections[i].classList.remove("hidden");
    } else {
      sections[i].classList.add("hidden");
    }
  }
  for (var j = 0; j < menuLinks.length; j++) {
    menuLinks[j].classList.toggle("active", menuLinks[j].dataset.section == id);
  }
  window.scrollTo(0, 0);
}

function todayString() {
  var d = new Date();
  var month = String(d.getMonth() + 1).padStart(2, "0");
  var day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + month + "-" + day;
}

function formatDate(dateString) {
  var d = new Date(dateString + "T00:00:00");
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

var apodDate = document.getElementById("apodDate");
var apodBox = document.getElementById("apodBox");
var fullBtn = document.getElementById("fullBtn");

apodDate.max = todayString();
apodDate.min = "1995-06-16";
apodDate.value = todayString();

function showApodError(title, text) {
  apodBox.innerHTML = `
    <div class="state">
      <i class="fa-solid fa-triangle-exclamation"></i>
      <p>${title}</p>
      <small>${text}</small>
    </div>`;
  fullBtn.classList.add("hidden");
  document.getElementById("apodTitle").innerHTML = "No data";
  document.getElementById("apodDay").innerHTML = "-";
  document.getElementById("apodText").innerHTML = "Could not load the picture for this date.";
  document.getElementById("apodSub").innerHTML = "Astronomy Picture of the Day";
  document.getElementById("detailDate").innerHTML = "-";
}

async function getApod(date) {
  apodBox.innerHTML = '<div class="state"><div class="spinner"></div><p>Loading image...</p></div>';
  fullBtn.classList.add("hidden");
  document.getElementById("apodTitle").innerHTML = "Loading...";
  document.getElementById("apodText").innerHTML = "Loading description...";

  try {
    var response = await fetch(APOD_URL + "?api_key=" + NASA_KEY + "&date=" + date);

    if (response.status == 429) {
      showApodError("NASA API limit reached", "Try again later or use your own API key");
      return;
    }
    if (!response.ok) {
      showApodError("Failed to load today's image", "Please try again later");
      return;
    }

    var data = await response.json();
    displayApod(data);
  } catch (error) {
    showApodError("Failed to load today's image", "Please check your internet connection");
  }
}

function displayApod(data) {
  if (data.media_type == "video") {
    apodBox.innerHTML = `<iframe src="${data.url}" allowfullscreen></iframe>`;
    fullBtn.classList.add("hidden");
  } else {
    apodBox.innerHTML = `<img src="${data.url}" alt="${data.title}">`;
    fullBtn.href = data.hdurl || data.url;
    fullBtn.classList.remove("hidden");
  }

  document.getElementById("apodTitle").innerHTML = data.title;
  document.getElementById("apodDay").innerHTML = formatDate(data.date);
  document.getElementById("apodText").innerHTML = data.explanation;
  document.getElementById("apodSub").innerHTML = "Astronomy Picture of the Day - " + formatDate(data.date);
  document.getElementById("detailDate").innerHTML = data.date;
  document.getElementById("detailType").innerHTML = data.media_type == "video" ? "Video" : "Image";
  document.getElementById("detailCopy").innerHTML = data.copyright ? data.copyright.trim() : "Public Domain";
}

document.getElementById("loadBtn").addEventListener("click", function () {
  if (apodDate.value == "") {
    showApodError("Please choose a date", "Pick a date from the calendar first");
    return;
  }
  if (apodDate.value > todayString() || apodDate.value < "1995-06-16") {
    showApodError("Invalid date", "Choose a date between Jun 16, 1995 and today");
    return;
  }
  getApod(apodDate.value);
});

document.getElementById("todayBtn").addEventListener("click", function () {
  apodDate.value = todayString();
  getApod(todayString());
});

getApod(todayString());

var featured = document.getElementById("featured");
var launchGrid = document.getElementById("launchGrid");

function launchDate(net) {
  return new Date(net).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC"
  });
}

function shortDate(net) {
  return new Date(net).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC"
  });
}

function launchTime(net) {
  return new Date(net).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC"
  }) + " UTC";
}

function daysLeft(net) {
  var days = Math.ceil((new Date(net) - new Date()) / (1000 * 60 * 60 * 24));
  return days < 0 ? 0 : days;
}

function launchImage(launch) {
  if (launch.image && launch.image.image_url) {
    return launch.image.image_url;
  }
  return "assets/images/launch-placeholder.png";
}

function statusClass(launch) {
  return launch.status.abbrev == "Go" ? "status go" : "status";
}

async function getLaunches() {
  try {
    var response = await fetch(LAUNCHES_URL);
    if (!response.ok) {
      throw new Error("Launches API error");
    }
    var data = await response.json();
    var launches = data.results;

    document.getElementById("launchesCount").innerHTML = launches.length;

    if (launches.length == 0) {
      featured.innerHTML = '<div class="state big"><p>No upcoming launches right now</p></div>';
      return;
    }

    displayFeatured(launches[0]);
    displayLaunches(launches.slice(1));
  } catch (error) {
    featured.innerHTML = `
      <div class="state big">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <p>Failed to load launches</p>
        <small>Please try again later</small>
      </div>`;
  }
}

function displayFeatured(launch) {
  var pad = launch.pad || {};
  var location = pad.location ? pad.location.name : "Unknown";
  var country = pad.country ? pad.country.name : "Unknown";
  var mission = launch.mission ? launch.mission.description : "No mission description available.";

  featured.innerHTML = `
    <div class="featured">
      <div>
        <div class="badges">
          <span class="badge"><i class="fa-solid fa-star"></i> Featured Launch</span>
          <span class="${statusClass(launch)}">${launch.status.abbrev}</span>
        </div>
        <h3>${launch.name}</h3>
        <div class="meta">
          <span><i class="fa-solid fa-building"></i> ${launch.launch_service_provider.name}</span>
          <span><i class="fa-solid fa-rocket"></i> ${launch.rocket.configuration.name}</span>
        </div>
        <div class="countdown">
          <i class="fa-solid fa-clock"></i>
          <div>
            <b>${daysLeft(launch.net)}</b>
            <small>Days Until Launch</small>
          </div>
        </div>
        <div class="boxes">
          <div class="box"><span><i class="fa-solid fa-calendar"></i> Launch Date</span><b>${launchDate(launch.net)}</b></div>
          <div class="box"><span><i class="fa-solid fa-clock"></i> Launch Time</span><b>${launchTime(launch.net)}</b></div>
          <div class="box"><span><i class="fa-solid fa-location-dot"></i> Location</span><b>${location}</b></div>
          <div class="box"><span><i class="fa-solid fa-globe"></i> Country</span><b>${country}</b></div>
        </div>
        <p class="mission">${mission}</p>
        <div class="actions">
          <a href="${pad.wiki_url || "#"}" target="_blank" class="btn btn-blue"><i class="fa-solid fa-circle-info"></i> View Full Details</a>
          <button class="icon-btn fav" aria-label="Favorite"><i class="fa-regular fa-heart"></i></button>
          <button class="icon-btn bell" aria-label="Remind me"><i class="fa-regular fa-bell"></i></button>
        </div>
      </div>
      <div class="featured-img">
        <img src="${launchImage(launch)}" alt="${launch.name}" onerror="this.src='assets/images/launch-placeholder.png'">
      </div>
    </div>`;
}

function displayLaunches(launches) {
  var box = "";

  for (var i = 0; i < launches.length; i++) {
    var l = launches[i];
    var location = l.pad && l.pad.location ? l.pad.location.name : "Unknown";

    box += `
      <div class="launch">
        <div class="launch-img">
          <img src="${launchImage(l)}" alt="${l.name}" onerror="this.src='assets/images/launch-placeholder.png'">
          <span class="${statusClass(l)}">${l.status.abbrev}</span>
        </div>
        <div class="launch-body">
          <div class="info-top">
            <h4>${l.name}</h4>
            <ul>
              <li class="provider"><i class="fa-solid fa-building"></i> ${l.launch_service_provider.name}</li>
              <li><i class="fa-solid fa-calendar"></i> ${shortDate(l.net)}</li>
              <li><i class="fa-solid fa-clock"></i> ${launchTime(l.net)}</li>
              <li><i class="fa-solid fa-rocket"></i> ${l.rocket.configuration.name}</li>
              <li><i class="fa-solid fa-location-dot"></i> ${location}</li>
            </ul>
          </div>
          <div class="launch-foot">
            <a href="${l.pad && l.pad.wiki_url ? l.pad.wiki_url : "#"}" target="_blank" class="btn">Details</a>
            <button class="icon-btn fav" aria-label="Favorite"><i class="fa-regular fa-heart"></i></button>
          </div>
        </div>
      </div>`;
  }

  launchGrid.innerHTML = box;
}

document.addEventListener("click", function (e) {
  var btn = e.target.closest(".fav, .bell");
  if (!btn) return;

  btn.classList.toggle("on");
  var icon = btn.querySelector("i");
  icon.classList.toggle("fa-regular");
  icon.classList.toggle("fa-solid");
});

getLaunches();

var planets = [];
var planetList = document.getElementById("planetList");
var compareBody = document.getElementById("compareBody");

var colors = {
  Mercury: "#6b7280",
  Venus: "#f97316",
  Earth: "#3b82f6",
  Mars: "#dc2626",
  Jupiter: "#fdba74",
  Saturn: "#facc15",
  Uranus: "#22d3ee",
  Neptune: "#2563eb"
};

function planetImage(planet) {
  return "assets/images/" + planet.englishName.toLowerCase() + ".png";
}

function toAU(km) {
  return (km / 149598023).toFixed(2);
}

function millionKm(km) {
  if (km >= 1000000000) {
    return (km / 1000000000).toFixed(2) + "B km";
  }
  return (km / 1000000).toFixed(1) + "M km";
}

function typeClass(type) {
  if (type == "Gas Giant") return "type type-gas";
  if (type == "Ice Giant") return "type type-ice";
  return "type type-terrestrial";
}

function orbitText(days) {
  if (days < 300) {
    return Math.round(days) + " days";
  }
  return (days / 365.25).toFixed(1) + " years";
}

async function getPlanets() {
  try {
    var response = await fetch(PLANETS_URL);
    if (!response.ok) {
      throw new Error("Planets API error");
    }
    var data = await response.json();

    planets = data.bodies.filter(function (body) {
      return body.isPlanet;
    });

    planets.sort(function (a, b) {
      return a.semimajorAxis - b.semimajorAxis;
    });

    document.getElementById("planetsCount").innerHTML = planets.length;
    displayPlanets();
    displayCompare();

    var earth = planets.findIndex(function (p) {
      return p.englishName == "Earth";
    });
    showPlanet(earth == -1 ? 0 : earth);
  } catch (error) {
    planetList.innerHTML = `
      <div class="state big">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <p>Failed to load planets</p>
        <small>Please try again later</small>
      </div>`;
  }
}

function displayPlanets() {
  var box = "";
  for (var i = 0; i < planets.length; i++) {
    box += `
      <button class="planet-card" data-index="${i}">
        <img src="${planetImage(planets[i])}" alt="${planets[i].englishName}">
        <h4>${planets[i].englishName}</h4>
        <p>${toAU(planets[i].semimajorAxis)} AU</p>
      </button>`;
  }
  planetList.innerHTML = box;

  var cards = document.querySelectorAll(".planet-card");
  for (var j = 0; j < cards.length; j++) {
    cards[j].addEventListener("click", function () {
      showPlanet(Number(this.dataset.index));
    });
  }
}

function showPlanet(index) {
  var p = planets[index];
  var moons = p.moons ? p.moons.length : 0;

  var cards = document.querySelectorAll(".planet-card");
  for (var i = 0; i < cards.length; i++) {
    cards[i].classList.toggle("active", i == index);
  }

  document.getElementById("planetInfo").classList.remove("hidden");
  document.getElementById("pImg").src = planetImage(p);
  document.getElementById("pImg").alt = p.englishName;
  document.getElementById("pName").innerHTML = p.englishName;
  document.getElementById("pDesc").innerHTML = p.description || "";

  document.getElementById("pAxis").innerHTML = millionKm(p.semimajorAxis);
  document.getElementById("pRadius").innerHTML = Math.round(p.meanRadius).toLocaleString() + " km";
  document.getElementById("pMass").innerHTML = p.mass.massValue + " × 10^" + p.mass.massExponent + " kg";
  document.getElementById("pDensity").innerHTML = p.density.toFixed(2) + " g/cm³";
  document.getElementById("pOrbit").innerHTML = p.sideralOrbit.toFixed(2) + " days";
  document.getElementById("pRotation").innerHTML = Math.abs(p.sideralRotation).toFixed(2) + " hours";
  document.getElementById("pMoons").innerHTML = moons;
  document.getElementById("pGravity").innerHTML = p.gravity.toFixed(2) + " m/s²";

  document.getElementById("pBy").innerHTML = p.discoveredBy || "Known since antiquity";
  document.getElementById("pDate").innerHTML = p.discoveryDate || "Ancient times";
  document.getElementById("pType").innerHTML = p.bodyType;
  document.getElementById("pVolume").innerHTML = p.vol.volValue + " × 10^" + p.vol.volExponent + " km³";

  document.getElementById("pQuick").innerHTML = `
    <li><i class="fa-solid fa-check"></i> Mass: ${p.mass.massValue} × 10^${p.mass.massExponent} kg</li>
    <li><i class="fa-solid fa-check"></i> Surface gravity: ${p.gravity} m/s²</li>
    <li><i class="fa-solid fa-check"></i> Density: ${p.density} g/cm³</li>
    <li><i class="fa-solid fa-check"></i> Axial tilt: ${p.axialTilt}°</li>`;

  document.getElementById("pPeri").innerHTML = millionKm(p.perihelion);
  document.getElementById("pAph").innerHTML = millionKm(p.aphelion);
  document.getElementById("pEcc").innerHTML = p.eccentricity;
  document.getElementById("pInc").innerHTML = p.inclination + "°";
  document.getElementById("pTilt").innerHTML = p.axialTilt + "°";
  document.getElementById("pTemp").innerHTML = p.avgTemp + " K (" + (p.avgTemp - 273) + "°C)";
  document.getElementById("pEscape").innerHTML = (p.escape / 1000).toFixed(2) + " km/s";
  document.getElementById("pMore").href = "https://science.nasa.gov/" + p.englishName.toLowerCase() + "/";

  var fav = document.getElementById("favBtn");
  fav.classList.remove("on");
  fav.querySelector("i").className = "fa-regular fa-heart";
}

function displayCompare() {
  var rows = "";
  var earthMass = 5.97237;

  for (var i = 0; i < planets.length; i++) {
    var p = planets[i];
    var mass = (p.mass.massValue * Math.pow(10, p.mass.massExponent - 24)) / earthMass;
    var diameter = Math.round(p.equaRadius * 2).toLocaleString();
    var moons = p.moons ? p.moons.length : 0;

    rows += `
      <tr>
        <td><div class="p-name"><span class="p-dot" style="background: ${colors[p.englishName] || "#94a3b8"}"></span>${p.englishName}</div></td>
        <td>${toAU(p.semimajorAxis)}</td>
        <td>${diameter}</td>
        <td>${mass.toFixed(3)}</td>
        <td>${orbitText(p.sideralOrbit)}</td>
        <td>${moons}</td>
        <td><span class="${typeClass(p.type)}">${p.type || "Terrestrial"}</span></td>
      </tr>`;
  }

  compareBody.innerHTML = rows;
}

getPlanets();
