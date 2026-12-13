const events = [
  { id: 1, title: "Echoes of Tomorrow", category: "Concert", date: "Jan 16, 2027 · 7:30 PM", city: "New York", venue: "The Grand Arena", price: 89, mark: "ECHOES", art: "linear-gradient(135deg, #7139DB 0%, #292B63 55%, #11152F 100%)", description: "A cinematic live concert featuring soaring performances and an unforgettable electric atmosphere." },
  { id: 2, title: "Tech Summit 2027", category: "Conference", date: "Feb 20, 2027 · 9:00 AM", city: "San Francisco", venue: "Innovation Hall", price: 145, mark: "TECH", art: "linear-gradient(135deg, #24456E 0%, #6D55BB 58%, #15183A 100%)", description: "Meet the builders shaping the next era of technology through talks, workshops and curated networking." },
  { id: 3, title: "Colors of the City", category: "Festival", date: "Feb 28, 2027 · 2:00 PM", city: "Chicago", venue: "Riverside Gallery", price: 35, mark: "COLORS", art: "linear-gradient(135deg, #B84E78 0%, #7C50B8 52%, #24234D 100%)", description: "A vibrant celebration of urban art, emerging artists and stories told across modern cityscapes." },
  { id: 4, title: "Midnight Jazz Session", category: "Concert", date: "Mar 12, 2027 · 9:00 PM", city: "New York", venue: "Blue Note Club", price: 65, mark: "JAZZ", art: "linear-gradient(135deg, #C58A57 0%, #6A3E71 50%, #17182E 100%)", description: "An intimate night of celebrated jazz artists, warm grooves and live performance." },
  { id: 5, title: "Future Forward Expo", category: "Conference", date: "Mar 25, 2027 · 10:30 AM", city: "Austin", venue: "Convention Center", price: 55, mark: "FUTURE", art: "linear-gradient(135deg, #2F9B9C 0%, #5D57B7 55%, #16182F 100%)", description: "Explore tomorrow through product launches, future-focused exhibitions and demonstrations." },
  { id: 6, title: "Championship Finals", category: "Sports", date: "Apr 08, 2027 · 6:00 PM", city: "Los Angeles", venue: "Unity Stadium", price: 120, mark: "FINALS", art: "linear-gradient(135deg, #D06A3C 0%, #7A376C 52%, #17182F 100%)", description: "Witness the season-defining championship under the lights in a night of elite competition." },
  { id: 7, title: "Neon Lights Festival", category: "Festival", date: "Apr 17, 2027 · 5:00 PM", city: "Miami", venue: "Oceanfront Park", price: 78, mark: "NEON", art: "linear-gradient(135deg, #D84B9C 0%, #5D42AD 55%, #17182F 100%)", description: "A sunset-to-midnight festival with immersive stages, visual art and international talent." },
  { id: 8, title: "Grand Slam Night", category: "Sports", date: "Apr 24, 2027 · 8:00 PM", city: "Boston", venue: "North Arena", price: 92, mark: "GRAND", art: "linear-gradient(135deg, #477FC1 0%, #6D4AB1 55%, #17182F 100%)", description: "An elite evening of fast action, championship-level athletes and arena atmosphere." },
  { id: 9, title: "Indie Rising Live", category: "Concert", date: "May 02, 2027 · 7:00 PM", city: "Seattle", venue: "The Foundry", price: 48, mark: "RISING", art: "linear-gradient(135deg, #799B67 0%, #604A9A 55%, #17182F 100%)", description: "Discover breakout artists and fresh independent sounds in an intimate live setting." },
  { id: 10, title: "Digital Culture Forum", category: "Conference", date: "May 15, 2027 · 10:00 AM", city: "Denver", venue: "Metro Conference Hall", price: 70, mark: "DIGITAL", art: "linear-gradient(135deg, #397FA5 0%, #7B51AF 55%, #17182F 100%)", description: "A practical forum for creators, leaders and innovators shaping digital culture." },
  { id: 11, title: "Summer Soundscape", category: "Festival", date: "Jun 05, 2027 · 4:30 PM", city: "Portland", venue: "Garden Fields", price: 82, mark: "SUMMER", art: "linear-gradient(135deg, #68A35F 0%, #9C6597 55%, #17182F 100%)", description: "A relaxed outdoor music gathering with food, art, and a carefully curated lineup." },
  { id: 12, title: "City Marathon Cup", category: "Sports", date: "Jun 13, 2027 · 8:30 AM", city: "Chicago", venue: "Lakefront Route", price: 40, mark: "MARATHON", art: "linear-gradient(135deg, #3E9EA3 0%, #5A61A6 55%, #17182F 100%)", description: "Run the city's iconic waterfront course and celebrate at the finish festival." },
  { id: 13, title: "Acoustic Under Stars", category: "Concert", date: "Jun 26, 2027 · 8:30 PM", city: "Nashville", venue: "Starlight Amphitheater", price: 58, mark: "STARS", art: "linear-gradient(135deg, #B76C73 0%, #5D4C9D 55%, #17182F 100%)", description: "A warm open-air evening of acoustic music beneath the stars." },
  { id: 14, title: "Creative Business Expo", category: "Conference", date: "Jul 09, 2027 · 9:30 AM", city: "Atlanta", venue: "Peachtree Center", price: 95, mark: "CREATE", art: "linear-gradient(135deg, #D08A45 0%, #7254A8 55%, #17182F 100%)", description: "Practical insight, inspiring speakers and networking for modern creative businesses." },
  { id: 15, title: "World Street Festival", category: "Festival", date: "Jul 18, 2027 · 12:00 PM", city: "San Diego", venue: "Harbor Square", price: 32, mark: "WORLD", art: "linear-gradient(135deg, #C74E62 0%, #4C7DB0 55%, #17182F 100%)", description: "A global celebration of street food, music, dance and cultural performance." },
  { id: 16, title: "Champions Basketball Night", category: "Sports", date: "Aug 07, 2027 · 7:30 PM", city: "Dallas", venue: "Victory Arena", price: 110, mark: "COURT", art: "linear-gradient(135deg, #C67C40 0%, #4D4E9A 55%, #17182F 100%)", description: "See elite teams battle under the arena lights in a premier basketball showcase." }
];

