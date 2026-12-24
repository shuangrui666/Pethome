import express from 'express';
import { body } from 'express-validator';
import {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
  getMyPosts,
  addComment,
  deleteComment,
  likePost,
  unlikePost,
  searchPosts,
  toggleFavorite
} from '../controllers/post.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { upload } from '../middleware/upload.middleware';

const router = express.Router();

// 获取帖子列表 (公开)
router.get('/', getPosts);

// 获取热门帖子
router.get('/popular', getPosts);

// 搜索帖子
router.get('/search', searchPosts);

// 获取我的帖子
router.get('/my', authenticate, getMyPosts);

// 获取我的收藏
router.get('/my-favorites', authenticate, (req, res) => {
  // TODO: 实现获取收藏帖子列表
  res.json({
    success: true,
    data: [],
    pagination: { page: 1, limit: 20, total: 0 }
  });
});

// 收藏/取消收藏帖子
router.post('/:id/favorite', authenticate, toggleFavorite);

// 分类取值必须与 Post.model.ts 的 schema enum 一致，否则合法分类会被写坏的取值集合挡掉/放行
const POST_CATEGORIES = ['feeding', 'training', 'health', 'behavior', 'product', 'story'];

// 发帖与改帖都挂 upload.array('images', 9)，multipart 的文本字段只能是字符串；
// 前端发的是 JSON.stringify(标签数组)（app/community/create/page.tsx:80），JSON 请求才可能是真数组，两种形态都算合法。
const isValidTags = (value: unknown): boolean => {
  let list: unknown = value;
  if (typeof value === 'string') {
    try {
      list = JSON.parse(value);
    } catch {
      return false;
    }
  }
  return Array.isArray(list) && list.every((tag) => typeof tag === 'string');
};

// 创建帖子
router.post('/', authenticate, upload.array('images', 9), validate([
  body('title').trim().isLength({ min: 5, max: 100 }).withMessage('标题 5-100 个字符'),
  body('content').trim().isLength({ min: 20 }).withMessage('内容至少 20 个字符'),
  body('category').isIn(POST_CATEGORIES).withMessage('分类无效'),
  body('tags').optional().custom(isValidTags).withMessage('标签格式无效')
]), createPost);

// 获取帖子详情
router.get('/:id', getPostById);

// 更新帖子
router.put('/:id', authenticate, upload.array('images', 9), validate([
  body('title').optional().trim().isLength({ min: 5, max: 100 }),
  body('content').optional().trim().isLength({ min: 20 }),
  body('category').optional().isIn(POST_CATEGORIES),
  body('tags').optional().custom(isValidTags).withMessage('标签格式无效')
]), updatePost);

// 删除帖子
router.delete('/:id', authenticate, deletePost);

// 添加评论
router.post('/:id/comments', authenticate, validate([
  body('content').trim().isLength({ min: 1, max: 500 }).withMessage('评论内容 1-500 个字符'),
  body('parentCommentId').optional().notEmpty()
]), addComment);

// 删除评论
router.delete('/:id/comments/:commentId', authenticate, deleteComment);

// 点赞
router.post('/:id/like', authenticate, likePost);

// 取消点赞
router.delete('/:id/like', authenticate, unlikePost);

export default router;
