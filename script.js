/* ================== CONFIGURATION ================== */
// Numéro WhatsApp au format international, sans + ni espaces (ex: Maroc 06 12 34 56 78 -> 212612345678)
const WHATSAPP_NUMBER = "212600000000";
const CURRENCY = "DH";
const STORE_NAME = "ElectroPro";

/* ================== PRODUITS ==================
   price : nombre (en DH) ou null => "Prix sur demande"
   image : chemin vers une photo (ex: "images/atv312.jpg") ou "" pour une icône par défaut
*/
const PRODUCTS = [
  {
    id: 1,
    brand: "Schneider Electric",
    name: "Variateur de vitesse Altivar 312 – 0,37 kW",
    ref: "ATV312H037N4",
    category: "Variateurs",
    desc: "0,37 kW / 0,5 HP – triphasé 380-500 V. Idéal pour moteurs asynchrones.",
    price: null,
    image: "images/atv312.jpg",
    icon: "🔧"
  },
  {
    id: 2,
    brand: "Schneider Electric",
    name: "Centrale de mesure PowerLogic PM5331",
    ref: "METSEPM5331",
    category: "Mesure",
    desc: "Compteur d'énergie multifonction, alimentation 100-415 V, communication Modbus.",
    price: null,
    image: "images/pm5331.jpg",
    icon: "📟"
  },
  {
    id: 3,
    brand: "Schneider Electric",
    name: "Centrale de mesure EasyLogic PM2220",
    ref: "METSEPM2220",
    category: "Mesure",
    desc: "Afficheur multifonction, alimentation 44-277 V, mesure de puissance et d'énergie.",
    price: null,
    image: "images/pm2220.jpg",
    icon: "📟"
  },
  {
    id: 4,
    brand: "Schneider Electric",
    name: "Disjoncteur ComPacT NSX100H – 3P",
    ref: "C10H3",
    category: "Protection",
    desc: "Nouvelle génération de MCCB, 100 A, 3 pôles. Fourni sans déclencheur (bloc de base).",
    price: null,
    image: "images/nsx100.jpg",
    icon: "⚡"
  },
  {
    id: 5,
    brand: "Siemens",
    name: "Module logique LOGO! 8",
    ref: "LOGO! 8.3 (6ED1052-…)",
    category: "Automates",
    desc: "Mini-automate programmable avec afficheur intégré. Indiquez la référence exacte souhaitée en remarque.",
    price: null,
    image: "images/logo.jpg",
    icon: "🖥️"
  }
];

/* ================== ÉTAT ================== */
let cart = [];
try { cart = JSON.parse(localStorage.getItem("cart")) || []; } catch (e) { cart = []; }
let activeCategory = "Tous";

const $ = (s) => document.querySelector(s);
const grid = $("#productGrid");
const filtersEl = $("#filters");
const cartEl = $("#cart");
const overlay = $("#overlay");

/* ================== AFFICHAGE PRODUITS ================== */
function formatPrice(p) {
  return p == null ? "Prix sur demande" : p.toLocaleString("fr-FR") + " " + CURRENCY;
}

function renderFilters() {
  const cats = ["Tous", ...new Set(PRODUCTS.map(p => p.category))];
  filtersEl.innerHTML = cats.map(c =>
    `<button class="filter ${c === activeCategory ? "active" : ""}" data-cat="${c}">${c}</button>`
  ).join("");
}

