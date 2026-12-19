export function getPasswordStrength(password) {
  const score = [
    Array.from(password).length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password)
  ].filter(Boolean).length;
  return { score, label: ["", "Weak", "Fair", "Good", "Strong"][score] };
}

export function isStrongPassword(password) {
  return getPasswordStrength(password).score === 4;
}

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
  } else if (new TextEncoder().encode(form.password).length > 72) {
    errors.password = "Use a password of at most 72 UTF-8 bytes.";
  } else if (mode === "register" && !isStrongPassword(form.password)) {
    errors.password = "Use 12+ characters with uppercase and lowercase letters, a number, and a symbol.";
  }
  return errors;
}
