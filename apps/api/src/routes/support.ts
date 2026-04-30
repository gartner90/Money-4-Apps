import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const prisma = new PrismaClient();

// Create ticket
router.post(
  '/',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const { subject, body } = req.body;
    if (!subject || !body) return res.status(400).json({ message: 'Subject and body are required' });

    const user = await prisma.user.findUnique({
      where: { id: BigInt(req.userId!) },
      select: { email: true },
    });

    const ticket = await prisma.supportTicket.create({
      data: {
        userId: BigInt(req.userId!),
        email: user!.email,
        subject,
        body,
        status: 'open',
      },
    });

    res.status(201).json({ ...ticket, id: ticket.id.toString(), userId: ticket.userId?.toString() });
  })
);

// List my tickets
router.get(
  '/',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: BigInt(req.userId!) },
      orderBy: { createdAt: 'desc' },
    });

    const result = await Promise.all(
      tickets.map(async (t) => {
        const replyCount = await prisma.$queryRaw<[{ count: bigint }]>`
          SELECT COUNT(*) as count FROM SupportTicketReply WHERE ticketId = ${t.id}
        `;
        return {
          ...t,
          id: t.id.toString(),
          userId: t.userId?.toString(),
          replyCount: Number(replyCount[0].count),
        };
      })
    );

    res.json(result);
  })
);

// View ticket + replies
router.get(
  '/:id',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const ticketId = BigInt(req.params.id);
    const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });

    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    if (ticket.userId !== BigInt(req.userId!))
      return res.status(403).json({ message: 'Forbidden' });

    const replies = await prisma.$queryRaw<any[]>`
      SELECT r.id, r.ticketId, r.isAdmin, r.body, r.createdAt, u.fullName as authorName
      FROM SupportTicketReply r
      LEFT JOIN User u ON r.userId = u.id
      WHERE r.ticketId = ${ticketId}
      ORDER BY r.createdAt ASC
    `;

    res.json({
      ...ticket,
      id: ticket.id.toString(),
      userId: ticket.userId?.toString(),
      replies: replies.map((r) => ({ ...r, id: r.id.toString(), ticketId: r.ticketId.toString() })),
    });
  })
);

// User reply
router.post(
  '/:id/reply',
  authMiddleware,
  asyncHandler(async (req, res) => {
    const ticketId = BigInt(req.params.id);
    const { body } = req.body;
    if (!body) return res.status(400).json({ message: 'Body is required' });

    const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    if (ticket.userId !== BigInt(req.userId!)) return res.status(403).json({ message: 'Forbidden' });
    if (ticket.status === 'closed') return res.status(422).json({ message: 'Ticket is closed' });

    await prisma.$executeRaw`
      INSERT INTO SupportTicketReply (ticketId, userId, isAdmin, body)
      VALUES (${ticketId}, ${BigInt(req.userId!)}, false, ${body})
    `;

    await prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status: 'open' },
    });

    res.status(201).json({ message: 'Reply sent' });
  })
);

export default router;
