import {
  describe,
  it,
  expect,
  beforeEach,
  jest,
  beforeAll,
} from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@ontheboard/types/constants';

// Mock modules before importing
const mockVerifyToken = jest.fn<any>();
const mockFindById = jest.fn<any>();

jest.unstable_mockModule('../../../utils/jwt.js', () => ({
  verifyToken: mockVerifyToken,
  generateToken: jest.fn(),
}));

jest.unstable_mockModule('../../../services/userService.js', () => ({
  findById: mockFindById,
  findByGoogleId: jest.fn(),
  createUser: jest.fn(),
  updateUser: jest.fn(),
  deleteUser: jest.fn(),
  getAllUsers: jest.fn(),
  getUsersByOrganization: jest.fn(),
}));

jest.unstable_mockModule('../../../utils/logger.js', () => ({
  default: {
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  },
}));

// Import after mocking
let authenticate: any;
let requireStaff: any;
let requireManager: any;
let organizationFilter: any;

beforeAll(async () => {
  const authModule = await import('../../../middleware/auth.js');
  authenticate = authModule.authenticate;
  requireStaff = authModule.requireStaff;
  requireManager = authModule.requireManager;
  organizationFilter = authModule.organizationFilter;
});

describe('Authentication Middleware', () => {
  let mockReq: Partial<any>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockReq = {
      headers: {},
    };
    mockRes = {
      status: jest.fn().mockReturnThis() as any,
      json: jest.fn().mockReturnThis() as any,
    };
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  describe('authenticate', () => {
    it('should reject requests without authorization header', async () => {
      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'No token provided',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject requests with invalid Bearer token format', async () => {
      mockReq.headers = { authorization: 'InvalidFormat token123' };

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject requests with invalid JWT token', async () => {
      mockReq.headers = { authorization: 'Bearer invalid.jwt.token' };
      mockVerifyToken.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Invalid token' });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject requests when user not found in database', async () => {
      mockReq.headers = { authorization: 'Bearer valid.jwt.token' };
      mockVerifyToken.mockReturnValue({
        userId: 'user-123',
        email: 'test@test.com',
        role: 'USER',
      });
      mockFindById.mockResolvedValue(null);

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'User not found' });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should attach user to request on valid token', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        role: UserRole.MANAGER,
        organization_id: 'org-123',
      };

      mockReq.headers = { authorization: 'Bearer valid.jwt.token' };
      mockVerifyToken.mockReturnValue({
        userId: 'user-123',
        email: 'test@example.com',
        role: 'MANAGER',
      });
      mockFindById.mockResolvedValue(mockUser as any);

      await authenticate(mockReq as Request, mockRes as Response, mockNext);

      expect((mockReq as any).user).toEqual(mockUser);
      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });
  });

  describe('requireStaff', () => {
    it('should reject requests without authenticated user', () => {
      mockReq.user = undefined;

      requireStaff(mockReq as any, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Unauthorized' });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject non-STAFF users', () => {
      mockReq.user = {
        id: 'user-123',
        role: UserRole.MANAGER,
      } as any;

      requireStaff(mockReq as any, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Forbidden: STAFF role required',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should allow STAFF users', () => {
      mockReq.user = {
        id: 'user-123',
        role: UserRole.STAFF,
      } as any;

      requireStaff(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });
  });

  describe('requireManager', () => {
    it('should reject non-MANAGER users', () => {
      mockReq.user = {
        id: 'user-123',
        role: UserRole.USER,
      } as any;

      requireManager(mockReq as any, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should allow MANAGER users', () => {
      mockReq.user = {
        id: 'user-123',
        role: UserRole.MANAGER,
      } as any;

      requireManager(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });
  });

  describe('organizationFilter', () => {
    it('should reject STAFF from app routes', () => {
      mockReq.user = {
        id: 'user-123',
        role: UserRole.STAFF,
      } as any;

      organizationFilter(mockReq as any, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'STAFF cannot access app routes',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should reject users without organization_id', () => {
      mockReq.user = {
        id: 'user-123',
        role: UserRole.MANAGER,
        organization_id: null,
      } as any;

      organizationFilter(mockReq as any, mockRes as Response, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'User does not belong to an organization',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should inject organization_id for MANAGER', () => {
      mockReq.user = {
        id: 'user-123',
        role: UserRole.MANAGER,
        organization_id: 'org-123',
      } as any;

      organizationFilter(mockReq as any, mockRes as Response, mockNext);

      expect(mockReq.organizationId).toBe('org-123');
      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should inject organization_id for USER', () => {
      mockReq.user = {
        id: 'user-456',
        role: UserRole.USER,
        organization_id: 'org-456',
      } as any;

      organizationFilter(mockReq as any, mockRes as Response, mockNext);

      expect(mockReq.organizationId).toBe('org-456');
      expect(mockNext).toHaveBeenCalled();
    });
  });
});
