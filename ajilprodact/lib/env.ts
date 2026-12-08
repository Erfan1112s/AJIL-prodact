const REQUIRED_PRODUCTION_VARIABLES = [
    'DB_HOST',
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD',
    'ADMIN_SESSION_SECRET',
    'CUSTOMER_SESSION_SECRET',
    'NEXT_PUBLIC_BASE_URL',
] as const;

export function validateProductionEnv(): void {
    if (process.env.NODE_ENV !== 'production') return;
    if (process.env.NEXT_PHASE === 'phase-production-build') return;

    const missing = REQUIRED_PRODUCTION_VARIABLES.filter((name) => {
        const value = process.env[name];
        return !value || value.trim().length === 0;
    });

    if (missing.length > 0) {
        throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
    }

    for (const name of ['ADMIN_SESSION_SECRET', 'CUSTOMER_SESSION_SECRET'] as const) {
        if ((process.env[name]?.length ?? 0) < 32) {
            throw new Error(`${name} must be at least 32 characters`);
        }
    }
}

export function getDatabaseConfig() {
    validateProductionEnv();

    const port = Number(process.env.DB_PORT ?? 3306);
    if (!Number.isInteger(port) || port <= 0 || port > 65535) {
        throw new Error('DB_PORT must be a valid TCP port');
    }

    return {
        host: process.env.DB_HOST ?? '127.0.0.1',
        port,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
    };
}
