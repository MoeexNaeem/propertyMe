/**
 * Centralized validation utilities for authentication
 * Ensures consistent validation across all routes
 */

// ============ INTERFACES ============

export interface PasswordValidationResult {
  readonly isValid: boolean;
  readonly errors: ReadonlyArray<string>;
}

// ============ EMAIL VALIDATION ============

/**
 * Validate email format
 * @param email - Email to validate
 * @returns True if email format is valid
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// ============ PASSWORD VALIDATION ============

/**
 * Validate password strength
 * Requirements: min 8 char, uppercase, lowercase, number
 * @param password - Password to validate
 * @returns Object with validation status and error messages
 */
export function validatePasswordStrength(
  password: string
): PasswordValidationResult {
  const errors: string[] = [];

  if (!password || password.length < 8) {
    errors.push("Password must be at least 8 characters long");
  }

  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }

  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }

  if (!/[0-9]/.test(password)) {
    errors.push("Password must contain at least one number");
  }

  if (/[<>\"'%;()&+]/.test(password)) {
    errors.push("Password contains invalid characters");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

// ============ NAME VALIDATION ============

/**
 * Validate name input
 * @param name - Name to validate
 * @returns True if name is valid
 */
export function isValidName(name: string): boolean {
  if (!name || name.length < 2 || name.length > 100) {
    return false;
  }
  // Allow letters, hyphens, apostrophes, and spaces only
  return /^[a-zA-Z\s\-']+$/.test(name);
}

// ============ PHONE VALIDATION ============

// ============ CEA VALIDATION ============

/**
 * Validate CEA Registration Number (Singapore RES format).
 * Examples: R015018I, P015022G, R123456A
 */
export function isValidCeaRegistrationNumber(ceaNumber: string): boolean {
  if (!ceaNumber) return false;
  return /^[PR]\d{6}[A-Z]$/i.test(ceaNumber.trim());
}

// ============ INPUT SANITIZATION ============

/**
 * Sanitize string input (prevent injection attacks)
 * Removes suspicious characters but allows common text
 * @param input - Input to sanitize
 * @returns Sanitized string
 */
export function sanitizeInput(input: unknown): string {
  if (typeof input !== "string") return "";

  return input
    .trim()
    .replace(/[<>\"'%;()&+]/g, "") // Remove special chars
    .substring(0, 500); // Limit length
}

// ============ PROPERTY TYPE CATEGORY ============

export function getPropertyTypeCategory(
  type: string
): "landed" | "condo" | "hdb" | "unknown" {
  const condoTypes = new Set([
    "Condominium",
    "Apartment",
    "Walk-up",
    "Cluster House",
    "Executive Condominium",
  ]);

  const hdbTypes = new Set([
    "1-Room / Studio",
    "2A",
    "2I (Improved)",
    "2S (Standard)",
    "2-Room Flexi",
    "3A",
    "3NG (New Generation)",
    "3A (Modified)",
    "3NG (Modified)",
    "3I (Improved)",
    "3I (Modified)",
    "3S (Simplified)",
    "3STD (Standard)",
    "3PA (3 Room Premium Apartment)",
    "4A",
    "4NG (New Generation)",
    "4PA (4 Room Premium Apartment)",
    "4I (Improved)",
    "4S (Simplified)",
    "4STD (Standard)",
    "5A",
    "5I",
    "5PA (5 Room Premium Apartment)",
    "5S",
    "Jumbo",
    "EA (Exec Apartment)",
    "EM (Exec Maisonette)",
    "MG (Multi-Generation)",
  ]);

  const landedTypes = new Set([
    "Terraced House",
    "Detached House",
    "Semi-Detached House",
    "Corner Terrace",
    "Bungalow House",
    "Good Class Bungalow",
    "Shophouse",
    "Land Only",
    "Town House",
    "Conservation House",
    "Terrace",
  ]);

  if (condoTypes.has(type)) return "condo";
  if (hdbTypes.has(type)) return "hdb";
  if (landedTypes.has(type)) return "landed";
  return "unknown";
}

// ============ COMPOSITE VALIDATION ============

/**
 * Buyer signup validation
 * Validates name, email, password, and password confirmation
 * @param data - Signup form data
 * @returns Validation result with status and error messages
 */
export function validateBuyerSignup(data: {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}): PasswordValidationResult {
  const errors: string[] = [];

  // Validate name
  if (!data.name || !isValidName(data.name)) {
    errors.push("Invalid name. Must be 2-100 characters, letters/spaces/hyphens only.");
  }

  // Validate email
  if (!data.email || !isValidEmail(data.email)) {
    errors.push("Invalid email format.");
  }

  // Validate password strength
  if (!data.password) {
    errors.push("Password is required.");
  } else {
    const passwordCheck = validatePasswordStrength(data.password);
    if (!passwordCheck.isValid) {
      errors.push(...passwordCheck.errors);
    }
  }

  // Validate password confirmation
  if (data.password !== data.confirmPassword) {
    errors.push("Passwords do not match.");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
