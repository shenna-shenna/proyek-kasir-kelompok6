// ▼▼▼ IMPOR FUNGSI-FUNGSI DARI FIREBASE SDK ▼▼▼
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-app.js";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, updateDoc, writeBatch } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";

// ▼▼▼ PASTE KONFIGURASI FIREBASE ANDA DI SINI ▼▼▼
const firebaseConfig = {
  apiKey: "AIzaSyChocKSvpFbL5kqkCqGJR1V6HRvVNpLWsM",
  authDomain: "kasir-petshop-edd00.firebaseapp.com",
  projectId: "kasir-petshop-edd00",
  storageBucket: "kasir-petshop-edd00.appspot.com",
  messagingSenderId: "431750933699",
  appId: "1:431750933699:web:295d6b63d6b437906a0676"
};

// --- KONEKSI FIREBASE ---
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const productsCollection = collection(db, "products");

// --- DATABASE LOKAL & STATE APLIKASI ---
let products = []; // Data produk akan dimuat dari Firestore ke sini
let cart = [];
let currentPage = 'login-page';
let activeCategory = 'Semua';

// --- ELEMEN DOM ---
const pages = {
    'login-page': document.getElementById('login-page'),
    'cashier-page': document.getElementById('cashier-page'),
    'customer-page': document.getElementById('customer-page'),
    'add-item-page': document.getElementById('add-item-page'),
    'inventory-page': document.getElementById('inventory-page')
};
const addItemForm = document.getElementById('add-item-form');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalMessage = document.getElementById('modal-message');
const modalButtons = document.getElementById('modal-buttons');

// --- FUNGSI TAMPILAN ---

function renderInventoryPage() {
    const pageContainer = pages['inventory-page'];
    
    let tableRowsHTML = products.map(p => `
        <tr class="bg-white hover:bg-orange-50 transition-colors border-b">
            <td class="px-4 py-3 font-medium text-slate-900">${p.id}</td>
            <td class="px-4 py-3 flex items-center gap-3">
                <img src="${p.image || 'https://placehold.co/100x100/f97316/ffffff?text=?'}" alt="${p.name}" class="w-12 h-12 object-cover rounded-md">
                <span>${p.name}</span>
            </td>
            <td class="px-4 py-3">${formatRupiah(p.price)}</td>
            <td class="px-4 py-3">${p.stock}</td>
            <td class="px-4 py-3">
                <button onclick="confirmDeleteProduct('${p.id}', '${p.name}')" class="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-3 rounded-lg text-xs transition">
                    Hapus
                </button>
            </td>
        </tr>
    `).join('');

    pageContainer.innerHTML = `
        <header class="flex justify-between items-center mb-6 bg-white p-4 rounded-xl shadow-lg">
            <h2 class="text-3xl font-bold text-gray-800">Kelola Inventaris</h2>
            <button onclick="showPage('cashier-page')" class="btn-secondary">Kembali ke Kasir</button>
        </header>
        <div class="bg-white p-6 rounded-xl shadow-lg overflow-x-auto">
            ${products.length > 0 ? `
            <table class="w-full text-sm text-left text-slate-600">
                <thead class="text-xs text-slate-700 uppercase bg-orange-100">
                    <tr>
                        <th scope="col" class="px-4 py-3 rounded-l-lg">Barcode</th>
                        <th scope="col" class="px-4 py-3">Produk</th>
                        <th scope="col" class="px-4 py-3">Harga</th>
                        <th scope="col" class="px-4 py-3">Stok</th>
                        <th scope="col" class="px-4 py-3 rounded-r-lg">Aksi</th>
                    </tr>
                </thead>
                <tbody>${tableRowsHTML}</tbody>
            </table>` : `<p class="text-center text-gray-500 py-8">Belum ada produk di database.</p>`}
        </div>`;
}

