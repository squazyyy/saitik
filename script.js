const API = 'http://localhost:3000/api';

let currentProduct = null;

// ==================== AUTH ====================

async function handleRegister() {
    const email = prompt('Введите email');
    const password = prompt('Введите пароль');

    if (!email || !password) return;

    const res = await fetch(API + '/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    alert(data.message);
}

async function handleLogin(event) {
    event.preventDefault();

    const email = document.querySelector('input[type="email"]').value;
    const password = document.querySelector('input[type="password"]').value;

    const res = await fetch(API + '/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    alert(data.message);

    if (res.ok) {
        localStorage.setItem('userEmail', data.user.email);
        localStorage.setItem('isLoggedIn', 'true');
        window.location.href = 'index.html';
    }
}

// ==================== PRODUCTS ====================

async function loadProducts() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    const search = document.getElementById('productSearch')?.value || '';
    const sort = document.getElementById('productSort')?.value || 'new';

    try {
        const res = await fetch(
            `${API}/products?search=${encodeURIComponent(search)}&sort=${sort}`
        );

        const products = await res.json();

        grid.innerHTML = '';

        if (products.length === 0) {
            grid.innerHTML = '<p>Товары не найдены</p>';
            return;
        }

        products.forEach(p => {
            grid.innerHTML += `
                <a href="product.html?id=${p.id}" class="product-card">
                    <div class="product-image-container">
                        <img src="${p.image_url}" alt="${p.name}" class="product-image">
                        <button class="favorite-btn" onclick="event.preventDefault(); event.stopPropagation();">♡</button>
                    </div>

                    <div class="product-info">
                        <p class="product-category">${p.category || ''}</p>
                        <h3 class="product-name">${p.name}</h3>
                        <p class="product-price">
                            ${Number(p.price).toLocaleString('ru-RU')} ₽
                        </p>
                    </div>
                </a>
            `;
        });

    } catch (error) {
        console.error('Ошибка загрузки товаров:', error);
        grid.innerHTML = '<p>Ошибка загрузки товаров</p>';
    }
}

async function loadProductDetails() {
    if (!window.location.search.includes('id=')) return;

    const id = new URLSearchParams(window.location.search).get('id');

    try {
        const res = await fetch(`${API}/products/${id}`);
        const product = await res.json();

        if (!res.ok) {
            alert(product.message || 'Товар не найден');
            window.location.href = 'catalog.html';
            return;
        }

        currentProduct = product;

        document.title = 'Fashion Store - ' + product.name;

        const title = document.querySelector('.product-title');
        if (title) title.textContent = product.name;

        const sku = document.querySelector('.product-sku');
        if (sku) sku.textContent = 'Артикул: FS-' + product.id;

        const price = document.querySelector('.product-price-large');
        if (price) {
            price.textContent = Number(product.price).toLocaleString('ru-RU') + ' ₽';
        }

        const shortDesc = document.querySelector('.product-description');
        if (shortDesc) {
            shortDesc.textContent = product.description || 'Описание отсутствует';
        }

        const fullDesc = document.querySelector('.product-description-full');
        if (fullDesc) {
            fullDesc.textContent = product.description || 'Описание отсутствует';
        }

        const img = document.getElementById('main-image');
        if (img) {
            img.src = product.image_url || 'https://via.placeholder.com/600x700?text=No+Image';
            img.alt = product.name;
        }

        const breadcrumbName = document.querySelector('.breadcrumb-product-name');
        if (breadcrumbName) {
            breadcrumbName.textContent = product.name;
        }

    } catch (error) {
        console.error('Ошибка загрузки товара:', error);
        alert('Ошибка соединения с сервером');
    }
}

// ==================== CART ====================

function getCart() {
    return JSON.parse(localStorage.getItem('cart')) || [];
}

function saveCart(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function addToCart() {
    if (!currentProduct) {
        alert('Товар ещё не загружен');
        return;
    }

    const quantity = Number(document.getElementById('quantity')?.textContent || 1);

    const cart = getCart();
    const existingItem = cart.find(item => Number(item.id) === Number(currentProduct.id));

    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            id: currentProduct.id,
            name: currentProduct.name,
            price: Number(currentProduct.price),
            image: currentProduct.image_url,
            quantity: quantity
        });
    }

    saveCart(cart);
    updateCartCount();

    alert('Товар добавлен в корзину');
}

