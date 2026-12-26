import express from 'express';
import { verifySepay } from '../middleware/sepayWebhook.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { receiveWebhook } from '../services/bankService.js';
const router = express.Router();
router.post('/:id', express.raw({type:'application/json', limit:'64kb'}), verifySepay, asyncHandler(async (req, res) => {
  const duplicate = await receiveWebhook(req.params.id, req.sepayPayload);
  res.json({success:true, data:{duplicate}});
}));
export default router;
