/**
 * Product entity: an item the store sells, including how many are in stock.
 * Defines the table columns (TypeORM) and the validation rules (class-validator).
 */
const { EntitySchema } = require('typeorm');
const { IsInt, IsNotEmpty, IsNumber, IsOptional, isURL, Length, MaxLength, Min, ValidateBy } = require('class-validator');

// A picture saved by the upload middleware, such as /uploads/3f2a....jpg
const UPLOADED_IMAGE_PATH = /^\/uploads\/[\w-]+\.(jpg|png|webp|gif)$/;

/** True for an uploaded picture's path or for a full http/https link to a picture elsewhere. */
function isImageLocation(value) {
    if (typeof value !== 'string') return false;
    return UPLOADED_IMAGE_PATH.test(value)
        || isURL(value, { protocols: ['http', 'https'], require_protocol: true });
}

// Plain class that TypeORM fills with row data and class-validator checks
class Product {}

// Validation rules, attached by calling each decorator as a function
IsNotEmpty({ message: 'Product code is required' })(Product.prototype, 'productCode');
Length(1, 50, { message: 'Product code must be 1 to 50 characters' })(Product.prototype, 'productCode');

IsNotEmpty({ message: 'Product name is required' })(Product.prototype, 'name');
Length(1, 150, { message: 'Product name must be 1 to 150 characters' })(Product.prototype, 'name');

IsNotEmpty({ message: 'Brand name is required' })(Product.prototype, 'brandName');
Length(1, 100, { message: 'Brand name must be 1 to 100 characters' })(Product.prototype, 'brandName');

IsOptional()(Product.prototype, 'description');

// The image is optional. When given it is either an uploaded picture or a full http/https link.
IsOptional()(Product.prototype, 'imageUrl');
ValidateBy(
    { name: 'isImageLocation', validator: { validate: isImageLocation } },
    { message: 'Image must be an uploaded picture or a full link starting with http:// or https://' }
)(Product.prototype, 'imageUrl');
MaxLength(255, { message: 'Image link must be 255 characters or fewer' })(Product.prototype, 'imageUrl');

IsNumber({ maxDecimalPlaces: 2 }, { message: 'Price must be a number with at most 2 decimals' })(Product.prototype, 'price');
Min(0, { message: 'Price cannot be negative' })(Product.prototype, 'price');

IsInt({ message: 'Quantity must be a whole number' })(Product.prototype, 'quantityAvailable');
Min(0, { message: 'Quantity cannot be negative' })(Product.prototype, 'quantityAvailable');

// Table definition
const ProductSchema = new EntitySchema({
    name: 'Product',
    target: Product,
    columns: {
        id: { type: 'int', primary: true, generated: true },
        productCode: { type: 'varchar', length: 50, unique: true },
        name: { type: 'varchar', length: 150 },
        brandName: { type: 'varchar', length: 100 },
        description: { type: 'text', nullable: true },
        imageUrl: { type: 'varchar', length: 255, nullable: true },
        price: {
            type: 'decimal',
            precision: 10,
            scale: 2,
            // MySQL returns decimals as strings, so convert them back to numbers when reading
            transformer: {
                to: (value) => value,
                from: (value) => parseFloat(value)
            }
        },
        quantityAvailable: { type: 'int', default: 0 }
    },
    relations: {
        // Many products belong to one category (adds a categoryId column)
        category: { type: 'many-to-one', target: 'Category', inverseSide: 'products', nullable: false }
    }
});

module.exports = { Product, ProductSchema };