// ... Sisa fungsi render (renderMainPage, renderCart, dll) tetap sama seperti sebelumnya ...
function renderMainPage(userType) { const isCashier = userType === 'cashier'; const pageContainer = pages[`${userType}-page`]; const categories = ['Semua', ...new Set(products.map(p => p.category))]; const categoryButtonsHTML = categories.map((cat) => `<button onclick="handleCategoryClick('${cat}', this)" class="px-4 py-2 text-sm font-semibold rounded-full transition-colors ${cat === 'Semua' ? 'bg-orange-500 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-orange-100'}">${cat}</button>`).join(''); let productDisplay = isCashier ? '' : `<header class="mb-6"><h2 class="text-3xl font-bold text-gray-800">Pilih Produk</h2><p class="text-gray-500">Cari atau filter produk berdasarkan kategori.</p><div class="mt-4"><input type="search" id="product-search-input" placeholder="🔍 Ketik nama produk..." class="form-input w-full md:w-2/3 lg:w-1/2"></div><div id="category-filters" class="flex flex-wrap gap-2 mt-4">${categoryButtonsHTML}</div></header><div id="product-grid-container" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-6"></div>`; const title = isCashier ? 'Kasir Pet Shop' : 'Selamat Berbelanja!'; const scannerPlaceholder = isCashier ? 'Scan atau ketik kode barang...' : 'Scan barang tambahan...'; const scannerId = `${userType}-scanner`, cartId = `${userType}-cart`, totalId = `${userType}-total`; let cashierButtons = `<button onclick="showPage('add-item-page')" class="w-full bg-teal-500 hover:bg-teal-600 text-white font-bold py-3 px-4 rounded-lg transition flex items-center justify-center gap-2 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"><svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>Tambah Barang</button><button onclick="showPage('inventory-page')" class="w-full bg-purple-500 hover:bg-purple-600 text-white font-bold py-3 px-4 rounded-lg transition flex items-center justify-center gap-2 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"><svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>Kelola Inventaris</button>`; pageContainer.innerHTML = `<header class="flex justify-between items-center mb-6 bg-white p-4 rounded-xl shadow-lg"><div class="flex items-center gap-3"><div class="h-12 w-12 flex items-center justify-center rounded-full bg-orange-100 text-orange-500"><svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" viewBox="0 0 20 20" fill="currentColor"><path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-7a.75.75 0 00-.75.75v3.546l-1.047.942a.75.75 0 001.047 1.074l1.25-1.125A.75.75 0 0010 8.25V3.75A.75.75 0 009.25 3z" clip-rule="evenodd" /><path fill-rule="evenodd" d="M7.857 3.074a.75.75 0 01.44.893l-1.25 4.5a.75.75 0 01-1.428-.396l1.25-4.5a.75.75 0 01.988-.497zM12.143 3.074a.75.75 0 00-.988-.497l-1.25 4.5a.75.75 0 101.428.396l1.25-4.5a.75.75 0 00-.44-.893z" clip-rule="evenodd" /></svg></div><h2 class="text-2xl sm:text-3xl font-bold text-gray-800">${title}</h2></div><button onclick="logout()" class="flex items-center gap-2 text-sm text-red-500 hover:text-red-700 transition-colors font-semibold"><svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>Logout</button></header>${productDisplay}<main class="grid grid-cols-1 lg:grid-cols-3 gap-6"><div class="lg:col-span-2 bg-white p-6 rounded-xl shadow-lg"><div class="relative mb-6"><svg class="absolute left-4 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg><input type="text" id="${scannerId}" class="form-input w-full py-4 pl-12 pr-4 text-lg transition-all" placeholder="${scannerPlaceholder}"></div><h3 class="text-xl font-bold text-gray-800 mb-4">Keranjang Belanja</h3><div id="${cartId}" class="min-h-[200px]"></div></div><div class="lg:col-span-1"><div class="bg-white p-6 rounded-xl shadow-lg sticky top-6"><h3 class="text-xl font-bold text-gray-800 border-b pb-4 mb-4">Ringkasan</h3><div class="flex justify-between items-center mb-6"><span class="text-slate-500 text-lg">Total</span><span id="${totalId}" class="text-3xl font-bold text-gray-800">Rp 0</span></div><div class="flex flex-col gap-3"><button onclick="processPayment('${userType}')" class="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg transition flex items-center justify-center gap-2 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"><svg class="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>Proses Pembayaran</button>${isCashier ? cashierButtons : ''}</div></div></div></main>`; if (!isCashier) { activeCategory = 'Semua'; renderProductGrid(); document.getElementById('product-search-input').addEventListener('input', () => renderProductGrid()); } const scanner = document.getElementById(scannerId); scanner.addEventListener('keypress', handleScannerInput); scanner.addEventListener('focus', () => scanner.classList.add('scanner-active')); scanner.addEventListener('blur', () => scanner.classList.remove('scanner-active')); }
function handleCategoryClick(category, element) { activeCategory = category; const buttons = document.querySelectorAll('#category-filters button'); buttons.forEach(btn => { btn.className = 'px-4 py-2 text-sm font-semibold rounded-full transition-colors bg-white text-slate-700 hover:bg-orange-100'; }); element.className = 'px-4 py-2 text-sm font-semibold rounded-full transition-colors bg-orange-500 text-white shadow-md'; renderProductGrid(); }
function renderProductGrid() { const gridContainer = document.getElementById('product-grid-container'); const searchInput = document.getElementById('product-search-input'); if (!gridContainer || !searchInput) return; const searchTerm = searchInput.value.toLowerCase(); let filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchTerm)); if (activeCategory !== 'Semua') { filteredProducts = filteredProducts.filter(p => p.category === activeCategory); } if (filteredProducts.length === 0) { gridContainer.innerHTML = `<div class="col-span-full text-center py-10 bg-white rounded-lg shadow-md"><h3 class="text-lg font-medium text-slate-800">Produk Tidak Ditemukan</h3><p class="mt-1 text-sm text-slate-500">Coba kata kunci atau kategori yang lain.</p></div>`; return; } gridContainer.innerHTML = filteredProducts.map(p => `<div class="bg-white rounded-xl shadow-lg overflow-hidden flex flex-col transition-transform transform hover:-translate-y-1 hover:shadow-xl"><div class="relative"><img src="${p.image || 'https://placehold.co/100x100/f97316/ffffff?text=?'}" alt="${p.name}" class="w-full h-32 object-cover"><span class="absolute top-2 right-2 bg-orange-500 text-white text-xs font-semibold px-2 py-1 rounded-full">${p.category}</span></div><div class="p-4 flex flex-col flex-grow"><h4 class="font-bold text-sm text-slate-800 flex-grow">${p.name}</h4><p class="text-xs text-slate-500 mb-2">Stok: ${p.stock}</p><p class="font-semibold text-orange-600 mb-3">${formatRupiah(p.price)}</p><button onclick="addToCart('${p.id}')" class="w-full text-xs mt-auto bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold py-2 px-3 rounded-lg transition ${p.stock === 0 ? 'opacity-50 cursor-not-allowed' : ''}" ${p.stock === 0 ? 'disabled' : ''}>${p.stock === 0 ? 'Stok Habis' : 'Tambah'}</button></div></div>`).join(''); }
function renderCart() { const userType = currentPage.replace('-page', ''); const cartContainer = document.getElementById(`${userType}-cart`); const totalElement = document.getElementById(`${userType}-total`); if (!cartContainer || !totalElement) return; cartContainer.innerHTML = ''; if (cart.length === 0) { cartContainer.innerHTML = `<div class="text-center py-10"><svg class="mx-auto h-24 w-24 text-amber-300" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M11.25 2.25c-.32 0-.632.054-.928.153A10.493 10.493 0 002.25 11.25c0 5.586 4.414 10.16 9.84 10.495A.75.75 0 0013 21.012a9.004 9.004 0 008.25-6.843.75.75 0 00-.518-.916 10.46 10.46 0 00-3.328-.686 9.003 9.003 0 00-1.854 1.777.75.75 0 101.248.832A7.503 7.503 0 0118.75 12a.75.75 0 00-1.5 0 6.002 6.002 0 00-4.88 2.408.75.75 0 00.44.912 9.01 9.01 0 003.882.802 9.003 9.003 0 003.352-1.259 8.986 8.986 0 002.21-3.64.75.75 0 00-.63-.88A8.966 8.966 0 0012 10.5a.75.75 0 00-.75.75v.03a6 6 0 00-4.498 2.45c-.33.37-.86.417-1.23.087a5.98 5.98 0 00-2.022-1.577.75.75 0 10-.6 1.342 4.49 4.49 0 011.516 1.182.75.75 0 101.06-1.06 4.49 4.49 0 01-1.182-1.516.75.75 0 00-1.342.6c.33.742.766 1.428 1.28 2.022a.75.75 0 00.82-.164A4.502 4.502 0 0111.25 12a.75.75 0 000-1.5H9a.75.75 0 00-.75.75 7.5 7.5 0 01-6-3.055.75.75 0 00-.34-1.025 8.983 8.983 0 014.28-2.618A.75.75 0 006.75 4.5a7.5 7.5 0 014.5-2.25z"/></svg><h3 class="mt-2 text-lg font-medium text-amber-800">Keranjang Masih Kosong</h3><p class="mt-1 text-sm text-gray-500">Yuk, pilih produk untuk teman berbulumu!</p></div>`; totalElement.textContent = 'Rp 0'; return; } const table = document.createElement('table'); table.className = 'w-full text-sm text-left text-slate-600'; table.innerHTML = `<thead class="text-xs text-slate-700 uppercase bg-orange-100"><tr><th scope="col" class="px-4 py-3 rounded-l-lg">Produk</th><th scope="col" class="px-4 py-3">Harga</th><th scope="col" class="px-4 py-3">Jumlah</th><th scope="col" class="px-4 py-3 text-right">Subtotal</th><th scope="col" class="px-4 py-3 text-center rounded-r-lg">Aksi</th></tr></thead>`; const tbody = document.createElement('tbody'); let total = 0; cart.forEach(item => { const subtotal = item.price * item.quantity; total += subtotal; const row = document.createElement('tr'); row.className = 'bg-white hover:bg-orange-50 transition-colors border-b'; row.innerHTML = `<td class="px-4 py-2 font-medium text-slate-900 flex items-center gap-3"><img src="${item.image || 'https://placehold.co/100x100/f97316/ffffff?text=?'}" alt="${item.name}" class="w-12 h-12 object-cover rounded-md"><span>${item.name}</span></td><td class="px-4 py-2">${formatRupiah(item.price)}</td><td class="px-4 py-2"><input type="number" value="${item.quantity}" onchange="updateQuantity('${item.id}', this.value)" class="w-16 text-center border rounded-md py-1 form-input"></td><td class="px-4 py-2 text-right font-semibold">${formatRupiah(subtotal)}</td><td class="px-4 py-2 text-center"><button onclick="removeFromCart('${item.id}')" class="text-slate-400 hover:text-red-600 p-2 rounded-full transition-colors"><svg class="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button></td>`; tbody.appendChild(row); }); table.appendChild(tbody); cartContainer.appendChild(table); totalElement.textContent = formatRupiah(total); }

