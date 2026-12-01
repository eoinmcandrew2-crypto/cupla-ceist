// cart.js: Shopping cart (saved in localStorage).
// Used on shop.html (product cards) and cart.html (basket + checkout).
// Needs main.js loaded first for loadJSON, showToast and showLoadError.
// The cart is stored as { productId: quantity }, e.g. { "mug": 2 }.

const CART_KEY = 'cuplaCeistCart';
let products = [];

document.addEventListener('DOMContentLoaded', async () => {
  updateCartCount();

  const container = document.querySelector('#product-grid') || document.querySelector('#cart-items');
  if (!container) return;

  try {
    products = await loadJSON('data/products.json');
  } catch (error) {
    container.innerHTML = '';
    showLoadError(container);
    return;
  }

  renderShop();
  renderCart();
  setUpCheckout();
});

// ---------- Saving and loading ----------

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || {};
  } catch (error) {
    return {};
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (error) {
    // Storage blocked (e.g. private browsing): the cart just won't survive a refresh
  }
  updateCartCount();
}

function addToCart(id) {
  const cart = getCart();
  cart[id] = (cart[id] || 0) + 1;
  saveCart(cart);
}

// amount is +1 or -1. Going below 1 removes the item.
function changeQuantity(id, amount) {
  const cart = getCart();
  cart[id] = (cart[id] || 0) + amount;
  if (cart[id] <= 0) delete cart[id];
  saveCart(cart);
  renderCart();
}

function removeFromCart(id) {
  const cart = getCart();
  delete cart[id];
  saveCart(cart);
  renderCart();
}

// ---------- Helpers ----------

function formatPrice(amount) {
  return `€${amount.toFixed(2)}`;
}

function findProduct(id) {
  return products.find((product) => product.id === id);
}

// Total number of items, shown anywhere there's a [data-cart-count]
function updateCartCount() {
  const count = Object.values(getCart()).reduce((total, qty) => total + qty, 0);
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = count;
  });
}

// ---------- Shop page ----------

function renderShop() {
  const grid = document.querySelector('#product-grid');
  if (!grid) return;

  grid.innerHTML = products.map((product) => `
    <article class="card card--raised product-card">
      <div class="product-img-wrap">
        <img class="product-img" src="${product.image}" alt="${product.name}">
      </div>
      <div class="product-head">
        <h2>${product.name}</h2>
        <span class="badge badge--${product.accent}">${product.badge}</span>
      </div>
      <p class="product-desc">${product.description}</p>
      <div class="product-foot">
        <span class="product-price">${formatPrice(product.price)}</span>
        <button class="btn btn--dark" type="button" data-add="${product.id}">Add to cart</button>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('[data-add]').forEach((button) => {
    button.addEventListener('click', () => {
      addToCart(button.dataset.add);
      showToast(`${findProduct(button.dataset.add).name} added to cart`);
    });
  });
}

// ---------- Cart page ----------

function renderCart() {
  const list = document.querySelector('#cart-items');
  if (!list) return;

  const cart = getCart();
  const ids = Object.keys(cart).filter((id) => findProduct(id));
  const totalEl = document.querySelector('#cart-total');
  const checkout = document.querySelector('#checkout');

  if (ids.length === 0) {
    list.innerHTML = `
      <div class="card cart-empty">
        <h2>Your cart is empty</h2>
        <p>Nothing in here yet. Have a look in the shop.</p>
        <a class="btn btn--dark" href="shop.html">Go to the shop</a>
      </div>`;
    totalEl.textContent = formatPrice(0);
    checkout.hidden = true;
    return;
  }

  let total = 0;
  list.innerHTML = ids.map((id) => {
    const product = findProduct(id);
    const qty = cart[id];
    const lineTotal = product.price * qty;
    total += lineTotal;
    return `
      <article class="card cart-row">
        <img class="cart-img" src="${product.image}" alt="">
        <div class="cart-info">
          <h2>${product.name}</h2>
          <p>${formatPrice(product.price)} each</p>
        </div>
        <div class="qty" aria-label="Quantity">
          <button class="qty-btn" type="button" data-id="${id}" data-change="-1" aria-label="One less ${product.name}">−</button>
          <span class="qty-num" aria-live="polite">${qty}</span>
          <button class="qty-btn" type="button" data-id="${id}" data-change="1" aria-label="One more ${product.name}">+</button>
        </div>
        <span class="line-total">${formatPrice(lineTotal)}</span>
        <button class="remove-btn" type="button" data-remove="${id}">Remove</button>
      </article>`;
  }).join('');

  totalEl.textContent = formatPrice(total);
  checkout.hidden = false;

  list.querySelectorAll('[data-change]').forEach((button) => {
    button.addEventListener('click', () => changeQuantity(button.dataset.id, Number(button.dataset.change)));
  });
  list.querySelectorAll('[data-remove]').forEach((button) => {
    button.addEventListener('click', () => removeFromCart(button.dataset.remove));
  });
}

// ---------- Checkout ----------

// Shows (or clears, if message is empty) the error under one field
function setFieldError(id, message) {
  const input = document.getElementById(id);
  document.getElementById(`${id}-error`).textContent = message;
  input.classList.toggle('is-invalid', message !== '');
  input.setAttribute('aria-invalid', String(message !== ''));
}

function validateCheckout() {
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const address = document.getElementById('address').value.trim();

  setFieldError('name', name.length >= 2 ? '' : 'Please enter your full name.');
  setFieldError('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Please enter a valid email, like name@example.com.');
  setFieldError('address', address.length >= 10 ? '' : 'Please enter your full address (at least 10 characters).');

  return document.querySelectorAll('#checkout-form .is-invalid').length === 0;
}

function setUpCheckout() {
  const form = document.querySelector('#checkout-form');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const summary = document.querySelector('#form-error');

    if (!validateCheckout()) {
      summary.hidden = false;
      shake(summary);
      form.querySelector('.is-invalid').focus();
      return;
    }

    // All good: empty the cart and show the thank-you message
    const firstName = document.getElementById('name').value.trim().split(' ')[0];
    summary.hidden = true;
    saveCart({});
    form.reset();
    document.querySelector('#cart-area').hidden = true;
    document.querySelector('#thank-name').textContent = firstName;
    const thanks = document.querySelector('#thank-you');
    thanks.hidden = false;
    thanks.focus();
  });
}
