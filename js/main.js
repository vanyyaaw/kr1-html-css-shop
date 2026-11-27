const storageKey = 'tea-shop-cart-v1';
const maxQuantity = 99;
const currency = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
});
const cart = document.querySelector('[data-cart]');
const rows = cart ? [...cart.querySelectorAll('.cart-item')] : [];
const counter = document.querySelector('.site-header__count');
const productSelect = document.querySelector('#tea');
const cartOption = productSelect?.querySelector('option[value="cart"]');
const checkoutItems = document.querySelector('[name="cart-items"]');
let storageAvailable = true;
let quantities = loadCart();

function loadCart() {
  let raw;
  try {
    raw = localStorage.getItem(storageKey);
  } catch {
    storageAvailable = false;
    return {};
  }

  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    return {};
  }

  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
    return {};
  }
  return Object.fromEntries(Object.entries(saved).filter(([id, quantity]) =>
    /^[a-z][a-z0-9-]*$/.test(id) &&
    Number.isInteger(quantity) && quantity > 0 && quantity <= maxQuantity
  ));
}

function setQuantity(id, quantity) {
  if (quantity > 0) {
    quantities[id] = Math.min(quantity, maxQuantity);
  } else {
    delete quantities[id];
  }

  if (storageAvailable) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(quantities));
    } catch {
      storageAvailable = false;
    }
  }
}

function updateView() {
  const count = Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);
  counter.hidden = count === 0;
  counter.textContent = count;
  counter.setAttribute('aria-label', 'Количество товаров: ' + count);

  if (cartOption) {
    cartOption.disabled = count === 0;
    cartOption.textContent = 'Все товары из корзины (' + count + ')';
    if (!count && productSelect.value === 'cart') productSelect.value = '';
    updateCheckoutItems();
  }
  if (!cart) return;

  let total = 0;
  let visibleRows = 0;
  for (const row of rows) {
    const quantity = quantities[row.id] || 0;
    const subtotal = Number(row.dataset.price) * quantity;
    row.hidden = quantity === 0;
    if (row.hidden) continue;
    visibleRows++;
    total += subtotal;
    row.querySelector('.cart-item__count').textContent = quantity;
    row.querySelector('.cart-item__subtotal').textContent = currency.format(subtotal);
    row.querySelector('[data-increase]').disabled = quantity >= maxQuantity;
  }
  cart.querySelector('.cart__summary').hidden = visibleRows === 0;
  cart.querySelector('.cart__empty').hidden = visibleRows > 0;
  cart.querySelector('.cart__total').textContent = currency.format(total);
  cart.querySelector('[data-storage-notice]').hidden = storageAvailable;
}

if (cart) {
  // Support bookmarked product links from the original catalog.
  const legacyRow = rows.find(row => '#' + row.id === location.hash);
  if (legacyRow) {
    if (!quantities[legacyRow.id]) setQuantity(legacyRow.id, 1);
    history.replaceState(null, '', location.pathname + location.search);
  }
  cart.addEventListener('click', event => {
    const button = event.target.closest('button');
    const row = button?.closest('.cart-item');
    if (!row) return;

    if (storageAvailable) quantities = loadCart();
    const current = quantities[row.id] || 0;
    const delta = button.hasAttribute('data-increase') ? 1 : -1;
    const next = button.hasAttribute('data-remove') ? 0 : current + delta;
    setQuantity(row.id, next);
    updateView();
    if (row.hidden) {
      const remaining = rows.find(item => !item.hidden);
      (remaining?.querySelector('h2 a') || cart.querySelector('.cart__empty a')).focus();
    }
  });
}

for (const link of document.querySelectorAll('[data-add-product]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (storageAvailable) quantities = loadCart();
    const id = link.dataset.addProduct;
    setQuantity(id, (quantities[id] || 0) + 1);
    if (!storageAvailable) return;
    event.preventDefault();
    location.assign('cart.html');
  });
}

const orderDialog = document.querySelector('#order-info');
document.querySelector('#open-order-info')?.addEventListener('click', () => orderDialog.showModal());

updateView();
if (productSelect) {
  const requested = location.hash.slice(1);
  const option = [...productSelect.options].find(item => item.value === requested);
  if (option && !option.disabled) productSelect.value = requested;
  updateCheckoutItems();
}

function updateCheckoutItems() {
  checkoutItems.disabled = productSelect.value !== 'cart';
  checkoutItems.value = checkoutItems.disabled ? '' : JSON.stringify(quantities);
}

productSelect?.addEventListener('change', updateCheckoutItems);

function refreshCart() {
  if (storageAvailable) quantities = loadCart();
  updateView();
}

window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) refreshCart();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshCart();
});