// --- FUNGSI NAVIGASI & INTI ---

async function showPage(pageId) {
    Object.values(pages).forEach(p => p.classList.add('hidden'));
    
    if (pageId === 'cashier-page' || pageId === 'customer-page' || pageId === 'inventory-page') {
        showToast("Memuat data produk...", "success");
        await loadProductsFromFirestore();
        if (pageId === 'inventory-page') {
            renderInventoryPage();
        } else {
            renderMainPage(pageId.replace('-page', ''));
        }
    }

    pages[pageId].classList.remove('hidden');
    currentPage = pageId;

    if (pageId === 'cashier-page' || pageId === 'customer-page') {
        cart = [];
        renderCart();
    }
}

async function loadProductsFromFirestore() {
    try {
        const snapshot = await getDocs(productsCollection);
        products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error memuat produk: ", error);
        showCustomModal("Error", "Gagal memuat data dari database.");
    }
}

async function handleNewItem(event) {
    event.preventDefault();
    const id = document.getElementById('item-id').value;
    const name = document.getElementById('item-name').value;
    const price = document.getElementById('item-price').valueAsNumber;
    const stock = document.getElementById('item-stock').valueAsNumber;
    const category = document.getElementById('item-category').value;
    const imageUrl = document.getElementById('item-image-url').value;
    
    const newItem = { name, price, stock, category, image: imageUrl || `https://placehold.co/100x100/f97316/ffffff?text=${name.substring(0,6)}` };

    try {
        await setDoc(doc(db, "products", id), newItem);
        showToast(`Produk "${name}" berhasil ditambahkan.`);
        addItemForm.reset();
        showPage('cashier-page');
    } catch (error) {
        console.error("Error menambahkan barang: ", error);
        showCustomModal('Error', 'Gagal menyimpan barang ke database.');
    }
}

