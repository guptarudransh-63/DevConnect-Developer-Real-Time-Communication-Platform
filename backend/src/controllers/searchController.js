import { searchMessages } from '../services/searchService.js';

export const search = async (req, res, next) => {
  try {
    const { q, channelId, serverId, senderId, dateFrom, dateTo, limit, page } = req.query;

    const data = await searchMessages({
      userId: req.user._id,
      query: q,
      channelId,
      serverId,
      senderId,
      dateFrom,
      dateTo,
      limit,
      page,
    });

    res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    next(error);
  }
};
