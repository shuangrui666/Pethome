import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';

export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    await Promise.all(validations.map(validation => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    const extractedErrors = errors.array().map((err: any) => ({
      field: err.path,
      message: err.msg
    }));

    // 只打印字段名，绝不打印请求体的值：注册/登录等带校验的请求里含明文口令，
    // 个人资料类请求里含手机号、住址等个人隐私字段。
    console.warn(
      `[validate] ${req.method} ${req.originalUrl || req.path} 校验未通过字段: ` +
      extractedErrors.map(e => e.field).join(', ')
    );

    return res.status(400).json({
      success: false,
      message: '验证失败',
      errors: extractedErrors
    });
  };
};
