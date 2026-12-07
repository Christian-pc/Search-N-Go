const API_URL = 'http://localhost:3001/api';

export async function createCategory(name) {
    const token = sessionStorage.getItem('token');

    const response = await fetch(`${API_URL}/categories`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || data.errors?.join(', ') || 'Failed to create category');
    }

    return data;
}