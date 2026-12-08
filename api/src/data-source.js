/**
 * Database connection for the API.
 * Reads the login details from api/.env and tells TypeORM which entities to manage.
 */
require('dotenv').config();
require('reflect-metadata');
const { DataSource } = require('typeorm');
const { CategorySchema } = require('./entity/Category');
const { ProductSchema } = require('./entity/Product');
const { UserSchema } = require('./entity/User');
const { ReviewSchema } = require('./entity/Review');

const AppDataSource = new DataSource({
    type: 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'SearchNGoAPI',
    extra: {
        allowPublicKeyRetrieval: process.env.DB_HOST === 'localhost' || !process.env.DB_HOST
    },
    // Builds and updates the tables from the entities. Fine for development.
    synchronize: true,
    entities: [CategorySchema, ProductSchema, UserSchema, ReviewSchema]
});

module.exports = { AppDataSource };