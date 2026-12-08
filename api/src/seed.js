/**
 * Seed script: wipes the API database and fills it with sample data.
 * Run from the api folder with: npm run seed
 *
 * Product pictures: put photos in the seed-images folder (next to this file), named by
 * product code, such as MLK-001.jpg or EGG-112.png. Each one is copied into the uploads
 * folder and used as that product's picture. Products without a photo get a placeholder.
 */
require('dotenv').config();
require('reflect-metadata');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { AppDataSource } = require('./data-source');
const { UPLOAD_DIR } = require('./middleware/upload');
const { CategorySchema } = require('./entity/Category');
const { ProductSchema } = require('./entity/Product');
const { ReviewSchema } = require('./entity/Review');
const { UserSchema } = require('./entity/User');

// Every sample account uses this password. It is for local development only.
const SEED_PASSWORD = 'password123';
const PASSWORD_HASH_ROUNDS = 10;

const CATEGORY_NAMES = ['Dairy', 'Bakery', 'Produce', 'Pantry', 'Beverages', 'Snacks'];

const SAMPLE_USERS = [
    { firstName: 'Store', lastName: 'Manager', email: 'store@example.com', role: 'store' },
    { firstName: 'Casey', lastName: 'Customer', email: 'customer@example.com', role: 'customer' },
    { firstName: 'Alex', lastName: 'Rivera', email: 'alex@example.com', role: 'customer' },
    { firstName: 'Priya', lastName: 'Patel', email: 'priya@example.com', role: 'customer' },
    { firstName: 'Jordan', lastName: 'Lee', email: 'jordan@example.com', role: 'customer' }
];

// A quantity of 0 is out of stock, and a low number shows as "Only N left" in the UI
const SAMPLE_PRODUCTS = [
    { productCode: 'MLK-001', name: 'Whole Milk 2L', brandName: 'Dairyland', description: 'Fresh homogenized whole milk in a 2 litre carton.', price: 4.99, quantityAvailable: 24, categoryName: 'Dairy' },
    { productCode: 'EGG-112', name: 'Large Eggs (12)', brandName: 'Prairie Farms', description: 'One dozen large Grade A eggs.', price: 5.29, quantityAvailable: 0, categoryName: 'Dairy' },
    { productCode: 'CHS-220', name: 'Old Cheddar Cheese 400g', brandName: 'Dairyland', description: 'Aged old cheddar in a 400 g block.', price: 7.99, quantityAvailable: 12, categoryName: 'Dairy' },
    { productCode: 'YOG-305', name: 'Vanilla Yogurt 650g', brandName: 'Northern Creamery', description: 'Creamy vanilla yogurt in a resealable tub.', price: 4.49, quantityAvailable: 3, categoryName: 'Dairy' },

    { productCode: 'BRD-014', name: 'Whole Wheat Bread', brandName: 'Sunrise Bakery', description: 'Soft sliced whole wheat bread, baked fresh daily.', price: 3.49, quantityAvailable: 3, categoryName: 'Bakery' },
    { productCode: 'BGL-021', name: 'Plain Bagels (6)', brandName: 'Sunrise Bakery', description: 'Six chewy plain bagels, great toasted.', price: 4.29, quantityAvailable: 15, categoryName: 'Bakery' },
    { productCode: 'CRO-033', name: 'Butter Croissants (4)', brandName: 'Golden Crust', description: 'Four flaky all-butter croissants.', price: 5.99, quantityAvailable: 8, categoryName: 'Bakery' },

    { productCode: 'APL-101', name: 'Gala Apples 1.36kg', brandName: 'Valley Farms', description: 'Crisp, sweet Gala apples in a 3 lb bag.', price: 5.49, quantityAvailable: 30, categoryName: 'Produce' },
    { productCode: 'BAN-102', name: 'Bananas (bunch)', brandName: 'Tropic Select', description: 'A bunch of ripe bananas, sold by the bunch.', price: 1.99, quantityAvailable: 40, categoryName: 'Produce' },
    { productCode: 'CAR-103', name: 'Carrots 1.36kg', brandName: 'Valley Farms', description: 'Whole carrots in a 3 lb bag.', price: 2.79, quantityAvailable: 2, categoryName: 'Produce' },

    { productCode: 'PST-401', name: 'Spaghetti 900g', brandName: 'Casa Bella', description: 'Classic durum wheat spaghetti.', price: 2.49, quantityAvailable: 50, categoryName: 'Pantry' },
    { productCode: 'RIC-402', name: 'Long Grain Rice 2kg', brandName: 'Golden Harvest', description: 'Long grain white rice in a 2 kg bag.', price: 6.99, quantityAvailable: 22, categoryName: 'Pantry' },
    { productCode: 'OIL-403', name: 'Olive Oil 1L', brandName: 'Casa Bella', description: 'Extra virgin olive oil in a 1 litre bottle.', price: 11.99, quantityAvailable: 0, categoryName: 'Pantry' },

    { productCode: 'OJ-501', name: 'Orange Juice 1.75L', brandName: 'Sunny Grove', description: 'Not-from-concentrate orange juice.', price: 4.79, quantityAvailable: 18, categoryName: 'Beverages' },
    { productCode: 'TEA-502', name: 'Black Tea (40 bags)', brandName: 'Highland Tea Co.', description: 'Forty bags of robust black tea.', price: 5.49, quantityAvailable: 4, categoryName: 'Beverages' },
    { productCode: 'COF-503', name: 'Ground Coffee 340g', brandName: 'Morning Brew', description: 'Medium roast ground coffee.', price: 9.99, quantityAvailable: 14, categoryName: 'Beverages' },

    { productCode: 'CHP-601', name: 'Salted Potato Chips 235g', brandName: 'Crunchy Co.', description: 'Thin, crispy salted potato chips.', price: 3.99, quantityAvailable: 35, categoryName: 'Snacks' },
    { productCode: 'GRN-602', name: 'Granola Bars (8)', brandName: 'Trailhead', description: 'Eight oat and honey granola bars.', price: 5.99, quantityAvailable: 20, categoryName: 'Snacks' },
    { productCode: 'POP-603', name: 'Butter Popcorn (3 pack)', brandName: 'Pop Fresh', description: 'Three bags of microwave butter popcorn.', price: 3.49, quantityAvailable: 1, categoryName: 'Snacks' }
];