function confirmDeleteProduct(productId, productName) {
    showCustomModal(
        `Hapus ${productName}?`, 
        "Apakah Anda yakin ingin menghapus produk ini? Tindakan ini tidak dapat dibatalkan.",
        [
            { text: 'Batal', class: 'btn-secondary', action: closeModal },
            { text: 'Ya, Hapus', class: 'bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-lg', action: () => deleteProduct(productId, productName) }
        ]
    );
}

async function deleteProduct(productId, productName) {
    try {
        await deleteDoc(doc(db, "products", productId));
        showToast(`Produk "${productName}" telah dihapus.`);
        // Muat ulang data dan render ulang halaman inventaris
        await showPage('inventory-page');
    } catch (error) {
        console.error("Error menghapus produk: ", error);
        showCustomModal('Error', 'Gagal menghapus produk dari database.');
    } finally {
        closeModal();
    }
}

async function processPayment(userType) {
    if (cart.length === 0) { showCustomModal('Keranjang Kosong', 'Tidak ada barang untuk dibayar.'); return; }
    
    const paidCart = [...cart];
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    const batch = writeBatch(db);
    paidCart.forEach(cartItem => {
        const productRef = doc(db, "products", cartItem.id);
        const newStock = cartItem.stock - cartItem.quantity;
        batch.update(productRef, { stock: newStock });
    });

    try {
        await batch.commit();
        showPaymentSuccessModal(total, paidCart);
        cart = [];
        renderCart();
        await loadProductsFromFirestore();
        if (userType === 'customer') { renderProductGrid(); }
    } catch (error) {
        console.error("Error updating stock: ", error);
        showCustomModal("Error", "Gagal memperbarui stok di database.");
    }
}

