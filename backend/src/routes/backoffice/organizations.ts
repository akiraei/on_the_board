import { Router, Request } from 'express';
import type { User } from '@ontheboard/types/models';
import { pool } from '../../db/index';
import logger from '../../utils/logger.js';

const router = Router();

/**
 * GET /api/backoffice/organizations
 * Get all organizations (STAFF only)
 */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id,
        name,
        slug,
        created_at,
        updated_at
      FROM organizations
      ORDER BY created_at DESC
    `);

    res.json({ organizations: result.rows });
  } catch (error) {
    const user = (req as Request & { user: User }).user;
    logger.error(
      'Get organizations error',
      { userId: user?.id, path: req.path, method: req.method },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get organizations' });
  }
});

/**
 * POST /api/backoffice/organizations
 * Create new organization (STAFF only)
 */
router.post('/', async (req, res) => {
  try {
    const { name, slug } = req.body;

    if (!name || !slug) {
      return res.status(400).json({ error: 'Name and slug are required' });
    }

    // Check if slug already exists
    const existingResult = await pool.query(
      'SELECT id FROM organizations WHERE slug = $1',
      [slug]
    );

    if (existingResult.rows.length > 0) {
      return res
        .status(409)
        .json({ error: 'Organization slug already exists' });
    }

    const result = await pool.query(
      `INSERT INTO organizations (name, slug, created_at, updated_at)
       VALUES ($1, $2, NOW(), NOW())
       RETURNING *`,
      [name, slug]
    );

    res.status(201).json({ organization: result.rows[0] });
  } catch (error) {
    const user = (req as Request & { user: User }).user;
    logger.error(
      'Create organization error',
      { userId: user?.id, path: req.path, method: req.method },
      error as Error
    );
    res.status(500).json({ error: 'Failed to create organization' });
  }
});

/**
 * GET /api/backoffice/organizations/:organizationId
 * Get organization by ID (STAFF only)
 */
router.get('/:organizationId', async (req, res) => {
  try {
    const { organizationId } = req.params;

    const result = await pool.query(
      `SELECT id, name, slug, created_at, updated_at
       FROM organizations WHERE id = $1`,
      [organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    res.json({ organization: result.rows[0] });
  } catch (error) {
    const user = (req as unknown as Request & { user: User }).user;
    logger.error(
      'Get organization error',
      {
        userId: user?.id,
        organizationId: req.params.organizationId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get organization' });
  }
});

/**
 * PATCH /api/backoffice/organizations/:organizationId
 * Update organization (STAFF only)
 */
router.patch('/:organizationId', async (req, res) => {
  try {
    const { organizationId } = req.params;
    const { name, slug } = req.body;

    if (!name && !slug) {
      return res.status(400).json({ error: 'At least one field is required' });
    }

    // Check if organization exists
    const existingResult = await pool.query(
      'SELECT id FROM organizations WHERE id = $1',
      [organizationId]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    // Build update query
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (name) {
      updates.push(`name = $${paramIndex++}`);
      values.push(name);
    }

    if (slug) {
      updates.push(`slug = $${paramIndex++}`);
      values.push(slug);
    }

    updates.push(`updated_at = NOW()`);
    values.push(organizationId);

    const result = await pool.query(
      `UPDATE organizations SET ${updates.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING *`,
      values
    );

    res.json({ organization: result.rows[0] });
  } catch (error) {
    const user = (req as unknown as Request & { user: User }).user;
    logger.error(
      'Update organization error',
      {
        userId: user?.id,
        organizationId: req.params.organizationId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to update organization' });
  }
});

/**
 * DELETE /api/backoffice/organizations/:organizationId
 * Delete organization (STAFF only)
 */
router.delete('/:organizationId', async (req, res) => {
  try {
    const { organizationId } = req.params;

    const result = await pool.query(
      'DELETE FROM organizations WHERE id = $1 RETURNING *',
      [organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    res.json({ success: true, message: 'Organization deleted' });
  } catch (error) {
    const user = (req as unknown as Request & { user: User }).user;
    logger.error(
      'Delete organization error',
      {
        userId: user?.id,
        organizationId: req.params.organizationId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to delete organization' });
  }
});

export default router;
