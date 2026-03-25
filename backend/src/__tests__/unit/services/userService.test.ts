import { describe, it, expect, beforeEach } from '@jest/globals';
import { pool } from '../../../db/index.js';
import * as userService from '../../../services/userService.js';
import { UserRole } from '@ontheboard/types/constants';
import '../../helpers/setup.js';

describe('UserService - Multi-Tenant', () => {
  let orgAId: string;
  let orgBId: string;
  let staffUser: any;
  let managerA: any;
  let managerB: any;

  beforeEach(async () => {
    // Create organizations
    const orgAResult = await pool.query(
      `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
      ['Test Org A', 'orga.test.com']
    );
    orgAId = orgAResult.rows[0].id;

    const orgBResult = await pool.query(
      `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
      ['Test Org B', 'orgb.test.com']
    );
    orgBId = orgBResult.rows[0].id;

    // Create STAFF user (no organization)
    staffUser = await userService.createUser({
      email: 'staff@ontheboard.com',
      name: 'Staff User',
      googleId: 'google-staff-1',
      role: UserRole.STAFF,
    });

    // Create MANAGER for Org A
    managerA = await userService.createUser({
      email: 'manager@orga.test.com',
      name: 'Manager A',
      googleId: 'google-manager-a',
      role: UserRole.MANAGER,
      organizationId: orgAId,
    });

    // Create MANAGER for Org B
    managerB = await userService.createUser({
      email: 'manager@orgb.test.com',
      name: 'Manager B',
      googleId: 'google-manager-b',
      role: UserRole.MANAGER,
      organizationId: orgBId,
    });
  });

  describe('createUser', () => {
    it('should create STAFF user without organization', async () => {
      const user = await userService.createUser({
        email: 'newstaff@ontheboard.com',
        name: 'New Staff',
        googleId: 'google-staff-2',
        role: UserRole.STAFF,
      });

      expect(user.id).toBeDefined();
      expect(user.email).toBe('newstaff@ontheboard.com');
      expect(user.role).toBe(UserRole.STAFF);
      expect(user.organization_id).toBeNull();
    });

    it('should create MANAGER with organization', async () => {
      const user = await userService.createUser({
        email: 'manager2@orga.test.com',
        name: 'Manager A2',
        googleId: 'google-manager-a-2',
        role: UserRole.MANAGER,
        organizationId: orgAId,
      });

      expect(user.organization_id).toBe(orgAId);
      expect(user.role).toBe(UserRole.MANAGER);
    });

    it('should create USER with organization', async () => {
      const user = await userService.createUser({
        email: 'user@orga.test.com',
        name: 'User A1',
        googleId: 'google-user-a-1',
        role: UserRole.USER,
        organizationId: orgAId,
      });

      expect(user.organization_id).toBe(orgAId);
      expect(user.role).toBe(UserRole.USER);
    });

    it('should throw error if MANAGER created without organization', async () => {
      await expect(
        userService.createUser({
          email: 'bad@test.com',
          name: 'Bad Manager',
          googleId: 'google-bad',
          role: UserRole.MANAGER,
          // No organizationId
        })
      ).rejects.toThrow();
    });
  });

  describe('findById', () => {
    it('should find user by id', async () => {
      const found = await userService.findById(managerA.id);

      expect(found).toBeDefined();
      expect(found?.id).toBe(managerA.id);
      expect(found?.organization_id).toBe(orgAId);
    });

    it('should return null for non-existent user', async () => {
      const found = await userService.findById(
        '00000000-0000-0000-0000-000000000000'
      );
      expect(found).toBeNull();
    });
  });

  describe('findByGoogleId', () => {
    it('should find user by Google ID', async () => {
      const found = await userService.findByGoogleId('google-manager-a');

      expect(found).toBeDefined();
      expect(found?.id).toBe(managerA.id);
    });
  });

  describe('getAllUsers', () => {
    it('should return all users across organizations for STAFF', async () => {
      // Create more users
      await userService.createUser({
        email: 'user1@orga.test.com',
        name: 'User A1',
        googleId: 'google-user-a-1',
        role: UserRole.USER,
        organizationId: orgAId,
      });

      await userService.createUser({
        email: 'user1@orgb.test.com',
        name: 'User B1',
        googleId: 'google-user-b-1',
        role: UserRole.USER,
        organizationId: orgBId,
      });

      // STAFF can see all users
      const result = await userService.getAllUsers();

      expect(result.users.length).toBeGreaterThanOrEqual(5); // 1 staff + 2 managers + 2 users
    });
  });

  describe('getUsersByOrganization', () => {
    beforeEach(async () => {
      // Add users to both orgs
      await userService.createUser({
        email: 'user1@orga.test.com',
        name: 'User A1',
        googleId: 'google-user-a-1',
        role: UserRole.USER,
        organizationId: orgAId,
      });

      await userService.createUser({
        email: 'user2@orga.test.com',
        name: 'User A2',
        googleId: 'google-user-a-2',
        role: UserRole.USER,
        organizationId: orgAId,
      });

      await userService.createUser({
        email: 'user1@orgb.test.com',
        name: 'User B1',
        googleId: 'google-user-b-1',
        role: UserRole.USER,
        organizationId: orgBId,
      });
    });

    it('should return only users from Organization A', async () => {
      const users = await userService.getUsersByOrganization(orgAId);

      expect(users.length).toBe(3); // 1 manager + 2 users
      expect(users.every((u) => u.organization_id === orgAId)).toBe(true);
    });

    it('should return only users from Organization B', async () => {
      const users = await userService.getUsersByOrganization(orgBId);

      expect(users.length).toBe(2); // 1 manager + 1 user
      expect(users.every((u) => u.organization_id === orgBId)).toBe(true);
    });

    it('should not include STAFF users in organization results', async () => {
      const users = await userService.getUsersByOrganization(orgAId);

      expect(users.find((u) => u.role === UserRole.STAFF)).toBeUndefined();
    });
  });

  describe('updateUser', () => {
    it('should update user role', async () => {
      const updated = await userService.updateUser(managerA.id, {
        role: UserRole.USER,
      });

      expect(updated).toBeDefined();
      expect(updated!.role).toBe(UserRole.USER);
    });

    it('should update user organization', async () => {
      const updated = await userService.updateUser(managerA.id, {
        organizationId: orgBId,
      });

      expect(updated).toBeDefined();
      expect(updated!.organization_id).toBe(orgBId);
    });

    it('should preserve unchanged fields', async () => {
      const originalEmail = managerA.email;

      const updated = await userService.updateUser(managerA.id, {
        name: 'New Name',
      });

      expect(updated).toBeDefined();
      expect(updated!.name).toBe('New Name');
      expect(updated!.email).toBe(originalEmail);
    });
  });

  describe('deleteUser', () => {
    it('should delete user successfully', async () => {
      await userService.deleteUser(managerA.id);

      const found = await userService.findById(managerA.id);
      expect(found).toBeNull();
    });
  });

  describe('Invitations - Multi-Tenant', () => {
    describe('createInvitation', () => {
      it('should create invitation with organization_id', async () => {
        const invitation = await userService.createInvitation({
          email: 'newuser@orga.test.com',
          role: UserRole.USER,
          organizationId: orgAId,
          invitedBy: managerA.id,
        });

        expect(invitation.email).toBe('newuser@orga.test.com');
        expect(invitation.organization_id).toBe(orgAId);
        expect(invitation.status).toBe('PENDING');
        expect(invitation.invited_by).toBe(managerA.id);
      });

      it('should create STAFF invitation without organization', async () => {
        const invitation = await userService.createInvitation({
          email: 'newstaff@ontheboard.com',
          role: UserRole.STAFF,
          invitedBy: staffUser.id,
        });

        expect(invitation.organization_id).toBeNull();
        expect(invitation.role).toBe(UserRole.STAFF);
      });

      it('should throw error if MANAGER invitation without organization', async () => {
        await expect(
          userService.createInvitation({
            email: 'bad@test.com',
            role: UserRole.MANAGER,
            invitedBy: staffUser.id,
            // No organizationId
          })
        ).rejects.toThrow();
      });
    });

    describe('getInvitationsByOrganization', () => {
      beforeEach(async () => {
        await userService.createInvitation({
          email: 'invite1@orga.test.com',
          role: UserRole.USER,
          organizationId: orgAId,
          invitedBy: managerA.id,
        });

        await userService.createInvitation({
          email: 'invite2@orga.test.com',
          role: UserRole.USER,
          organizationId: orgAId,
          invitedBy: managerA.id,
        });

        await userService.createInvitation({
          email: 'invite1@orgb.test.com',
          role: UserRole.USER,
          organizationId: orgBId,
          invitedBy: managerB.id,
        });
      });

      it('should return only invitations for Organization A', async () => {
        const invitations =
          await userService.getInvitationsByOrganization(orgAId);

        expect(invitations.length).toBe(2);
        expect(invitations.every((i) => i.organization_id === orgAId)).toBe(
          true
        );
      });

      it('should return only invitations for Organization B', async () => {
        const invitations =
          await userService.getInvitationsByOrganization(orgBId);

        expect(invitations.length).toBe(1);
        expect(invitations[0].organization_id).toBe(orgBId);
      });
    });
  });
});
