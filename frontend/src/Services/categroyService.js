const API_URL = 'http://localhost:3001/api';  // Store the base URL of the backend API



export async function createCategory(name) {  // Create a new category
    const token = sessionStorage.getItem('token');   // Get the saved JWT authentication token from sessionStorage

    const response = await fetch(`${API_URL}/categories`, {      // Send a POST request to the backend to create a new category
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`   // The backend uses this token to check whether the user is authorized
        },
        body: JSON.stringify({ name })
    });

    const data = await response.json();   // Wait for the backend response and convert the JSON data into a JavaScript object

    if (!response.ok) {
        throw new Error(data.error || data.errors?.join(', ') || 'Failed to create category');
    }

    return data;   // Return the newly created category data
    
}