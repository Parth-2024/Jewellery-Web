from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Mock Database of Products
products = [
    {
        "id": 1,
        "title": "Royal Antique Silver Choker Set",
        "current_price": "₹12,499",
        "original_price": "₹15,000",
        "metal": "925 Sterling Silver",
        "image": "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=500&q=80",
        "badges": ["Bestseller"],
        "category": "set",
        "tags": ["bestseller"]
    },
    {
        "id": 2,
        "title": "Eternity Solitaire Silver Ring",
        "current_price": "₹3,299",
        "original_price": None,
        "metal": "925 Sterling Silver",
        "image": "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=500&q=80",
        "badges": [],
        "category": "ring",
        "tags": []
    },
    {
        "id": 3,
        "title": "Luminous Pearl Drop Earrings",
        "current_price": "₹4,599",
        "original_price": None,
        "metal": "925 Sterling Silver",
        "image": "https://images.unsplash.com/photo-1535632787350-4c112d171d71?auto=format&fit=crop&w=500&q=80",
        "badges": ["New Arrival"],
        "category": "earring",
        "tags": ["new-arrival", "bestseller"]
    },
    {
        "id": 4,
        "title": "Classic Tennis Silver Bracelet",
        "current_price": "₹8,999",
        "original_price": None,
        "metal": "925 Sterling Silver",
        "image": "https://images.unsplash.com/photo-1596944924616-7b38e7cfac36?auto=format&fit=crop&w=500&q=80",
        "badges": [],
        "category": "bracelet",
        "tags": ["bestseller"]
    },
    {
        "id": 5,
        "title": "Minimalist Silver Chain Necklace",
        "current_price": "₹2,199",
        "original_price": "₹2,500",
        "metal": "925 Sterling Silver",
        "image": "https://images.unsplash.com/photo-1599643478514-4a42048aa41d?auto=format&fit=crop&w=500&q=80",
        "badges": ["New Arrival"],
        "category": "necklace",
        "tags": ["new-arrival"]
    },
    {
        "id": 6,
        "title": "Emerald Cut Silver Promise Ring",
        "current_price": "₹5,499",
        "original_price": None,
        "metal": "925 Sterling Silver",
        "image": "https://images.unsplash.com/photo-1605100804763-247f66121efe?auto=format&fit=crop&w=500&q=80",
        "badges": [],
        "category": "ring",
        "tags": ["new-arrival"]
    }
]

# Server-side Cart Simulation
cart = []

# Server-side Wishlist Simulation
wishlist = [] # List of product IDs

@app.route('/api/products', methods=['GET'])
def get_products():
    category = request.args.get('category')
    tag = request.args.get('tag')
    search_query = request.args.get('q', '').lower()
    
    filtered_products = products
    if category:
        filtered_products = [p for p in filtered_products if p.get('category') == category]
    if tag:
        filtered_products = [p for p in filtered_products if tag in p.get('tags', [])]
    if search_query:
        filtered_products = [
            p for p in filtered_products 
            if search_query in p['title'].lower() or search_query in p.get('category', '').lower()
        ]
        
    return jsonify(filtered_products)

@app.route('/api/cart', methods=['GET'])
def get_cart_count():
    total_quantity = sum(item['quantity'] for item in cart)
    return jsonify({"cart_count": total_quantity})

@app.route('/api/cart/add', methods=['POST'])
def add_to_cart():
    data = request.json
    product_id = data.get('product_id')
    
    # Check if item exists in cart
    for item in cart:
        if item['product_id'] == product_id:
            item['quantity'] += 1
            return get_cart_count()
            
    # Add new item
    cart.append({'product_id': product_id, 'quantity': 1})
    return get_cart_count()

@app.route('/api/wishlist', methods=['GET'])
def get_wishlist_count():
    return jsonify({"wishlist_count": len(wishlist), "wishlist_items": wishlist})

@app.route('/api/wishlist/toggle', methods=['POST'])
def toggle_wishlist():
    data = request.json
    product_id = data.get('product_id')
    
    if product_id in wishlist:
        wishlist.remove(product_id)
        status = 'removed'
    else:
        wishlist.append(product_id)
        status = 'added'
        
    return jsonify({"wishlist_count": len(wishlist), "status": status, "product_id": product_id})

# --- Page Routes ---

@app.route('/')
def serve_index():
    return render_template('index.html', title="Curated Bestsellers", description="Our most loved designs, handpicked for you.", api_url="/api/products?tag=bestseller")

@app.route('/new-arrivals')
def serve_new_arrivals():
    return render_template('products.html', title="New Arrivals", description="Discover our newest silver jewelry.", api_url="/api/products?tag=new-arrival")

@app.route('/category/<category_name>')
def serve_category(category_name):
    # Mapping for nice titles
    titles = {
        'necklace': 'Silver Necklaces',
        'earring': 'Silver Earrings',
        'ring': 'Silver Rings',
        'bracelet': 'Silver Bracelets',
        'set': 'Bridal Sets',
        'gifting': 'Gifting Collection'
    }
    title = titles.get(category_name, f"{category_name.capitalize()}s")
    return render_template('products.html', title=title, description=f"Explore our latest collection of {title.lower()}.", api_url=f"/api/products?category={category_name}")

@app.route('/search')
def serve_search():
    query = request.args.get('q', '')
    title = f"Search Results for '{query}'" if query else "All Products"
    description = "Discover the perfect piece in our pure silver collection."
    api_url = f"/api/products?q={query}"
    return render_template('products.html', title=title, description=description, api_url=api_url)

@app.route('/cart')
def serve_cart():
    # Hydrate cart items
    cart_items = []
    total_raw = 0
    for item in cart:
        product = next((p for p in products if p['id'] == item['product_id']), None)
        if product:
            cart_items.append({"product": product, "quantity": item['quantity']})
            price_str = product['current_price'].replace('₹', '').replace(',', '')
            total_raw += int(price_str) * item['quantity']
            
    total_formatted = f"{total_raw:,}"
    return render_template('cart.html', cart_items=cart_items, total=total_formatted)

@app.route('/profile')
def serve_profile():
    return render_template('profile.html')

@app.route('/wishlist')
def serve_wishlist():
    # Hydrate wishlist items
    wishlist_items = [p for p in products if p['id'] in wishlist]
    return render_template('wishlist.html', products=wishlist_items)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
