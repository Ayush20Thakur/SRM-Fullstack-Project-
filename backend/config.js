const DEFAULT_IDENTITY = {
  fullName: 'John Doe',
  dob: '17091999',
  email: 'john.doe@college.edu',
  rollNumber: '21CS1001'
};

function parseAllowedOrigins(value) {
  const normalizedValue = String(value || '*').trim();

  if (!normalizedValue || normalizedValue === '*') {
    return '*';
  }

  return normalizedValue
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const appConfig = {
  port: Number.parseInt(process.env.PORT || '3000', 10),
  fullName: (process.env.USER_FULL_NAME || DEFAULT_IDENTITY.fullName).trim(),
  dob: String(process.env.USER_DOB_DDMMYYYY || DEFAULT_IDENTITY.dob).replace(/\D/g, ''),
  email: (process.env.USER_EMAIL || DEFAULT_IDENTITY.email).trim(),
  rollNumber: (process.env.USER_COLLEGE_ROLL_NUMBER || DEFAULT_IDENTITY.rollNumber).trim(),
  corsAllowedOrigins: parseAllowedOrigins(process.env.CORS_ALLOWED_ORIGINS)
};

function getConfigWarnings() {
  const warnings = [];

  if (!process.env.USER_FULL_NAME || !process.env.USER_DOB_DDMMYYYY || !process.env.USER_EMAIL || !process.env.USER_COLLEGE_ROLL_NUMBER) {
    warnings.push('Identity fields are using fallback sample values. Replace them before final submission.');
  }

  if (!/^\d{8}$/.test(appConfig.dob)) {
    warnings.push('USER_DOB_DDMMYYYY should contain exactly 8 digits.');
  }

  if (Array.isArray(appConfig.corsAllowedOrigins) && appConfig.corsAllowedOrigins.length === 0) {
    warnings.push('CORS_ALLOWED_ORIGINS is empty after parsing. Use "*" or a comma-separated list of origins.');
  }

  return warnings;
}

module.exports = {
  appConfig,
  getConfigWarnings
};