const eventGrid = document.getElementById("eventGrid");
const trendingList = document.getElementById("trendingList");
const categoryFilter = document.getElementById("categoryFilter");
const cityFilter = document.getElementById("cityFilter");
const eventSearch = document.getElementById("eventSearch");
const sortFilter = document.getElementById("sortFilter");
const heroSearch = document.getElementById("heroSearch");
const modal = document.getElementById("eventModal");
let visibleCount = 9;

function getFilteredEvents() {
  const query = eventSearch.value.trim().toLowerCase();
  let result = events.filter(event => {
    const matchesCategory = categoryFilter.value === "All" || event.category === categoryFilter.value;
    const matchesCity = cityFilter.value === "All" || event.city === cityFilter.value;
    const matchesQuery = `${event.title} ${event.venue} ${event.city}`.toLowerCase().includes(query);
    return matchesCategory && matchesCity && matchesQuery;
  });
  if (sortFilter.value === "price-low") result.sort((a, b) => a.price - b.price);
  if (sortFilter.value === "price-high") result.sort((a, b) => b.price - a.price);
  return result;
}

function formatPrice(price) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(price);
}

function renderEvents() {
  const result = getFilteredEvents().slice(0, visibleCount);
  eventGrid.innerHTML = result.length ? result.map((event, index) => `
    <article class="event-card" style="animation-delay:${index * 35}ms">
      <div class="event-art" style="--art:${event.art}" data-mark="${event.mark}">
        <span class="event-category">${event.category}</span>
        <button class="favorite-button" type="button" data-favorite="${event.id}" aria-label="Add ${event.title} to favourites">♡</button>
      </div>
      <div class="event-body">
        <div class="event-date">${event.date}</div>
        <h3>${event.title}</h3>
        <div class="event-location">⌖ ${event.venue}, ${event.city}</div>
        <div class="event-footer">
          <div><small>FROM</small><strong>${formatPrice(event.price)}</strong></div>
          <button type="button" data-event="${event.id}">View details</button>
        </div>
      </div>
    </article>
  `).join("") : `<div class="empty-state" style="grid-column:1/-1;padding:50px 20px;text-align:center;background:white;border-radius:10px;border:1px dashed #dddde7;color:#77798A"><strong style="display:block;color:#171827;margin-bottom:5px">No events found</strong>Try another search or filter.</div>`;
}

