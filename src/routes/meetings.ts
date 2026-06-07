import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';
import { validate } from '../middleware/validation';
import {
  createMeetingSchema,
  paginationSchema,
  meetingIdParamSchema,
} from '../validation/schemas';
import { createMeeting, listMeetings, getMeeting } from '../services/meetingService';
import { analyzeMeeting } from '../services/aiService';
import { sendSuccess } from '../utils/responseHelper';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/meetings:
 *   post:
 *     summary: Create a new meeting
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, participants, meetingDate, transcript]
 *             properties:
 *               title:
 *                 type: string
 *               participants:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: email
 *               meetingDate:
 *                 type: string
 *                 format: date-time
 *               transcript:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     timestamp:
 *                       type: string
 *                     speaker:
 *                       type: string
 *                     text:
 *                       type: string
 *     responses:
 *       201:
 *         description: Meeting created
 *       401:
 *         description: Unauthorized
 */
router.post(
  '/',
  validate(createMeetingSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const meeting = await createMeeting(req.user!.userId, req.body);
      sendSuccess(res, res.locals.traceId, meeting, 201);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/meetings:
 *   get:
 *     summary: List all meetings (paginated)
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: List of meetings
 */
router.get(
  '/',
  validate(paginationSchema, 'query'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const result = await listMeetings(req.user!.userId, page, limit);
      sendSuccess(res, res.locals.traceId, result);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/meetings/{id}:
 *   get:
 *     summary: Get a single meeting
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Meeting details
 *       404:
 *         description: Meeting not found
 */
router.get(
  '/:id',
  validate(meetingIdParamSchema, 'params'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const meeting = await getMeeting(req.params.id as string, req.user!.userId);
      sendSuccess(res, res.locals.traceId, meeting);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * @swagger
 * /api/meetings/{id}/analyze:
 *   post:
 *     summary: Analyze meeting transcript with AI (Groq)
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Analysis result with citations
 *       404:
 *         description: Meeting not found
 *       422:
 *         description: Citation validation failed
 */
router.post(
  '/:id/analyze',
  validate(meetingIdParamSchema, 'params'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const analysis = await analyzeMeeting(req.params.id as string, req.user!.userId);
      sendSuccess(res, res.locals.traceId, analysis);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
