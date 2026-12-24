import express from 'express';
import { body } from 'express-validator';
import { register, login, getProfile, updateProfile, uploadAvatar, verifyRealName } from '../controllers/auth.controller';
import { validate } from '../middleware/validate.middleware';
import { upload } from '../middleware/upload.middleware';
import { authenticate } from '../middleware/auth.middleware';

const router = express.Router();

// 路由级别日志
console.log('=== auth.routes.ts 已加载 ===');

router.use((req, res, next) => {
  console.log('=== auth 路由中间件触发 ===', req.method, req.path);
  next();
});

// 注册
const registerValidations = [
  body('username').trim().isLength({ min: 3, max: 20 }).withMessage('用户名 3-20 个字符'),
  body('email').optional({ checkFalsy: true }).isEmail().withMessage('请输入有效的邮箱'),
  body('password').isLength({ min: 6 }).withMessage('密码至少 6 个字符'),
  body('phone').optional({ checkFalsy: true }).isMobilePhone('zh-CN').withMessage('请输入有效的手机号')
];
// 校验链只能交给 validate() 执行一次：链本身就是中间件，再把它单独铺进路由会跑第二遍，
// 导致 400 响应里每条错误重复出现。
router.post('/register', validate(registerValidations), register);

// 登录
const loginValidations = [
  body('usernameOrEmail').notEmpty().withMessage('请输入用户名/邮箱/手机号'),
  body('password').notEmpty().withMessage('密码不能为空')
];
router.post('/login', validate(loginValidations), login);

// 获取当前用户信息 (需要认证)
router.get('/me', authenticate, getProfile);

// 获取个人资料 (需要认证)
router.get('/profile', authenticate, getProfile);

// 更新个人资料 (需要认证)
const updateProfileValidations = [
  body('username').optional().trim().isLength({ min: 3, max: 20 }),
  body('phone').optional().isMobilePhone('zh-CN'),
  body('bio').optional().isLength({ max: 200 })
];
router.put('/profile', authenticate, validate(updateProfileValidations), updateProfile);

// 上传头像 (需要认证)
router.post('/avatar', authenticate, upload.single('avatar'), uploadAvatar);

// 实名认证 (需要认证)。未接入可信核验服务前，控制器明确返回 501，不接受或存储身份证材料。
router.post('/verify-realname', authenticate, verifyRealName);

export default router;
