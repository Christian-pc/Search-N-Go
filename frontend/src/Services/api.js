const API_URL = 'http://localhost:3001/api';

export async function login(email, password) {
    const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || data.errors?.join(', ') || 'Login failed');
    }

    sessionStorage.setItem('token', data.token);

    return data.user;
}