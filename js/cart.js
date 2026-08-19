// Format currency to INR
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount);
};

// Cart State Management
const getCart = () => {
    const savedCart = localStorage.getItem('akilen_cart');
    return savedCart ? JSON.parse(savedCart) : [];
};

const saveCart = (cart) => {
    localStorage.setItem('akilen_cart', JSON.stringify(cart));
    // Dispatch custom event so other parts of the app can update UI
    window.dispatchEvent(new Event('cartUpdated'));
};

const addToCart = (productId, quantity = 1) => {
    const cart = getCart();
    const existingItem = cart.find(item => item.productId === productId);
    
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({ productId, quantity });
    }
    
    saveCart(cart);
    showToast("Added to cart");
};

const updateQuantity = (productId, quantity) => {
    let cart = getCart();
    
    if (quantity <= 0) {
        cart = cart.filter(item => item.productId !== productId);
        showToast("Removed from cart");
    } else {
        const item = cart.find(item => item.productId === productId);
        if (item) {
            item.quantity = quantity;
        }
    }
    
    saveCart(cart);
};

const removeFromCart = (productId) => {
    let cart = getCart();
    cart = cart.filter(item => item.productId !== productId);
    saveCart(cart);
    showToast("Removed from cart");
};

const getProductById = (id) => {
    return products.find(p => p.id === id);
};

const calculateCartTotals = () => {
    const cart = getCart();
    let originalTotal = 0;
    
    cart.forEach(item => {
        const product = getProductById(item.productId);
        if (product) {
            originalTotal += product.originalPrice * item.quantity;
        }
    });
    
    const discountAmount = originalTotal * 0.80; // 80% discount
    const finalTotal = originalTotal - discountAmount;
    
    return {
        originalTotal,
        discountAmount,
        finalTotal,
        totalItems: cart.reduce((sum, item) => sum + item.quantity, 0)
    };
};

const calculateProductDiscount = (originalPrice) => {
    const discountAmount = originalPrice * 0.80;
    const finalPrice = originalPrice - discountAmount;
    return {
        originalPrice,
        discountAmount,
        finalPrice
    };
};

// Global Toast function
const showToast = (message) => {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    
    container.appendChild(toast);
    
    // Trigger reflow
    void toast.offsetWidth;
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 2000);
};
