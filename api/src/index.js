/**
 * API entry point: sets up Express, connects to MySQL, and starts listening.
 */
require('dotenv').config();
require('reflect-metadata');
const express = require('express');
const cors = require('cors');
const { AppDataSource } = require('./data-source');
const { UPLOAD_DIR } = require('./middleware/upload');
const categoryRoutes = require('./routes/categories');
const productRoutes = require('./routes/products');
const authRoutes = require('./routes/auth');
const reviewRoutes = require('./routes/reviews');

const app = express();

// Allow the Vue dev server to call this API, and read JSON request bodies
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Uploaded product pictures, such as http://localhost:3001/uploads/<file name>.jpg
app.use('/uploads', express.static(UPLOAD_DIR));

app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/reviews', reviewRoutes);

// Any URL that matched nothing above
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// Any error thrown inside a route (bad JSON, database failure, and so on)
app.use((error, req, res, next) => {
    console.error(error);
    const status = error.status || 500;
    res.status(status).json({ error: status === 500 ? 'Something went wrong on the server' : error.message });
});

const PORT = Number(process.env.PORT) || 3001;

AppDataSource.initialize()
    .then(() => {
        app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
    })
    .catch((error) => {
        console.error('Database connection failed:', error.message);
        process.exit(1);
    });