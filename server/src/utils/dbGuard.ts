import mongoose from 'mongoose';
import dotenv from 'dotenv';

// 脚本/服务连库前的统一守卫。两条硬规则：
// 1) 缺 MONGODB_URI 直接退出，绝不退回到任何写死的默认库（历史上兜底串指向有真实数据的正式库）；
// 2) 连上之后先读 connection.name 与 ALLOWED_DB_NAMES 白名单比对，不匹配就在任何读写之前断开退出。
// 全过程只打印库名，不打印 URI（URI 可能带账号密码）。

export const resolveAllowedDbNames = (): string[] =>
  (process.env.ALLOWED_DB_NAMES || '')
    .split(',')
    .map(name => name.trim())
    .filter(Boolean);

const disconnectQuietly = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 0) {
    try {
      await mongoose.disconnect();
    } catch {
      // 退出前的断开失败不改变结论：不执行任何读写，直接退。
    }
  }
};

const denyDbName = async (label: string, dbName: string): Promise<void> => {
  const allowed = resolveAllowedDbNames();
  console.error(`[dbGuard] ${label}：目标库 "${dbName}" 不在允许列表内，已在任何读写之前退出。`);
  console.error(
    allowed.length > 0
      ? `[dbGuard] 当前 ALLOWED_DB_NAMES = ${allowed.join('、')}。确需操作该库，请显式把它加入 ALLOWED_DB_NAMES。`
      : '[dbGuard] 未设置 ALLOWED_DB_NAMES（白名单为空 ⇒ 一律拒绝）。请在 server/.env 中设置 ALLOWED_DB_NAMES=目标库名。'
  );
  await disconnectQuietly();
  process.exit(1);
};

// 供服务端启动流程复用：库名不在白名单内时不返回，直接退出。
export const checkDbNameOrExit = async (label: string): Promise<void> => {
  const dbName = mongoose.connection.name;
  if (resolveAllowedDbNames().includes(dbName)) {
    console.log(`[dbGuard] ${label}：目标库 ${dbName}（白名单校验通过）`);
    return;
  }
  await denyDbName(label, dbName);
};

export const connectChecked = async (label: string): Promise<void> => {
  if (!process.env.MONGODB_URI) {
    dotenv.config();
  }
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error(`[dbGuard] ${label}：缺少必需环境变量 MONGODB_URI（模板见 server/.env.example），不连接任何默认数据库。`);
    process.exit(1);
  }
  await mongoose.connect(mongoUri);
  await checkDbNameOrExit(label);
};

// 全量清空类 seed 的显式确认闸：默认在连接数据库之前就退出。
export const assertDestructiveSeedAllowed = (label: string, collections: string[]): void => {
  if (process.env.ALLOW_DESTRUCTIVE_SEED === '1') {
    return;
  }
  console.error(`[dbGuard] ${label}：本脚本会 deleteMany 清空 ${collections.join('、')} 的全部文档。`);
  console.error('[dbGuard] 已在连接数据库之前退出。确需在隔离测试库重建数据时，设置 ALLOW_DESTRUCTIVE_SEED=1 再执行。');
  process.exit(1);
};
