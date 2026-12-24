import express from 'express';
import { body } from 'express-validator';
import {
  createTrainingService,
  getTrainingServiceList,
  getTrainingServiceById,
  updateTrainingService,
  deleteTrainingService,
  enrollTraining,
  cancelEnrollment,
  getMyTrainings,
  updateTrainingProgress,
  getTrainingPlan
} from '../controllers/training.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { upload } from '../middleware/upload.middleware';

const router = express.Router();

// 获取训练服务列表 (公开)
router.get('/', getTrainingServiceList);

// 获取我的训练服务
router.get('/my', authenticate, getMyTrainings);

// 创建训练服务 (需要权限)
router.post('/', authenticate, upload.array('images', 5), validate([
  body('trainerName').trim().notEmpty().withMessage('训导师姓名不能为空'),
  body('description').trim().isLength({ min: 20 }).withMessage('请详细描述服务'),
  body('price').isNumeric().withMessage('请输入价格'),
  body('duration').isNumeric().withMessage('请输入时长 (小时)'),
  body('location').trim().notEmpty().withMessage('训练地点不能为空')
]), createTrainingService);

// 获取训练服务详情
router.get('/:id', getTrainingServiceById);

// 更新训练服务
router.put('/:id', authenticate, upload.array('images', 5), validate([
  body('trainerName').optional().trim().notEmpty(),
  body('description').optional().trim().isLength({ min: 20 }),
  body('price').optional().isNumeric(),
  body('duration').optional().isNumeric(),
  body('location').optional().trim().notEmpty()
]), updateTrainingService);

// 删除训练服务
router.delete('/:id', authenticate, deleteTrainingService);

// 报名训练
router.post('/:id/enroll', authenticate, validate([
  body('petId').notEmpty().withMessage('请选择宠物'),
  // 训练类型可选：唯一前端报名调用点（app/training/[id]/book/page.tsx → src/api/training.ts:121-127 的入参类型）
  // 从不携带该字段，控制器也不做必填守卫，且 15 个 model 里不存在 trainingType；写成必填会让报名全部 400。
  // 保留枚举校验：只要带了就必须是合法取值。
  body('trainingType').optional().isIn(['basic', 'advanced', 'behavior', 'agility']).withMessage('训练类型无效'),
  body('startDate').notEmpty().withMessage('请选择开始日期'),
  body('specialNeeds').optional().trim().isLength({ max: 300 })
]), enrollTraining);

// 取消报名
router.put('/:id/cancel', authenticate, validate([
  body('enrollmentId').notEmpty().withMessage('报名 ID 不能为空'),
  body('reason').optional().trim().isLength({ max: 200 })
]), cancelEnrollment);

// 更新训练进度
router.put('/:id/progress', authenticate, validate([
  // 控制器只读 sessionNotes / trainerNotes 且都可选（training.controller.ts:269-270）；
  // 原声明的 enrollmentId/stage/progress 在全部控制器里都无人读取（仅 cancelEnrollment 读 enrollmentId），
  // 接上后每一次合法请求都会 400。长度上限沿用原 notes 的 500。
  body('sessionNotes').optional().trim().isLength({ max: 500 }).withMessage('课时记录不能超过 500 个字符'),
  body('trainerNotes').optional().trim().isLength({ max: 500 }).withMessage('教练备注不能超过 500 个字符')
]), updateTrainingProgress);

// 获取训练计划
router.get('/:id/plan/:enrollmentId', authenticate, getTrainingPlan);

export default router;
