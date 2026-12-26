import * as service from '../services/goalService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getGoals = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Danh sách mục tiêu', { goals: await service.getGoals(req.userId) }));
export const getGoal = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Chi tiết mục tiêu', { goal: await service.getGoal(req.userId, req.params.id) }));
export const createGoal = asyncHandler(async (req, res) => sendSuccess(res, 201, 'Đã tạo mục tiêu', { goal: await service.createGoal(req.userId, req.body) }));
export const updateGoal = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Đã cập nhật mục tiêu', { goal: await service.updateGoal(req.userId, req.params.id, req.body) }));
export const deleteGoal = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Đã xóa mục tiêu', await service.deleteGoal(req.userId, req.params.id)));

export const addFunds = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Đã thêm tiền vào mục tiêu thành công', { goal: await service.addFunds(req.userId, req.params.id, req.body) }));

export const undoLastFund = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Đã hoàn tác khoản đóng góp.', { goal: await service.undoLastFund(req.userId, req.params.id, req.body.fundingId) }));
