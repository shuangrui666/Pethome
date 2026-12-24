require('dotenv').config({ path: '.env' });
const mongoose = require('mongoose');
// 与运行时共用同一套库名白名单策略。dbGuard 是 tsc 产物，执行本脚本前先 npm run build；
// 未构建时 require 直接失败退出，不会碰到数据库。
const { checkDbNameOrExit } = require('../dist/utils/dbGuard');

const DRY_RUN = process.argv.includes('--dry-run');

async function updateIndices() {
  try {
    if (!process.env.MONGODB_URI) {
      console.error('中止：缺少必需环境变量 MONGODB_URI（模板见 server/.env.example）；不连接任何默认数据库。');
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGODB_URI);
    // 库名不在 ALLOWED_DB_NAMES 白名单内时，守卫会在任何索引操作之前断开并退出。
    await checkDbNameOrExit('update-indices');
    console.log('MongoDB 连接成功');

    const collection = mongoose.connection.collection('users');

    // 先只读取现状：删索引之前必须能看见将要被删掉的东西。
    console.log('当前索引:', JSON.stringify(await collection.indexInformation(), null, 2));

    if (DRY_RUN) {
      console.log('--dry-run：只打印索引现状，不删除也不创建任何索引。');
      await mongoose.disconnect();
      process.exit(0);
    }

    // dropIndexes 之后如果某个 createIndex 失败，users 会停在“除 _id 外无索引”的状态，
    // 后续就能写进重复邮箱/手机号，所以删除动作需要显式确认。
    if (process.env.ALLOW_INDEX_REBUILD !== '1') {
      console.error('中止：本脚本会先 dropIndexes 删除 users 除 _id 外的全部索引，再重建。');
      console.error('请先用 --dry-run 确认目标库与现状，再在隔离测试库执行：ALLOW_INDEX_REBUILD=1 node scripts/update-indices.js');
      await mongoose.disconnect();
      process.exit(1);
    }

    // 删除所有索引（除了 _id）。失败不再吞掉继续跑：那等于在无保护状态下重建。
    console.log('删除现有索引...');
    await collection.dropIndexes();
    console.log('索引已删除');

    // 重新创建索引
    console.log('创建新索引...');
    try {
      await collection.createIndex({ email: 1 }, { sparse: true, unique: true });
      await collection.createIndex(
        { phone: 1 },
        {
          unique: true,
          partialFilterExpression: { phone: { $exists: true, $type: 'string' } }
        }
      );
      await collection.createIndex({ username: 1 });
      await collection.createIndex({ location: '2dsphere' });
    } catch (error) {
      console.error('重建索引失败：users 集合当前缺少 unique 保护，请立即排查（历史重复 email/phone 会让 unique 索引建不上）。');
      throw error;
    }
    console.log('新索引已创建');

    // 显示当前索引
    const indices = await collection.indexInformation();
    console.log('当前索引:', JSON.stringify(indices, null, 2));

    console.log('索引更新完成');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('索引更新失败:', error);
    process.exit(1);
  }
}

updateIndices();
