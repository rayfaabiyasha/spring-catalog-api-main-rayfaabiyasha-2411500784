const API_URL = 'http://localhost:8080/api/products';
const tableBody = document.getElementById('productTableBody');
const productForm = document.getElementById('productForm');
const productIdInput = document.getElementById('productId');
const productNameInput = document.getElementById('productName');
const productPriceInput = document.getElementById('productPrice');
const formTitle = document.getElementById('formTitle');
const submitButton = document.getElementById('submitButton');
const cancelEditButton = document.getElementById('cancelEditButton');

let editingProductId = null;

function getToken() {
    const token = localStorage.getItem('jwtToken');
    if (!token) {
        window.location.href = 'login.html';
        return null;
    }
    return token;
}

function handleUnauthorized(response) {
    if (response.status === 401) {
        localStorage.removeItem('jwtToken');
        alert('Sesi habis atau tidak valid. Silakan login kembali.');
        window.location.href = 'login.html';
        return true;
    }
    return false;
}

function logout() {
    localStorage.removeItem('jwtToken');
    window.location.replace('login.html');
}

async function loadProducts() {
    const token = getToken();
    if (!token) return;

    try {
        const response = await fetch(API_URL, {
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });

        if (handleUnauthorized(response)) return;
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const products = await response.json();
        tableBody.replaceChildren();

        if (products.length === 0) {
            const row = tableBody.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 4;
            cell.className = 'text-center text-muted';
            cell.textContent = 'Belum ada produk.';
            return;
        }

        products.forEach(product => {
            const row = tableBody.insertRow();
            row.insertCell().textContent = product.id;
            row.insertCell().textContent = product.name;
            row.insertCell().textContent = `Rp ${Number(product.price).toLocaleString('id-ID')}`;

            const actionCell = row.insertCell();
            actionCell.className = 'd-flex gap-2';

            const editButton = document.createElement('button');
            editButton.className = 'btn btn-warning btn-sm';
            editButton.type = 'button';
            editButton.textContent = 'Edit';
            editButton.addEventListener('click', () => startEdit(product));

            const deleteButton = document.createElement('button');
            deleteButton.className = 'btn btn-danger btn-sm';
            deleteButton.type = 'button';
            deleteButton.textContent = 'Hapus';
            deleteButton.addEventListener('click', () => deleteProduct(product.id, product.name));

            actionCell.append(editButton, deleteButton);
        });
    } catch (error) {
        alert(`Gagal memuat produk: ${error.message}`);
    }
}

function startEdit(product) {
    editingProductId = product.id;
    productIdInput.value = product.id;
    productIdInput.readOnly = true;
    productNameInput.value = product.name;
    productPriceInput.value = product.price;

    formTitle.textContent = `Edit Produk (${product.id})`;
    submitButton.textContent = 'Update Produk';
    submitButton.className = 'btn btn-warning';
    cancelEditButton.className = 'btn btn-secondary';
}

function resetFormMode() {
    editingProductId = null;
    productForm.reset();
    productIdInput.readOnly = false;

    formTitle.textContent = 'Tambah Produk';
    submitButton.textContent = 'Simpan Produk';
    submitButton.className = 'btn btn-primary';
    cancelEditButton.className = 'btn btn-secondary d-none';
}

async function deleteProduct(id, name) {
    const token = getToken();
    if (!token) return;

    if (!confirm(`Yakin ingin menghapus produk "${name}" (${id})?`)) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });

        if (handleUnauthorized(response)) return;
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        if (editingProductId === id) {
            resetFormMode();
        }

        alert(`Produk ${name} berhasil dihapus.`);
        await loadProducts();
    } catch (error) {
        alert(`Gagal menghapus produk: ${error.message}`);
    }
}

productForm.addEventListener('submit', async event => {
    event.preventDefault();

    const token = getToken();
    if (!token) return;

    const productData = {
        id: productIdInput.value.trim(),
        name: productNameInput.value.trim(),
        price: Number(productPriceInput.value)
    };

    const isEditing = editingProductId !== null;
    const url = isEditing ? `${API_URL}/${encodeURIComponent(editingProductId)}` : API_URL;
    const method = isEditing ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify(productData)
        });

        if (handleUnauthorized(response)) return;
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}. Periksa data yang dikirim.`);
        }

        const savedProduct = await response.json();
        resetFormMode();
        alert(`Produk ${savedProduct.name} berhasil ${isEditing ? 'diperbarui' : 'disimpan'}.`);
        await loadProducts();
    } catch (error) {
        alert(`Gagal menyimpan produk: ${error.message}`);
    }
});

document.getElementById('logoutButton').addEventListener('click', logout);
cancelEditButton.addEventListener('click', resetFormMode);
document.getElementById('refreshButton').addEventListener('click', loadProducts);

loadProducts();