// Each review points at a product by code and an author by email (customers only)
const SAMPLE_REVIEWS = [
    { productCode: 'MLK-001', email: 'alex@example.com', rating: 5, reviewText: 'Always fresh and a good price.' },
    { productCode: 'MLK-001', email: 'priya@example.com', rating: 4, reviewText: 'Good milk, wish it came in bigger sizes.' },
    { productCode: 'MLK-001', email: 'jordan@example.com', rating: 5, reviewText: 'Stays fresh well past the date.' },
    { productCode: 'EGG-112', email: 'customer@example.com', rating: 4, reviewText: 'Great eggs, but they sell out fast.' },
    { productCode: 'EGG-112', email: 'alex@example.com', rating: 5, reviewText: 'Bright yolks and no broken shells in the carton.' },
    { productCode: 'CHS-220', email: 'priya@example.com', rating: 5, reviewText: 'Sharp and creamy, perfect for sandwiches.' },
    { productCode: 'CHS-220', email: 'customer@example.com', rating: 4, reviewText: 'Tasty but a bit pricey.' },
    { productCode: 'YOG-305', email: 'jordan@example.com', rating: 3, reviewText: 'Good flavour, a little too sweet for me.' },
    { productCode: 'BRD-014', email: 'alex@example.com', rating: 3, reviewText: 'Tasty but it runs out fast.' },
    { productCode: 'BRD-014', email: 'customer@example.com', rating: 5, reviewText: 'Best sandwich bread around.' },
    { productCode: 'BGL-021', email: 'priya@example.com', rating: 4, reviewText: 'Chewy and fresh, toasts really well.' },
    { productCode: 'CRO-033', email: 'jordan@example.com', rating: 5, reviewText: 'Flaky and buttery, worth it.' },
    { productCode: 'APL-101', email: 'customer@example.com', rating: 5, reviewText: 'Crisp and sweet.' },
    { productCode: 'APL-101', email: 'priya@example.com', rating: 4, reviewText: 'Good size apples for the price.' },
    { productCode: 'BAN-102', email: 'alex@example.com', rating: 4, reviewText: 'Ripe when I bought them, good for the week.' },
    { productCode: 'PST-401', email: 'jordan@example.com', rating: 4, reviewText: 'Cooks evenly and holds its shape.' },
    { productCode: 'OIL-403', email: 'customer@example.com', rating: 5, reviewText: 'Great flavour, sad it is out of stock again.' },
    { productCode: 'OJ-501', email: 'alex@example.com', rating: 4, reviewText: 'Tastes like fresh squeezed.' },
    { productCode: 'COF-503', email: 'priya@example.com', rating: 5, reviewText: 'Smooth, not bitter.' },
    { productCode: 'COF-503', email: 'jordan@example.com', rating: 4, reviewText: 'Solid everyday coffee.' },
    { productCode: 'CHP-601', email: 'customer@example.com', rating: 3, reviewText: 'A bit too salty.' },
    { productCode: 'GRN-602', email: 'alex@example.com', rating: 4, reviewText: 'Good for lunch boxes.' },
    { productCode: 'TEA-502', email: 'jordan@example.com', rating: 2, reviewText: 'Weaker than I expected.' }
];