function renderCart() {
    const container = document.getElementById('cart-items');
    if (!container) return;

    const cart = getCart();

    if (cart.length === 0) {
        container.innerHTML = `
            <div class="empty-cart">
                <div style="font-size: 4rem; margin-bottom: 1rem;">🛒</div>
                <p class="empty-cart-text">Ваша корзина пуста</p>
            </div>
        `;

        document.getElementById('subtotal').textContent = '0 ₽';
        document.getElementById('shipping').textContent = '0 ₽';
        document.getElementById('total').textContent = '0 ₽';

        const checkoutBtn = document.getElementById('checkout-btn');
        if (checkoutBtn) {
            checkoutBtn.disabled = true;
            checkoutBtn.style.opacity = '0.5';
        }

        return;
    }

    container.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-content">
                <div class="cart-item-image">
                    <img src="${item.image}" alt="${item.name}">
                </div>

                <div class="cart-item-details">
                    <h3 class="cart-item-name">${item.name}</h3>

                    <div class="quantity-control">
                        <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">−</button>
                        <span class="quantity-value">${item.quantity}</span>
                        <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                    </div>
                </div>

                <div class="cart-item-actions">
                    <button class="remove-btn" onclick="removeFromCart(${item.id})">✕</button>
                    <p class="cart-item-price">
                        ${(item.price * item.quantity).toLocaleString('ru-RU')} ₽
                    </p>
                </div>
            </div>
        </div>
    `).join('');

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shipping = 500;
    const total = subtotal + shipping;

    document.getElementById('subtotal').textContent = subtotal.toLocaleString('ru-RU') + ' ₽';
    document.getElementById('shipping').textContent = shipping.toLocaleString('ru-RU') + ' ₽';
    document.getElementById('total').textContent = total.toLocaleString('ru-RU') + ' ₽';

    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.disabled = false;
        checkoutBtn.style.opacity = '1';
    }
}

function updateQuantity(id, amount) {
    let cart = getCart();

    const item = cart.find(product => Number(product.id) === Number(id));
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(product => Number(product.id) !== Number(id));
    }

    saveCart(cart);
    renderCart();
    updateCartCount();
}

function removeFromCart(id) {
    let cart = getCart();

    cart = cart.filter(product => Number(product.id) !== Number(id));

    saveCart(cart);
    renderCart();
    updateCartCount();
}

function updateCartCount() {
    const cart = getCart();
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);

    const cartCount = document.getElementById('cart-count');
    if (cartCount) {
        cartCount.textContent = count;
    }
}

function checkout() {
    const cart = getCart();

    if (cart.length === 0) {
        alert('Корзина пуста');
        return;
    }

    alert('Заказ оформлен');
    localStorage.removeItem('cart');

    renderCart();
    updateCartCount();
}

// ==================== ДОП. ФУНКЦИИ ====================

function changeQuantity(amount) {
    const quantityEl = document.getElementById('quantity');
    if (!quantityEl) return;

    let quantity = Number(quantityEl.textContent);
    quantity += amount;

    if (quantity < 1) quantity = 1;

    quantityEl.textContent = quantity;
}

function checkLogin() {
    if (localStorage.getItem('isLoggedIn') === 'true') {
        alert('Вы вошли как: ' + localStorage.getItem('userEmail'));
    } else {
        window.location.href = 'login.html';
    }
}

// ==================== INIT ====================

document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    loadProductDetails();
    renderCart();
    updateCartCount();
    updateAuthUI();

    document.getElementById('productSearch')?.addEventListener('input', loadProducts);
    document.getElementById('productSort')?.addEventListener('change', loadProducts);
});

function logout() {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userEmail');

    alert('Вы вышли из аккаунта');

    updateAuthUI();

    // можно редиректнуть
    window.location.href = 'index.html';
}

function updateAuthUI() {
    const logoutBtn = document.getElementById('logout-btn');

    if (!logoutBtn) return;

    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

    logoutBtn.style.display = isLoggedIn ? 'inline-block' : 'none';
}
