import { cp, mkdir, rm, symlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import mysql from 'mysql2/promise';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const standaloneDir = path.join(projectRoot, '.next', 'standalone');
const serverEntry = path.join(standaloneDir, 'server.js');
const requiredEnvironment = [
  'DB_HOST',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'ADMIN_SESSION_SECRET',
  'CUSTOMER_SESSION_SECRET',
  'NEXT_PUBLIC_BASE_URL',
];
const requiredTables = [
  'admin_users',
  'customers',
  'roles',
  'permissions',
  'role_permissions',
  'users',
  'user_sessions',
  'categories',
  'branches',
  'products',
  'product_variants',
  'product_images',
  'batches',
  'product_branch_stock',
  'orders',
  'order_items',
  'product_reviews',
  'review_media',
  'review_votes',
  'discount_codes',
  'discount_usages',
  'support_tickets',
  'support_messages',
  'store_settings',
  'cms_pages',
  'cms_sections',
];

function validateEnvironment() {
  const missing = requiredEnvironment.filter(
    (name) => !process.env[name]?.trim()
  );
  if (missing.length > 0) {
    throw new Error(`Missing production environment variables: ${missing.join(', ')}`);
  }

  for (const name of ['ADMIN_SESSION_SECRET', 'CUSTOMER_SESSION_SECRET']) {
    if (process.env[name].length < 32) {
      throw new Error(`${name} must be at least 32 characters`);
    }
  }

  if (process.env.ADMIN_SESSION_SECRET === process.env.CUSTOMER_SESSION_SECRET) {
    throw new Error('Admin and customer session secrets must be different');
  }

  const dbPort = Number(process.env.DB_PORT ?? 3306);
  if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
    throw new Error('DB_PORT must be a valid TCP port');
  }

  let baseUrl;
  try {
    baseUrl = new URL(process.env.NEXT_PUBLIC_BASE_URL);
  } catch {
    throw new Error('NEXT_PUBLIC_BASE_URL must be an absolute HTTPS URL');
  }
  if (
    baseUrl.protocol !== 'https:' ||
    baseUrl.username ||
    baseUrl.password ||
    baseUrl.pathname !== '/' ||
    baseUrl.search ||
    baseUrl.hash
  ) {
    throw new Error('NEXT_PUBLIC_BASE_URL must be an HTTPS origin without a path');
  }

  return dbPort;
}

async function verifyDatabase(dbPort) {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: dbPort,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectTimeout: 10_000,
    charset: 'utf8mb4_unicode_ci',
    timezone: '+03:30',
  });

  try {
    const [rows] = await connection.query(
      `SELECT TABLE_NAME
       FROM information_schema.tables
       WHERE table_schema = DATABASE()`
    );
    const existingTables = new Set(rows.map((row) => row.TABLE_NAME));
    const missingTables = requiredTables.filter(
      (table) => !existingTables.has(table)
    );

    if (missingTables.length > 0) {
      throw new Error(
        `Database schema is incomplete; missing tables: ${missingTables.join(', ')}`
      );
    }

    const [[role]] = await connection.query(
      "SELECT id FROM roles WHERE name = 'SUPER_ADMIN' LIMIT 1"
    );
    const [[permissionCount]] = await connection.query(
      'SELECT COUNT(*) AS count FROM permissions'
    );
    if (!role || Number(permissionCount.count) === 0) {
      throw new Error(
        'Database roles and permissions are missing; apply migration 006-unified-users.sql'
      );
    }
  } finally {
    await connection.end();
  }
}

async function prepareStandalone() {
  if (!existsSync(serverEntry)) {
    throw new Error(
      'Production build not found. Run `npm run build` on the Linux host before starting the app.'
    );
  }

  const publicDir = path.join(standaloneDir, 'public');
  await rm(publicDir, { recursive: true, force: true });
  await cp(path.join(projectRoot, 'public'), publicDir, { recursive: true });

  const staticSource = path.join(projectRoot, '.next', 'static');
  const staticTarget = path.join(standaloneDir, '.next', 'static');
  if (!existsSync(staticSource)) {
    throw new Error('Next.js static build assets are missing; run `npm run build` again.');
  }
  await rm(staticTarget, { recursive: true, force: true });
  await mkdir(path.dirname(staticTarget), { recursive: true });
  await cp(staticSource, staticTarget, { recursive: true });

  const configuredUploadRoot = process.env.PERSISTENT_UPLOADS_DIR;
  const uploadRoot = path.resolve(
    projectRoot,
    configuredUploadRoot || 'persistent-uploads'
  );
  const uploadDirectories = ['images/products', 'uploads/reviews'];

  for (const relativePath of uploadDirectories) {
    const persistentPath = path.join(uploadRoot, relativePath);
    const bundledPath = path.join(projectRoot, 'public', relativePath);
    const standalonePath = path.join(publicDir, relativePath);

    await mkdir(persistentPath, { recursive: true });
    if (existsSync(bundledPath)) {
      await cp(bundledPath, persistentPath, {
        recursive: true,
        force: false,
      });
    }

    await rm(standalonePath, { recursive: true, force: true });
    await mkdir(path.dirname(standalonePath), { recursive: true });
    await symlink(
      persistentPath,
      standalonePath,
      process.platform === 'win32' ? 'junction' : 'dir'
    );
  }
}

const dbPort = validateEnvironment();
await verifyDatabase(dbPort);
await prepareStandalone();
process.chdir(standaloneDir);
await import(pathToFileURL(serverEntry).href);
