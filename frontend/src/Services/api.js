const API_URL = 'http://localhost:3001/api';


// It accepts the user's email and password as parameters
export async function login(email, password) {
    const response = await fetch(`${API_URL}/auth/login`, {      // Send a POST request to the backend login endpoint
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })  // Convert the email and password into a JSON string and send them to the backend
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || data.errors?.join(', ') || 'Login failed');
    }

    // Store the token in sessionStorage for later use

    sessionStorage.setItem('token', data.token);

    return data.user;
}

