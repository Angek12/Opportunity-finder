import { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { ok } from '../../utils/apiResponse';
import * as service from './eligibility.service';

export const checkEligibility = catchAsync(async (req: Request, res: Response) => {
  const result = await service.checkEligibility(req.user!.id, req.params.opportunityId);
  return ok(res, result);
});