const SEED_IMAGE_DIR = path.join(__dirname, 'seed-images');

// Photo types the seed script accepts, and the extension each is saved with.
// These match the picture rule in the Product entity (.jpeg is saved as .jpg).
const SEED_IMAGE_EXTENSIONS = { '.jpg': '.jpg', '.jpeg': '.jpg', '.png': '.png', '.webp': '.webp', '.gif': '.gif' };

/** Builds a placeholder picture link (placehold.co draws the product name on a plain image). */
function placeholderImageUrl(productName) {
    return `https://placehold.co/400x300.png?text=${encodeURIComponent(productName)}`;
}

/** Deletes every file in the uploads folder. The database is wiped too, so nothing uses them. */
function clearUploads() {
    for (const entry of fs.readdirSync(UPLOAD_DIR, { withFileTypes: true })) {
        if (entry.isFile()) {
            fs.rmSync(path.join(UPLOAD_DIR, entry.name));
        }
    }
}

/** Maps each product code (in capitals) to its photo in seed-images, such as MLK-001 → MLK-001.jpg. */
function findSeedImages() {
    if (!fs.existsSync(SEED_IMAGE_DIR)) {
        return {};
    }
    const photosByCode = {};
    for (const fileName of fs.readdirSync(SEED_IMAGE_DIR)) {
        const { name, ext } = path.parse(fileName);
        if (SEED_IMAGE_EXTENSIONS[ext.toLowerCase()]) {
            photosByCode[name.toUpperCase()] = fileName;
        }
    }
    return photosByCode;
}

/**
 * Copies a product's photo into the uploads folder and returns its imageUrl,
 * or returns a placeholder link when the product has no photo.
 */
function productImageUrl(product, photosByCode) {
    const photo = photosByCode[product.productCode.toUpperCase()];
    if (!photo) {
        return placeholderImageUrl(product.name);
    }
    const savedName = product.productCode + SEED_IMAGE_EXTENSIONS[path.extname(photo).toLowerCase()];
    fs.copyFileSync(path.join(SEED_IMAGE_DIR, photo), path.join(UPLOAD_DIR, savedName));
    return `/uploads/${savedName}`;
}

async function seed() {
    await AppDataSource.initialize();

    // Drop every table and rebuild it empty, so ids start at 1 again
    await AppDataSource.synchronize(true);
    console.log(`Database "${AppDataSource.options.database}" reset.`);

    // Categories
    const savedCategories = await AppDataSource.getRepository(CategorySchema).save(
        CATEGORY_NAMES.map((name) => ({ name }))
    );
    console.log(`Added ${savedCategories.length} categories.`);

    // Users: one store account and four customers, all sharing the sample password
    const passwordHash = await bcrypt.hash(SEED_PASSWORD, PASSWORD_HASH_ROUNDS);
    const savedUsers = await AppDataSource.getRepository(UserSchema).save(
        SAMPLE_USERS.map((user) => ({ ...user, passwordHash }))
    );
    console.log(`Added ${savedUsers.length} users.`);

    // Product pictures: start with an empty uploads folder, then copy in the seed photos
    clearUploads();
    const photosByCode = findSeedImages();

    // Products: each one is linked to its category by name
    const categoriesByName = Object.fromEntries(savedCategories.map((category) => [category.name, category]));
    const savedProducts = await AppDataSource.getRepository(ProductSchema).save(
        SAMPLE_PRODUCTS.map(({ categoryName, ...product }) => ({
            ...product,
            imageUrl: productImageUrl(product, photosByCode),
            category: categoriesByName[categoryName]
        }))
    );
    const withPhotos = savedProducts.filter((product) => product.imageUrl.startsWith('/uploads/')).length;
    console.log(`Added ${savedProducts.length} products (${withPhotos} with photos, the rest with placeholders).`);

    // Reviews: each one is linked to its product by code and to its author by email
    const productsByCode = Object.fromEntries(savedProducts.map((product) => [product.productCode, product]));
    const usersByEmail = Object.fromEntries(savedUsers.map((user) => [user.email, user]));
    const savedReviews = await AppDataSource.getRepository(ReviewSchema).save(
        SAMPLE_REVIEWS.map(({ productCode, email, ...review }) => ({
            ...review,
            product: productsByCode[productCode],
            user: usersByEmail[email]
        }))
    );
    console.log(`Added ${savedReviews.length} reviews.`);

    await AppDataSource.destroy();
}

seed().catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exit(1);
});