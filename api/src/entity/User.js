/**
 * User entity: a person with an account. A customer can browse and review products,
 * and a store account can manage the product catalog.
 * Defines the table columns (TypeORM) and the validation rules (class-validator).
 */
const { EntitySchema } = require('typeorm');
const { IsEmail, IsIn, IsNotEmpty, Length } = require('class-validator');

// Plain class that TypeORM fills with row data and class-validator checks
class User {}

// Validation rules, attached by calling each decorator as a function
IsNotEmpty({ message: 'First name is required' })(User.prototype, 'firstName');
Length(1, 50, { message: 'First name must be 1 to 50 characters' })(User.prototype, 'firstName');

IsNotEmpty({ message: 'Last name is required' })(User.prototype, 'lastName');
Length(1, 50, { message: 'Last name must be 1 to 50 characters' })(User.prototype, 'lastName');

IsEmail({}, { message: 'Email must be a valid email address' })(User.prototype, 'email');
Length(1, 100, { message: 'Email must be 100 characters or fewer' })(User.prototype, 'email');

IsIn(['customer', 'store'], { message: 'Role must be customer or store' })(User.prototype, 'role');

// Table definition
const UserSchema = new EntitySchema({
    name: 'User',
    target: User,
    columns: {
        id: { type: 'int', primary: true, generated: true },
        firstName: { type: 'varchar', length: 50 },
        lastName: { type: 'varchar', length: 50 },
        email: { type: 'varchar', length: 100, unique: true },
        // Only the bcrypt hash is stored, never the password itself
        passwordHash: { type: 'varchar', length: 255 },
        role: { type: 'enum', enum: ['customer', 'store'], default: 'customer' },
        createdAt: { type: 'datetime', createDate: true }
    }
});

module.exports = { User, UserSchema };