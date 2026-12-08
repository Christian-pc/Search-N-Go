/**
 * Category entity: a product category such as Dairy or Bakery.
 * Defines the table columns (TypeORM) and the validation rules (class-validator).
 */
const { EntitySchema } = require('typeorm');
const { IsNotEmpty, Length } = require('class-validator');

// Plain class that TypeORM fills with row data and class-validator checks
class Category {}

// validation rules
IsNotEmpty({ message: 'Category name is required' })(Category.prototype, 'name');
Length(1, 100, { message: 'Category name must be 1 to 100 characters' })(Category.prototype, 'name');

// Table definition
const CategorySchema = new EntitySchema({
    name: 'Category',
    target: Category,
    columns: {
        id: { type: 'int', primary: true, generated: true },
        name: { type: 'varchar', length: 100, unique: true }
    },
    relations: {
        // One category has many products (the Product entity comes next)
        products: { type: 'one-to-many', target: 'Product', inverseSide: 'category' }
    }
});

module.exports = { Category, CategorySchema };