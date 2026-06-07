import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validation';
import {
  createActionItemSchema,
  updateActionItemStatusSchema,
  actionItemIdParamSchema,
  actionItemFilterSchema,
} from '../validation/schemas';
import {
  createActionItem,
  updateActionItemStatus,
  listActionItems,
  getOverdueActionItems,
} from '../services/actionItemService';
import { sendSuccess } from '../utils/responseHelper';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/action-items:
 *   post:
 *     summary: Create an action item manually
 *     tags: [Action Items]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [task, assignee, dueDate, meetingId]
 *             properties:
 *               task:
 *                 type: string
 *               assignee:
 *                 type: string
 *                 format: email
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *               meetingId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: Action item created
 */
router.post(
  '/',
  validate(createActionItemSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const item = await createActionItem(req.user!.userId, req.body);
      sendSuccess(res, res.locals.traceId, item, 201);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/action-items/overdue:
 *   get:
 *     summary: Get overdue action items
 *     tags: [Action Items]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Overdue action items
 */
router.get(
  '/overdue',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await getOverdueActionItems(req.user!.userId);
      sendSuccess(res, res.locals.traceId, { actionItems: items });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/action-items:
 *   get:
 *     summary: List action items with filters
 *     tags: [Action Items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, IN_PROGRESS, COMPLETED]
 *       - in: query
 *         name: assignee
 *         schema:
 *           type: string
 *           format: email
 *       - in: query
 *         name: meetingId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Filtered action items
 */
router.get(
  '/',
  validate(actionItemFilterSchema, 'query'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = req.query as unknown as {
        status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
        assignee?: string;
        meetingId?: string;
        page: number;
        limit: number;
      };
      const result = await listActionItems(req.user!.userId, filters);
      sendSuccess(res, res.locals.traceId, result);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/action-items/{id}/status:
 *   patch:
 *     summary: Update action item status
 *     tags: [Action Items]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, IN_PROGRESS, COMPLETED]
 *     responses:
 *       200:
 *         description: Status updated
 */
router.patch(
  '/:id/status',
  validate(actionItemIdParamSchema, 'params'),
  validate(updateActionItemStatusSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const item = await updateActionItemStatus(
        req.params.id as string,
        req.user!.userId,
        req.body.status
      );
      sendSuccess(res, res.locals.traceId, item);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
