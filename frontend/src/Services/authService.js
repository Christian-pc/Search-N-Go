
const API_URL = 'http://localhost:3001/api'

// Log in an existing user
export async function loginUser(email, password) {
  const response = await fetch(`${API_URL}/auth/login`, {  // Send a POST request to the backend login endpoint
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email, password })
  })

  const data = await response.json()      // Wait for the backend response and convert it into a JavaScript object


   // Check if the login request was unsuccessful
  if (!response.ok) {
    throw new Error(data.error || 'Login failed')
  }

  sessionStorage.setItem('token', data.token)
  sessionStorage.setItem('user', JSON.stringify(data.user))

  return data.user
}

// Register a new customer
export async function registerUser(userDetails) {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(userDetails)
  })

  const data = await response.json()


  // Check if the registration request was unsuccessful
  if (!response.ok) {
    throw new Error(
      data.errors?.join(', ') || data.error || 'Registration failed'
    )
  }

  return data
}

// Log out the current user
export function logoutUser() {
  sessionStorage.removeItem('token')
  sessionStorage.removeItem('user')
}
