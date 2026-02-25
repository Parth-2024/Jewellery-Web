document.addEventListener('DOMContentLoaded', () => {

    // 1. Sticky Navbar Effect
    const header = document.getElementById('navHeader');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Fetch products from the backend API
    async function loadProducts() {
        const container = document.getElementById('product-container');
        if (!container) return; // Exit if not on the page with products

        // Get dynamic API URL from data attribute, fallback to all products
        const apiUrl = container.getAttribute('data-api-url') || '/api/products';

        try {
            const response = await fetch(apiUrl);
            if (!response.ok) {
                throw new Error('Failed to fetch products');
            }
            const products = await response.json();
            renderProducts(products, container);
        } catch (error) {
            console.error('Error loading products:', error);
            container.innerHTML = '<p style="text-align:center; width:100%;">Sorry, we are unable to load products at this time.</p>';
        }
    }

    function renderProducts(products, container) {
        let htmlContent = '';

        products.forEach(product => {
            // Build Badges HTML if any
            let badgeHtml = '';
            if (product.badges && product.badges.length > 0) {
                let badges = '';
                product.badges.forEach(b => {
                    let badgeClass = 'badge-new';
                    if (b.toLowerCase() === 'bestseller') badgeClass = 'badge-bestseller';
                    badges += `<span class="badge ${badgeClass}">${b}</span>`;
                });
                badgeHtml = `<div class="product-badges">${badges}</div>`;
            }

            // Build Price HTML
            let originalPriceHtml = '';
            if (product.original_price) {
                originalPriceHtml = `<span class="original-price">${product.original_price}</span>`;
            }

            htmlContent += `
                <div class="product-card">
                    <div class="product-image-container">
                        ${badgeHtml}
                        <button class="wishlist-btn" aria-label="Add to wishlist" data-id="${product.id}"><i class="ph ph-heart"></i></button>
                        <img src="${product.image}" alt="${product.title}" class="product-img">
                        <div class="quick-view-overlay">
                            <button class="btn btn-quickview">Quick View</button>
                        </div>
                    </div>
                    <div class="product-details">
                        <h3 class="product-title">${product.title}</h3>
                        <div class="product-price-row">
                            <span class="current-price">${product.current_price}</span>
                            ${originalPriceHtml}
                        </div>
                        <p class="product-metal">${product.metal}</p>
                        <button class="btn btn-primary add-to-cart-full" data-id="${product.id}">Add to Cart</button>
                    </div>
                </div>
            `;
        });

        // Insert into DOM
        container.innerHTML = htmlContent;

        // Re-attach interactive event listeners for dynamic elements
        attachEventListeners();
    }

    function attachEventListeners() {
        // Wishlist Toggle Interaction (Backend)
        const wishlistBtns = document.querySelectorAll('.wishlist-btn');
        const wishlistCount = document.querySelector('.wishlist-count');

        wishlistBtns.forEach(btn => {
            btn.addEventListener('click', async function (e) {
                e.preventDefault();
                const productId = parseInt(this.getAttribute('data-id'));
                if (!productId) return;

                try {
                    const response = await fetch('/api/wishlist/toggle', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ product_id: productId })
                    });

                    if (response.ok) {
                        const data = await response.json();

                        // Update Icon styling based on server response
                        const icon = this.querySelector('i');
                        if (data.status === 'added') {
                            icon.classList.remove('ph-heart');
                            icon.classList.add('ph-heart-fill');
                            icon.style.color = 'var(--accent-ruby)';
                        } else {
                            icon.classList.remove('ph-heart-fill');
                            icon.classList.add('ph-heart');
                            icon.style.color = '';
                        }

                        // Update global wishlist count
                        if (wishlistCount) {
                            wishlistCount.innerText = data.wishlist_count;
                            wishlistCount.parentElement.style.transform = 'scale(1.2)';
                            setTimeout(() => {
                                wishlistCount.parentElement.style.transform = 'scale(1)';
                            }, 200);
                        }
                    }
                } catch (error) {
                    console.error('Error toggling wishlist:', error);
                }
            });
        });

        // Add to Cart Backend Integration
        const addBtns = document.querySelectorAll('.add-to-cart-full');
        const cartCount = document.querySelector('.cart-count');

        addBtns.forEach(btn => {
            btn.addEventListener('click', async function () {
                const productId = parseInt(this.getAttribute('data-id'));
                if (!productId) return;

                const ogText = this.innerText;
                this.innerText = 'Adding...';

                try {
                    const response = await fetch('/api/cart/add', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ product_id: productId })
                    });

                    if (response.ok) {
                        const data = await response.json();

                        // Update UI
                        this.innerText = 'Added!';
                        this.style.backgroundColor = 'var(--accent-emerald)';
                        this.style.borderColor = 'var(--accent-emerald)';
                        this.style.color = 'white';

                        // Update global cart count
                        if (cartCount) {
                            cartCount.innerText = data.cart_count;
                            cartCount.parentElement.style.transform = 'scale(1.2)';
                            setTimeout(() => {
                                cartCount.parentElement.style.transform = 'scale(1)';
                            }, 200);
                        }

                        // Reset button after 2s
                        setTimeout(() => {
                            this.innerText = ogText;
                            this.style.backgroundColor = '';
                            this.style.borderColor = '';
                            this.style.color = '';
                        }, 2000);
                    }
                } catch (error) {
                    console.error('Error adding to cart:', error);
                    this.innerText = 'Error';
                    setTimeout(() => this.innerText = ogText, 2000);
                }
            });
        });
    }

    // Sync initial cart count from server
    async function loadCartCount() {
        const cartCount = document.querySelector('.cart-count');
        if (!cartCount) return;

        try {
            const response = await fetch('/api/cart');
            if (response.ok) {
                const data = await response.json();
                cartCount.innerText = data.cart_count;
            }
        } catch (error) {
            console.error('Failed to load cart count:', error);
        }
    }

    // Sync initial wishlist count from server
    async function loadWishlistCount() {
        const wishlistCount = document.querySelector('.wishlist-count');
        if (!wishlistCount) return;

        try {
            const response = await fetch('/api/wishlist');
            if (response.ok) {
                const data = await response.json();
                wishlistCount.innerText = data.wishlist_count;

                // If we are rendering products, we should ideally highlight hearts of items already in the wishlist.
                // For a simpler MVP, we rely on the backend setting state if needed, or we fetch the list.
                // Let's implement a quick highlight if we have the list.
                const wishlistItems = data.wishlist_items || [];
                document.querySelectorAll('.wishlist-btn').forEach(btn => {
                    const productId = parseInt(btn.getAttribute('data-id'));
                    if (wishlistItems.includes(productId)) {
                        const icon = btn.querySelector('i');
                        if (icon) {
                            icon.classList.remove('ph-heart');
                            icon.classList.add('ph-heart-fill');
                            icon.style.color = 'var(--accent-ruby)';
                        }
                    }
                });

            }
        } catch (error) {
            console.error('Failed to load wishlist count:', error);
        }
    }

    // Initialize fetching on page load
    loadCartCount();

    // Load products first, then wishlist count (so it can highlight loaded items if necessary)
    if (document.getElementById('product-container')) {
        loadProducts().then(() => loadWishlistCount());
    } else {
        loadWishlistCount();
    }
});
