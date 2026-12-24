import { Request, Response } from 'express';
import User from '../models/User.model';
import { AuthRequest } from '../middleware/auth.middleware';

// 对外公开的用户资料字段白名单：真实姓名、身份证号及正反面照、手机号、邮箱、住址、生日、
// 精确定位、好友申请与私聊记录一律不对外返回；User.model 以后新增字段默认不公开。
const PUBLIC_PROFILE_FIELDS = 'username avatar bio realNameVerified petCount createdAt';

// 获取用户列表
export const getUsers = async (req: Request, res: Response) => {
  try {
    const users = await User.find()
      .select(PUBLIC_PROFILE_FIELDS)
      .limit(50);

    res.json({
      success: true,
      data: users
    });
  } catch (error: any) {
    console.error('获取用户列表错误:', error);
    res.status(500).json({
      success: false,
      message: '获取用户列表失败',
      error: error.message
    });
  }
};

// 获取当前登录用户资料
export const getCurrentUserProfile = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: '未认证'
      });
    }

    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error: any) {
    console.error('获取当前用户资料错误:', error);
    res.status(500).json({
      success: false,
      message: '获取当前用户资料失败',
      error: error.message
    });
  }
};

// 获取用户资料
export const getUserProfile = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id).select(PUBLIC_PROFILE_FIELDS);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error: any) {
    console.error('获取用户资料错误:', error);
    res.status(500).json({
      success: false,
      message: '获取用户资料失败',
      error: error.message
    });
  }
};

// 更新用户资料
export const updateUserProfile = async (req: AuthRequest, res: Response) => {
  try {
    const { username, phone, bio, avatar } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user!.userId,
      { username, phone, bio, avatar },
      { new: true, select: '-password' }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      message: '资料更新成功',
      data: user
    });
  } catch (error: any) {
    console.error('更新资料错误:', error);
    res.status(500).json({
      success: false,
      message: '更新资料失败',
      error: error.message
    });
  }
};

// 获取用户统计
export const getUserStats = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // 这里需要聚合查询相关数据
    const stats = {
      petsCount: 0,
      postsCount: 0,
      adoptionApplicationsCount: 0,
      lostPetReportsCount: 0
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error: any) {
    console.error('获取用户统计错误:', error);
    res.status(500).json({
      success: false,
      message: '获取用户统计失败',
      error: error.message
    });
  }
};
