import { Request, Response, NextFunction } from 'express';
import { Logger } from '../../logging';

export function errorHandler(logger: Logger) {
  return (error: Error, req: Request, res: Response, _next: NextFunction) => {
    logger.error('Request error', {
      error: error.message,
      stack: error.stack,
      path: req.path,
      method: req.method,
    });

    // Determinar código de estado basado en el tipo de error
    let statusCode = 500;
    let message = 'Internal server error';

    if (error.message.includes('not found')) {
      statusCode = 404;
      message = error.message;
    } else if (error.message.includes('required') || error.message.includes('Invalid')) {
      statusCode = 400;
      message = error.message;
    } else if (error.message.includes('already exists')) {
      statusCode = 409;
      message = error.message;
    }

    res.status(statusCode).json({
      success: false,
      error: message,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
    });
  };
}

export function requestLogger(logger: Logger) {
  return (req: Request, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      logger.info('HTTP Request', {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs: duration,
      });
    });

    next();
  };
}
