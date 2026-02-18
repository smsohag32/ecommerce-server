
const { IsNotEmpty, MinLength, IsEmail } = require('../utils/validator');

class CreateUserDto {
  constructor(data = {}) {
    this.name     = data.name;
    this.email    = data.email;
    this.password = data.password;
    this.role_id  = data.role_id;
    this.status   = data.status;
  }
}

IsNotEmpty("Name is required.")(CreateUserDto.prototype, 'name');

IsNotEmpty("Email is required.")(CreateUserDto.prototype, 'email');
IsEmail("Email must be valid.")(CreateUserDto.prototype, 'email');

IsNotEmpty("Password is required.")(CreateUserDto.prototype, 'password');
MinLength(6, "Password must be at least 6 characters.")(CreateUserDto.prototype, 'password');

IsNotEmpty("Role ID is required.")(CreateUserDto.prototype, 'role_id');


module.exports = { CreateUserDto };