function renderTrending() {
  trendingList.innerHTML = events.slice(0, 4).map(event => `
    <button class="trend-item" type="button" data-event="${event.id}" style="width:100%;border:0;background:none;text-align:left;color:white">
      <span class="trend-art" style="--art:${event.art}"></span>
      <span class="trend-info"><small>${event.category}</small><strong>${event.title}</strong><span>${formatPrice(event.price)} · ${event.city}</span></span>
    </button>
  `).join("");
}

function populateCities() {
  const cities = [...new Set(events.map(event => event.city))].sort();
  cities.forEach(city => {
    const option = document.createElement("option");
    option.value = city;
    option.textContent = city;
    cityFilter.appendChild(option);
  });
}

function openEvent(eventId) {
  const event = events.find(item => item.id === Number(eventId));
  if (!event) return;
  document.getElementById("modalArt").style.setProperty("--art", event.art);
  document.getElementById("modalCategory").textContent = event.category;
  document.getElementById("modalTitle").textContent = event.title;
  document.getElementById("modalMeta").textContent = `${event.date} · ${event.venue}, ${event.city}`;
  document.getElementById("modalDescription").textContent = event.description;
  document.getElementById("modalPrice").textContent = formatPrice(event.price);
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

document.querySelectorAll(".category-card").forEach(card => {
  card.addEventListener("click", () => {
    categoryFilter.value = card.dataset.category;
    visibleCount = events.length;
    renderEvents();
    document.getElementById("events").scrollIntoView({ behavior: "smooth" });
  });
});

[eventSearch, categoryFilter, cityFilter, sortFilter].forEach(control => {
  control.addEventListener(control.tagName === "SELECT" ? "change" : "input", () => {
    visibleCount = events.length;
    renderEvents();
  });
});

document.getElementById("heroSearchButton").addEventListener("click", () => {
  eventSearch.value = heroSearch.value;
  visibleCount = events.length;
  renderEvents();
  document.getElementById("events").scrollIntoView({ behavior: "smooth" });
});
heroSearch.addEventListener("keydown", event => {
  if (event.key === "Enter") document.getElementById("heroSearchButton").click();
});
document.getElementById("openSearch").addEventListener("click", () => {
  eventSearch.focus();
  document.getElementById("events").scrollIntoView({ behavior: "smooth" });
});
document.getElementById("viewAll").addEventListener("click", () => {
  visibleCount = events.length;
  categoryFilter.value = "All";
  cityFilter.value = "All";
  eventSearch.value = "";
  renderEvents();
});

document.addEventListener("click", event => {
  const detailsButton = event.target.closest("[data-event]");
  if (detailsButton) openEvent(detailsButton.dataset.event);

  const favoriteButton = event.target.closest("[data-favorite]");
  if (favoriteButton) {
    favoriteButton.classList.toggle("active");
    favoriteButton.textContent = favoriteButton.classList.contains("active") ? "♥" : "♡";
    showToast(favoriteButton.classList.contains("active") ? "Added to favourites" : "Removed from favourites");
  }
});

document.getElementById("modalClose").addEventListener("click", closeModal);
modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
});
document.getElementById("modalAction").addEventListener("click", () => showToast("Ticket selection opened"));
document.getElementById("membershipButton").addEventListener("click", () => showToast("Membership details selected"));
document.getElementById("newsletterForm").addEventListener("submit", event => {
  event.preventEventDefault?.();
  event.preventDefault();
  showToast("You're part of the community!");
  event.currentTarget.reset();
});

populateCities();
renderTrending();
renderEvents();
