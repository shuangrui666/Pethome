import express from 'express';
import { body } from 'express-validator';
import { getUserProfile, getCurrentUserProfile, updateUserProfile, getUsers, getUserStats } from '../controllers/user.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';

const router = express.Router();

// 获取用户列表：返回的是平台账号资料，只放开给管理员；
// 前端当前无调用点（社区等页面不消费此接口），普通用户看单个资料走 /:id。
router.get('/', authenticate, authorize('admin'), getUsers);

// 获取自己的资料
router.get('/me', authenticate, getCurrentUserProfile);

// 获取其他用户资料（需认证；返回字段在控制器内按最小化裁剪）
router.get('/:id', authenticate, getUserProfile);

// 更新自己的资料
router.put('/me', authenticate, validate([
  body('username').optional().trim().isLength({ min: 3, max: 20 }),
  body('phone').optional().isMobilePhone('zh-CN'),
  body('bio').optional().isLength({ max: 200 }),
  body('avatar').optional().isURL()
]), updateUserProfile);

// 获取用户统计（需认证）
router.get('/:id/stats', authenticate, getUserStats);

export default router;
