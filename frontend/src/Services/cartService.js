
const CART_KEY = 'shoppingCart'

export function getCart() {
  return JSON.parse(localStorage.getItem(CART_KEY)) || []
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart))
  window.dispatchEvent(new Event('cart-updated'))
}

export function addToCart(product, quantity = 1) {
  const cart = getCart()

  const existingItem = cart.find(
    item => Number(item.id) === Number(product.id)
  )

  if (existingItem) {
    existingItem.quantity = Number(existingItem.quantity || 0) + quantity
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      brand: product.brand || '',
      price: Number(product.price),
      imageUrl: product.imageUrl || '',
      quantity
    })
  }

  saveCart(cart)
}

export function removeFromCart(productId) {
  const cart = getCart().filter(
    item => item.id !== productId
  )

  saveCart(cart)
}

export function updateQuantity(productId, quantity) {
  const cart = getCart()

  const item = cart.find(item => item.id === productId)

  if (item && quantity >= 1) {
    item.quantity = quantity
  }

  saveCart(cart)
}

export function clearCart() {
  saveCart([])
}
