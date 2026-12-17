// Rules for accounts: every new account starts inactive, with a one-time 6-digit activation code.
// The person types the code on the «Ակտիվացրեք ձեր հաշիվը» page and then chooses a password.

/** A random 6-digit code, e.g. "482913". */
export const newActivationCode = () => String(Math.floor(100000 + Math.random() * 900000));
