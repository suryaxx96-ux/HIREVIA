export function validateAuthForm(form, mode) {
  const errors = {};
  if (mode === "register" && (form.name.trim().length < 2 || form.name.trim().length > 80)) {
    errors.name = "Enter a name between 2 and 80 characters.";
  }
  const email = form.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    errors.email = "Enter a valid email address.";
  }
  if (!form.password) {
    errors.password = "Enter your password.";
  } else if (mode === "register" && form.password.length < 8) {
    errors.password = "Use at least 8 characters.";
  } else if (new TextEncoder().encode(form.password).length > 72) {
    errors.password = "Use a password of at most 72 UTF-8 bytes.";
  }
  return errors;
}