function renderProducts() {
  const list = PRODUCTS.filter(p => activeCategory === "Tous" || p.category === activeCategory);
  grid.innerHTML = list.map(p => `
    <article class="card">
      <div class="card-img">
        ${p.image ? `<img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.parentNode.textContent='${p.icon}'">` : p.icon}
      </div>
      <div class="card-body">
        <span class="brand">${p.brand}</span>
        <h3>${p.name}</h3>
        <span class="ref">Réf : ${p.ref}</span>
        <p class="desc">${p.desc}</p>
        <div class="price">${formatPrice(p.price)}</div>
        <div class="card-actions">
          <button class="btn btn-primary" data-add="${p.id}">Ajouter au panier</button>
        </div>
      </div>
    </article>
  `).join("");
}

/* ================== PANIER ================== */
function saveCart() {
  try { localStorage.setItem("cart", JSON.stringify(cart)); } catch (e) {}
}

function addToCart(id) {
  const item = cart.find(i => i.id === id);
  if (item) item.qty++;
  else cart.push({ id, qty: 1 });
  saveCart();
  renderCart();
  openCart();
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function removeItem(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function renderCart() {
  const box = $("#cartItems");
  const count = cart.reduce((s, i) => s + i.qty, 0);
  $("#cartCount").textContent = count;
  $("#sendBtn").disabled = cart.length === 0;

  if (!cart.length) {
    box.innerHTML = `<p class="empty">Votre panier est vide.</p>`;
    return;
  }

  box.innerHTML = cart.map(i => {
    const p = PRODUCTS.find(x => x.id === i.id);
    if (!p) return "";
    return `
      <div class="item">
        <div class="item-info">
          <strong>${p.name}</strong>
          <small>Réf : ${p.ref}</small>
          <div class="qty">
            <button data-minus="${p.id}" aria-label="Moins">−</button>
            <span>${i.qty}</span>
            <button data-plus="${p.id}" aria-label="Plus">+</button>
          </div>
        </div>
        <div style="text-align:right">
          <div>${p.price == null ? "Sur demande" : (p.price * i.qty).toLocaleString("fr-FR") + " " + CURRENCY}</div>
          <button class="remove" data-remove="${p.id}">Supprimer</button>
        </div>
      </div>`;
  }).join("");
}

function openCart() {
  cartEl.classList.add("open");
  overlay.classList.add("show");
  cartEl.setAttribute("aria-hidden", "false");
}
function closeCart() {
  cartEl.classList.remove("open");
  overlay.classList.remove("show");
  cartEl.setAttribute("aria-hidden", "true");
}

/* ================== WHATSAPP ================== */
function buildMessage(name, phone, city, note) {
  let total = 0, hasUnknown = false;
  const lines = cart.map((i, idx) => {
    const p = PRODUCTS.find(x => x.id === i.id);
    if (p.price == null) hasUnknown = true; else total += p.price * i.qty;
    return `${idx + 1}. ${p.name}\n   Réf : ${p.ref} | Qté : ${i.qty}` +
           (p.price != null ? ` | ${(p.price * i.qty).toLocaleString("fr-FR")} ${CURRENCY}` : "");
  });

  let msg = `🛒 *Nouvelle commande – ${STORE_NAME}*\n\n${lines.join("\n")}\n\n`;
  if (total > 0) msg += `💰 Total ${hasUnknown ? "(partiel) " : ""}: ${total.toLocaleString("fr-FR")} ${CURRENCY}\n`;
  if (hasUnknown) msg += `ℹ️ Certains prix sont à confirmer.\n`;
  msg += `\n👤 Nom : ${name}\n📞 Tél : ${phone}\n📍 Ville : ${city}`;
  if (note) msg += `\n📝 Remarque : ${note}`;
  return msg;
}

function sendOrder(e) {
  e.preventDefault();
  if (!cart.length) return;
  const name = $("#name").value.trim();
  const phone = $("#phone").value.trim();
  const city = $("#city").value.trim();
  const note = $("#note").value.trim();
  if (!name || !phone || !city) return;

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage(name, phone, city, note))}`;
  window.open(url, "_blank");
}

/* ================== ÉVÉNEMENTS ================== */
filtersEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cat]");
  if (!btn) return;
  activeCategory = btn.dataset.cat;
  renderFilters();
  renderProducts();
});

grid.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-add]");
  if (btn) addToCart(Number(btn.dataset.add));
});

$("#cartItems").addEventListener("click", (e) => {
  const t = e.target;
  if (t.dataset.plus) changeQty(Number(t.dataset.plus), 1);
  if (t.dataset.minus) changeQty(Number(t.dataset.minus), -1);
  if (t.dataset.remove) removeItem(Number(t.dataset.remove));
});

$("#openCart").addEventListener("click", openCart);
$("#closeCart").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCart(); });
$("#orderForm").addEventListener("submit", sendOrder);

/* ================== INIT ================== */
$("#year").textContent = new Date().getFullYear();
$("#contactWa").href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Bonjour, je souhaite un renseignement sur un produit.")}`;
renderFilters();
renderProducts();
renderCart();
