import * as service from '../services/bankService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
export const listConnections = asyncHandler(async (req,res) => res.json({success:true,data:{connections:await service.list(req.userId)}}));
export const createConnection = asyncHandler(async (req,res) => { res.set('Cache-Control','no-store'); res.status(201).json({success:true,data:await service.create(req.userId,req.body)}); });
export const disconnect = asyncHandler(async (req,res) => { await service.disconnect(req.userId,req.params.id); res.json({success:true}); });
export const listEvents = asyncHandler(async (req,res) => res.json({success:true,data:{events:await service.events(req.userId,req.params.id)}}));
export const review = asyncHandler(async (req,res) => res.json({success:true,data:{event:await service.review(req.userId,req.params.id,req.params.eventId,req.body.action,req.body.category)}}));
