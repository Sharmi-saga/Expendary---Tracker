/** One shared password rule for register, reset and admin-created accounts. */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,64}$/;
export const PASSWORD_MESSAGE =
  'Password must be 8-64 characters with an uppercase letter, a lowercase letter, a number and a special character, and no spaces';
