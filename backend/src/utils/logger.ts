import { Logging } from '@google-cloud/logging';
import { config } from '../config/index.js';

// Cloud Logging 클라이언트 초기화
let cloudLoggingClient: Logging | null = null;

// 로컬 개발 환경이 아닌 경우에만 Cloud Logging 활성화
if (config.gcp.projectId) {
  try {
    cloudLoggingClient = new Logging({
      projectId: config.gcp.projectId,
    });
    console.log(
      '[Logger] Cloud Logging initialized for project:',
      config.gcp.projectId
    );
  } catch (error) {
    console.error('[Logger] Failed to initialize Cloud Logging:', error);
  }
}

const log = cloudLoggingClient?.log(config.gcp.logName);

// 로그 레벨 타입
type LogLevel = 'DEBUG' | 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';

// 로그 메타데이터 인터페이스
interface LogMetadata {
  userId?: string;
  organizationId?: string;
  requestId?: string;
  path?: string;
  method?: string;
  statusCode?: number;
  duration?: number;
  [key: string]: any;
}

/**
 * 구조화된 로그를 Cloud Logging과 콘솔에 기록
 */
async function writeLog(
  severity: LogLevel,
  message: string,
  metadata?: LogMetadata,
  error?: Error
): Promise<void> {
  const timestamp = new Date().toISOString();

  // 콘솔 출력 (로컬 개발용)
  const consoleMessage = `[${timestamp}] [${severity}] ${message}`;
  const consoleData = {
    ...metadata,
    ...(error && {
      error: {
        message: error.message,
        stack: error.stack,
        name: error.name,
      },
    }),
  };

  switch (severity) {
    case 'DEBUG':
    case 'INFO':
      console.log(
        consoleMessage,
        Object.keys(consoleData).length > 0 ? consoleData : ''
      );
      break;
    case 'WARNING':
      console.warn(
        consoleMessage,
        Object.keys(consoleData).length > 0 ? consoleData : ''
      );
      break;
    case 'ERROR':
    case 'CRITICAL':
      console.error(
        consoleMessage,
        Object.keys(consoleData).length > 0 ? consoleData : ''
      );
      break;
  }

  // Cloud Logging에 전송 (프로덕션/개발 환경)
  if (cloudLoggingClient && log) {
    try {
      const entry = log.entry(
        {
          severity,
          resource: {
            type: 'global',
          },
        },
        {
          message,
          timestamp,
          ...metadata,
          ...(error && {
            error: {
              message: error.message,
              stack: error.stack,
              name: error.name,
            },
          }),
        }
      );

      await log.write(entry);
    } catch (cloudError) {
      // Cloud Logging 실패 시 콘솔에만 기록
      console.error('[Logger] Failed to write to Cloud Logging:', cloudError);
    }
  }
}

/**
 * Logger 객체
 */
const logger = {
  /**
   * DEBUG 레벨 로그
   */
  debug: (message: string, metadata?: LogMetadata) => {
    return writeLog('DEBUG', message, metadata);
  },

  /**
   * INFO 레벨 로그
   */
  info: (message: string, metadata?: LogMetadata) => {
    return writeLog('INFO', message, metadata);
  },

  /**
   * WARNING 레벨 로그
   */
  warn: (message: string, metadata?: LogMetadata) => {
    return writeLog('WARNING', message, metadata);
  },

  /**
   * ERROR 레벨 로그
   */
  error: (message: string, metadata?: LogMetadata, error?: Error) => {
    return writeLog('ERROR', message, metadata, error);
  },

  /**
   * CRITICAL 레벨 로그 (심각한 시스템 오류)
   */
  critical: (message: string, metadata?: LogMetadata, error?: Error) => {
    return writeLog('CRITICAL', message, metadata, error);
  },

  /**
   * HTTP 요청 로그
   */
  request: (
    method: string,
    path: string,
    statusCode: number,
    duration: number,
    metadata?: LogMetadata
  ) => {
    const message = `${method} ${path} ${statusCode} ${duration}ms`;
    return writeLog('INFO', message, {
      ...metadata,
      method,
      path,
      statusCode,
      duration,
      type: 'http_request',
    });
  },
};

export default logger;
export type { LogMetadata };