// --- FUNGSI UTILITAS (Modal, Toast, dll) ---
function showToast(message, type = 'success') { const toastContainer = document.getElementById('toast-container'); const toast = document.createElement('div'); const bgColor = type === 'success' ? 'bg-green-500' : 'bg-red-500'; toast.className = `toast text-white ${bgColor} rounded-lg shadow-xl p-4 transform transition-all`; toast.innerHTML = `<p class="font-semibold">${message}</p>`; toastContainer.appendChild(toast); setTimeout(() => { toast.remove(); }, 3000); }
function showCustomModal(title, message, buttons = [{ text: 'OK', class: 'btn-primary', action: closeModal }]) {
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modalButtons.innerHTML = '';
    buttons.forEach(btnInfo => {
        const button = document.createElement('button');
        button.textContent = btnInfo.text;
        button.className = `${btnInfo.class} w-full`;
        button.onclick = btnInfo.action;
        modalButtons.appendChild(button);
    });
    modal.classList.remove('hidden');
}
function closeModal() { modal.classList.add('hidden'); }
function showPaymentSuccessModal(total, paidCart) {
    showCustomModal(
        'Pembayaran Berhasil!',
        `Total pembayaran adalah ${formatRupiah(total)}. Terima kasih!`,
        [
            { text: 'OK', class: 'btn-primary', action: closeModal },
            { text: 'Cetak Struk', class: 'btn-secondary', action: () => printReceipt(paidCart, total) }
        ]
    );
}
function findProduct(barcode) { return products.find(p => p.id === barcode); }
function addToCart(barcode) { const product = findProduct(barcode); if (!product) { showCustomModal('Error', `Barang dengan kode ${barcode} tidak ditemukan.`); return; } if (product.stock <= 0) { showCustomModal('Stok Habis', `Maaf, stok untuk ${product.name} telah habis.`); return; } const cartItem = cart.find(item => item.id === barcode); if (cartItem) { if (cartItem.quantity < product.stock) { cartItem.quantity++; } else { showCustomModal('Stok Tidak Cukup', `Stok maksimal untuk ${product.name} adalah ${product.stock}.`); return; } } else { cart.push({ ...product, quantity: 1 }); } showToast(`${product.name} ditambah!`); renderCart(); }
function updateQuantity(barcode, newQuantity) { const cartItem = cart.find(item => item.id === barcode); const product = findProduct(barcode); if (!cartItem || !product) return; const parsedQuantity = parseInt(newQuantity, 10); if (isNaN(parsedQuantity) || parsedQuantity <= 0) { cart = cart.filter(item => item.id !== barcode); } else if (parsedQuantity > product.stock) { cartItem.quantity = product.stock; showCustomModal('Stok Tidak Cukup', `Jumlah maksimal untuk ${product.name} adalah ${product.stock}.`); } else { cartItem.quantity = parsedQuantity; } renderCart(); }
function removeFromCart(barcode) { cart = cart.filter(item => item.id !== barcode); renderCart(); }
function formatRupiah(angka) { return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka); }
function printReceipt(paidCart, total) { const now = new Date(); const receiptId = now.getTime(); const formattedDate = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }); const formattedTime = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); let itemsHTML = ''; paidCart.forEach(item => { itemsHTML += `<div class="item"><div class="item-name">${item.name}</div><div class="item-details">${item.quantity} x ${formatRupiah(item.price)}</div><div class="item-subtotal">${formatRupiah(item.price * item.quantity)}</div></div>`; }); const receiptHTML = `<html><head><title>Struk Pembayaran #${receiptId}</title><style>body { font-family: 'Courier New', Courier, monospace; width: 300px; margin: 0 auto; padding: 20px; color: #333; } .header { text-align: center; margin-bottom: 20px; } .header h1 { margin: 0; font-size: 24px; } .header p { margin: 2px 0; } .info { display: flex; justify-content: space-between; border-top: 1px dashed #999; border-bottom: 1px dashed #999; padding: 5px 0; margin-bottom: 15px; } .items-container { margin-bottom: 15px; } .item { display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto; margin-bottom: 8px; } .item-name { grid-column: 1 / 3; font-weight: bold; } .item-details { grid-column: 1 / 2; } .item-subtotal { grid-column: 2 / 3; text-align: right; } .total { display: flex; justify-content: space-between; font-weight: bold; font-size: 18px; border-top: 1px solid #333; padding-top: 10px; } .footer { text-align: center; margin-top: 20px; }</style></head><body><div class="header"><h1>Pet POS</h1><p>Jl. Hewan Bahagia No. 123</p><p>Telp: (021) 555-1234</p></div><div class="info"><span>${formattedDate}</span><span>${formattedTime}</span></div><div class="items-container">${itemsHTML}</div><div class="total"><span>TOTAL</span><span>${formatRupiah(total)}</span></div><div class="footer"><p>Terima kasih telah berbelanja!</p></div></body></html>`; const printWindow = window.open('', '_blank'); printWindow.document.write(receiptHTML); printWindow.document.close(); printWindow.focus(); printWindow.print(); printWindow.close(); }
function handleScannerInput(e) { if (e.key === 'Enter') { addToCart(e.target.value); e.target.value = ''; e.target.select(); } }
async function logout() { await showPage('login-page'); }

// --- EVENT LISTENERS ---
// Event listener global agar bisa diakses oleh tombol yang dibuat dinamis
window.showPage = showPage;
window.logout = logout;
window.handleCategoryClick = handleCategoryClick;
window.addToCart = addToCart;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.processPayment = processPayment;
window.confirmDeleteProduct = confirmDeleteProduct;
window.closeModal = closeModal;

addItemForm.addEventListener('submit', handleNewItem);
document.addEventListener('DOMContentLoaded', () => { showPage('login-page'); });