import { z } from 'zod';
import { prisma } from '../../config/database';
import { NotFoundError } from '../../utils/AppError';

export const createDocumentItemSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  isRequired: z.boolean().default(true),
});

export const toggleChecklistSchema = z.object({
  isCompleted: z.boolean(),
  notes: z.string().max(1000).optional(),
});

export async function addDocumentItem(opportunityId: string, input: z.infer<typeof createDocumentItemSchema>) {
  const opportunity = await prisma.opportunity.findUnique({ where: { id: opportunityId } });
  if (!opportunity) throw new NotFoundError('Opportunity not found');
  return prisma.opportunityDocumentItem.create({ data: { opportunityId, ...input } });
}

export async function removeDocumentItem(id: string) {
  const existing = await prisma.opportunityDocumentItem.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Document item not found');
  await prisma.opportunityDocumentItem.delete({ where: { id } });
}

export async function listDocumentItemsForStudent(userId: string, opportunityId: string) {
  const items = await prisma.opportunityDocumentItem.findMany({
    where: { opportunityId },
    include: {
      checklistEntries: { where: { userId } },
    },
  });

  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    isRequired: item.isRequired,
    isCompleted: item.checklistEntries[0]?.isCompleted ?? false,
    notes: item.checklistEntries[0]?.notes ?? null,
  }));
}

export async function toggleChecklistItem(
  userId: string,
  documentItemId: string,
  input: { isCompleted: boolean; notes?: string },
) {
  const documentItem = await prisma.opportunityDocumentItem.findUnique({ where: { id: documentItemId } });
  if (!documentItem) throw new NotFoundError('Document item not found');

  return prisma.studentDocumentChecklist.upsert({
    where: { userId_documentItemId: { userId, documentItemId } },
    update: { isCompleted: input.isCompleted, notes: input.notes },
    create: { userId, documentItemId, isCompleted: input.isCompleted, notes: input.notes },
  });
}
