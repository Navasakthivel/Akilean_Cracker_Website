document.addEventListener('DOMContentLoaded', () => {
    // Only run on the main shopping page
    if (!document.getElementById('productsGrid')) return;

    let currentCategory = 'all';
    let searchQuery = '';

    const desktopCategoryList = document.getElementById('desktopCategoryList');
    const mobileCategoryList = document.getElementById('mobileCategoryList');
    const productsGrid = document.getElementById('productsGrid');
    const searchInput = document.getElementById('searchInput');
    const currentCategoryTitle = document.getElementById('currentCategoryTitle');

    // Mobile Drawer elements
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileDrawerOverlay = document.getElementById('mobileDrawerOverlay');
    const mobileDrawer = document.getElementById('mobileDrawer');
    const drawerCloseBtn = document.getElementById('drawerCloseBtn');

    // Mobile drawer toggle logic
    const toggleDrawer = (forceState = null) => {
        const isActive = mobileDrawer.classList.contains('active');
        const newState = forceState !== null ? forceState : !isActive;
        
        if (newState) {
            mobileDrawer.classList.add('active');
            mobileDrawerOverlay.classList.add('active');
            document.body.style.overflow = 'hidden'; // Prevent background scrolling
        } else {
            mobileDrawer.classList.remove('active');
            mobileDrawerOverlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    };

    if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', () => toggleDrawer(true));
    if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', () => toggleDrawer(false));
    if (mobileDrawerOverlay) mobileDrawerOverlay.addEventListener('click', () => toggleDrawer(false));

    // Get products for a given category id
    const getProductsForCategory = (catId) => {
        if (catId === 'all') return products;
        return products.filter(p => p.categoryId === catId);
    };

    // Filter Logic
    const filterProducts = () => {
        let filteredProducts = getProductsForCategory(currentCategory);
        
        // Filter by search
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            filteredProducts = filteredProducts.filter(p => 
                p.name.toLowerCase().includes(query) || 
                (p.tamilName && p.tamilName.includes(query)) ||
                p.categoryName.toLowerCase().includes(query)
            );
        }

        return filteredProducts;
    };

    // Scroll and Highlight
    const scrollToAndHighlightProduct = (productId) => {
        // Find product card by data-card-id
        const card = document.querySelector(`.product-card[data-card-id="${productId}"]`);
        if (card) {
            // Adjust offset for sticky header
            const headerOffset = document.querySelector('.site-header').offsetHeight + 20;
            const elementPosition = card.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

            window.scrollTo({
                top: offsetPosition,
                behavior: "smooth"
            });

            // Highlight animation
            card.classList.remove('highlight');
            void card.offsetWidth; // Trigger reflow
            card.classList.add('highlight');
        }
    };

    const handleCategorySelect = (catId) => {
        currentCategory = catId;
        searchQuery = ''; // Reset search on category change
        searchInput.value = '';
        
        renderCategories(); // Update active states in both navs
        renderProducts();
        
        // Scroll to top of products section
        const sectionTitle = document.getElementById('currentCategoryTitle');
        if (sectionTitle) {
            const headerOffset = document.querySelector('.site-header').offsetHeight + 20;
            const elementPosition = sectionTitle.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

            window.scrollTo({
                top: offsetPosition,
                behavior: "smooth"
            });
        }
    };

    const handleSubItemSelect = (catId, productId) => {
        currentCategory = catId;
        searchQuery = '';
        searchInput.value = '';
        
        renderCategories();
        renderProducts();
        
        toggleDrawer(false); // Close mobile drawer if open
        
        // Wait for render, then scroll and highlight
        setTimeout(() => {
            scrollToAndHighlightProduct(productId);
        }, 100);
    };

    // Render Navigation Categories (Desktop & Mobile)
    const renderCategories = () => {
        desktopCategoryList.innerHTML = '';
        mobileCategoryList.innerHTML = '';
        
        categories.forEach(cat => {
            const catProducts = getProductsForCategory(cat.id);
            const count = catProducts.length;
            
            // --- Desktop Mega Menu ---
            const dLi = document.createElement('li');
            const dBtn = document.createElement('button');
            dBtn.className = `category-chip ${cat.id === currentCategory ? 'active' : ''}`;
            dBtn.textContent = cat.name;
            
            dBtn.addEventListener('click', () => {
                handleCategorySelect(cat.id);
            });
            
            dLi.appendChild(dBtn);
            
            desktopCategoryList.appendChild(dLi);


            // --- Mobile Accordion ---
            const mCatDiv = document.createElement('div');
            mCatDiv.className = 'drawer-category';
            
            const mCatHeader = document.createElement('button');
            mCatHeader.className = `drawer-category-header ${cat.id === currentCategory ? 'active' : ''}`;
            
            if (cat.id === 'all') {
                mCatHeader.innerHTML = `<span>${cat.name}</span>`;
                mCatHeader.addEventListener('click', () => {
                    handleCategorySelect(cat.id);
                    toggleDrawer(false);
                });
                mCatDiv.appendChild(mCatHeader);
            } else {
                // Category with subitems
                mCatHeader.innerHTML = `
                    <span>${cat.name}</span>
                    <svg class="drawer-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                `;
                
                const subItemsDiv = document.createElement('div');
                subItemsDiv.className = 'drawer-subitems';
                // Automatically open if it's the current category
                if (cat.id === currentCategory) {
                    subItemsDiv.classList.add('active');
                }
                
                // Clicking mobile header toggles accordion, but also selects category?
                // Standard UX: click header to toggle accordion. We can add a "View All in Category" or let clicking item do it.
                // Prompt: "Clicking a category should expand its related products... Clicking one of these products filter... scroll... highlight"
                mCatHeader.addEventListener('click', () => {
                    // Toggle this accordion
                    const isActive = mCatHeader.classList.contains('active-accordion');
                    
                    // Close others
                    document.querySelectorAll('.drawer-category-header').forEach(h => h.classList.remove('active-accordion'));
                    document.querySelectorAll('.drawer-subitems').forEach(s => s.classList.remove('active'));
                    
                    if (!isActive) {
                        mCatHeader.classList.add('active-accordion');
                        subItemsDiv.classList.add('active');
                    }
                });

                catProducts.forEach(p => {
                    const subItemBtn = document.createElement('span');
                    subItemBtn.className = 'drawer-subitem';
                    subItemBtn.textContent = p.name;
                    subItemBtn.addEventListener('click', () => {
                        handleSubItemSelect(cat.id, p.id);
                    });
                    subItemsDiv.appendChild(subItemBtn);
                });
                
                mCatDiv.appendChild(mCatHeader);
                mCatDiv.appendChild(subItemsDiv);
            }
            
            mobileCategoryList.appendChild(mCatDiv);
        });
    };

    // Render Products
    const renderProducts = () => {
        const filteredProducts = filterProducts();
        
        // Update Section Title with Count
        const currentCatObj = categories.find(c => c.id === currentCategory);
        const catName = currentCatObj ? currentCatObj.name : 'Products';
        
        if (searchQuery) {
            currentCategoryTitle.textContent = `Search Results (${filteredProducts.length})`;
        } else {
            currentCategoryTitle.textContent = `${catName} (${filteredProducts.length})`;
        }

        const cart = getCart();
        
        if (filteredProducts.length === 0) {
            productsGrid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                    <p style="color: var(--text-muted);">No products found matching your criteria.</p>
                </div>
            `;
            return;
        }

        productsGrid.innerHTML = '';

        filteredProducts.forEach(product => {
            const { finalPrice } = calculateProductDiscount(product.originalPrice);
            const cartItem = cart.find(item => item.productId === product.id);
            const quantity = cartItem ? cartItem.quantity : 0;

            const card = document.createElement('div');
            card.className = 'product-card';
            card.dataset.cardId = product.id; // Identifier for scrolling/highlighting
            
            card.innerHTML = `
                <img src="${product.image}" alt="${product.name}" class="product-image" loading="lazy">
                <div class="product-info">
                    <span class="product-sno">S.No: ${product.serialNo}</span>
                    <h3 class="product-name">${product.name}</h3>
                    ${product.tamilName ? `<span class="product-tamil">${product.tamilName}</span>` : ''}
                    <div><span class="product-unit">${product.unit}</span></div>
                    
                    <div class="pricing">
                        <div style="display: flex; align-items: center;">
                            <span class="original-price">${formatCurrency(product.originalPrice)}</span>
                            <span class="discount-badge">80% OFF</span>
                        </div>
                        <div class="final-price">${formatCurrency(finalPrice)}</div>
                    </div>
                    
                    <div class="action-area">
                        ${quantity > 0 ? `
                            <div class="quantity-selector">
                                <button class="qty-btn minus-btn" data-id="${product.id}">-</button>
                                <input type="number" class="qty-input" value="${quantity}" min="0" data-id="${product.id}">
                                <button class="qty-btn plus-btn" data-id="${product.id}">+</button>
                            </div>
                        ` : `
                            <button class="btn btn-primary add-to-cart-btn" data-id="${product.id}">Add to Cart</button>
                        `}
                    </div>
                </div>
            `;
            productsGrid.appendChild(card);
        });

        attachProductEventListeners();
    };

    // Attach Event Listeners to generated product cards
    const attachProductEventListeners = () => {
        document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                addToCart(id, 1);
            });
        });

        document.querySelectorAll('.plus-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                const input = document.querySelector(`.qty-input[data-id="${id}"]`);
                updateQuantity(id, parseInt(input.value) + 1);
            });
        });

        document.querySelectorAll('.minus-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                const input = document.querySelector(`.qty-input[data-id="${id}"]`);
                updateQuantity(id, parseInt(input.value) - 1);
            });
        });

        document.querySelectorAll('.qty-input').forEach(input => {
            input.addEventListener('change', (e) => {
                const id = parseInt(e.target.dataset.id);
                const val = parseInt(e.target.value);
                if (isNaN(val) || val < 0) {
                    updateQuantity(id, 0);
                } else {
                    updateQuantity(id, val);
                }
            });
        });
    };

    // Render Cart Summary side/bottom bars
    const renderCartSummary = () => {
        const cart = getCart();
        const totals = calculateCartTotals();
        
        // Update badges
        const desktopBadge = document.getElementById('desktop-cart-badge');
        const mobileBadge = document.getElementById('mobile-cart-badge');
        if (desktopBadge) desktopBadge.textContent = totals.totalItems;
        if (mobileBadge) mobileBadge.textContent = totals.totalItems;
        
        // Update Desktop Cart Items
        const cartItemsContainer = document.getElementById('cartItemsContainer');
        const checkoutBtn = document.getElementById('checkoutBtn');
        
        if (cartItemsContainer && checkoutBtn) {
            if (cart.length === 0) {
                cartItemsContainer.innerHTML = `
                    <div class="empty-cart-message">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--border)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="9" cy="21" r="1"></circle>
                            <circle cx="20" cy="21" r="1"></circle>
                            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                        </svg>
                        <p>YOUR CART IS EMPTY<br><small>Select crackers to start your order.</small></p>
                    </div>
                `;
                checkoutBtn.style.pointerEvents = 'none';
                checkoutBtn.style.opacity = '0.5';
            } else {
                checkoutBtn.style.pointerEvents = 'auto';
                checkoutBtn.style.opacity = '1';
                cartItemsContainer.innerHTML = '';
                
                cart.forEach(item => {
                    const product = getProductById(item.productId);
                    if (!product) return;
                    
                    const { finalPrice } = calculateProductDiscount(product.originalPrice);
                    
                    const cartItemEl = document.createElement('div');
                    cartItemEl.className = 'cart-item';
                    cartItemEl.innerHTML = `
                        <div class="cart-item-info">
                            <div class="cart-item-name">${product.name}</div>
                            <div class="cart-item-price">${formatCurrency(finalPrice)}</div>
                            <div class="cart-item-controls">
                                <div class="quantity-selector">
                                    <button class="qty-btn cart-minus-btn" data-id="${product.id}">-</button>
                                    <input type="number" class="qty-input cart-qty-input" value="${item.quantity}" min="0" data-id="${product.id}" readonly>
                                    <button class="qty-btn cart-plus-btn" data-id="${product.id}">+</button>
                                </div>
                                <button class="remove-btn" data-id="${product.id}">Remove</button>
                            </div>
                        </div>
                    `;
                    cartItemsContainer.appendChild(cartItemEl);
                });

                // Attach cart sidebar listeners
                document.querySelectorAll('.cart-plus-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const id = parseInt(e.target.dataset.id);
                        const item = getCart().find(i => i.productId === id);
                        updateQuantity(id, item.quantity + 1);
                    });
                });

                document.querySelectorAll('.cart-minus-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const id = parseInt(e.target.dataset.id);
                        const item = getCart().find(i => i.productId === id);
                        updateQuantity(id, item.quantity - 1);
                    });
                });

                document.querySelectorAll('.remove-btn').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const id = parseInt(e.target.dataset.id);
                        removeFromCart(id);
                    });
                });
            }
        }
        
        // Update Desktop Summary
        const origTotalEl = document.getElementById('cartOriginalTotal');
        const discTotalEl = document.getElementById('cartDiscountTotal');
        const finalTotalEl = document.getElementById('cartFinalTotal');
        
        if (origTotalEl) origTotalEl.textContent = formatCurrency(totals.originalTotal);
        if (discTotalEl) discTotalEl.textContent = "-" + formatCurrency(totals.discountAmount);
        if (finalTotalEl) finalTotalEl.textContent = formatCurrency(totals.finalTotal);

        // Update Mobile Sticky Cart
        const mobileStickyCart = document.getElementById('mobileStickyCart');
        if (mobileStickyCart) {
            if (totals.totalItems > 0) {
                mobileStickyCart.classList.add('active');
                document.getElementById('mobileCartItemCount').textContent = totals.totalItems;
                document.getElementById('mobileCartFinalTotal').textContent = formatCurrency(totals.finalTotal);
            } else {
                mobileStickyCart.classList.remove('active');
            }
        }
    };

    // Event Listeners
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderProducts();
    });

    window.addEventListener('cartUpdated', () => {
        renderProducts(); // Update quantities on product cards
        renderCartSummary(); // Update sidebar and totals
    });

    // Check if trying to checkout with empty cart
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', (e) => {
            const cart = getCart();
            if (cart.length === 0) {
                e.preventDefault();
                showToast("Please add at least one product.");
            }
        });
    }

    // Initial Render
    renderCategories();
    renderProducts();
    renderCartSummary();
});
