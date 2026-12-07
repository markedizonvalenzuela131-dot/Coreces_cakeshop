const localDevelopmentOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];

export function getAllowedClientOrigins({ clientOrigin, nodeEnv } = {}) {
  const configuredOrigins = (clientOrigin || 'http://localhost:5173')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

  return new Set([
    ...configuredOrigins,
    ...(nodeEnv === 'production' ? [] : localDevelopmentOrigins),
  ]);
}

export function isAllowedClientOrigin(origin, allowedOrigins) {
  return !origin || allowedOrigins.has(origin);
}
