import { User } from '../models/User.js';
import { presenceManager } from '../services/presenceManager.js';

export const getUserPresence = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const presence = presenceManager.getUserPresence(userId);
    res.status(200).json({
      success: true,
      presence,
    });
  } catch (error) {
    next(error);
  }
};

export const updateStatus = async (req, res, next) => {
  try {
    const { status, customStatus } = req.body;
    const io = req.app.get('io');
    const updated = presenceManager.setStatus(req.user._id, status, customStatus, io);

    res.status(200).json({
      success: true,
      presence: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const searchUsers = async (req, res, next) => {
  try {
    const query = req.query.q || '';
    if (!query.trim()) {
      return res.status(200).json({ success: true, users: [] });
    }

    const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [{ username: regex }, { displayName: regex }],
    })
      .limit(20)
      .select('username displayName avatarUrl customStatus presenceStatus');

    const formatted = users.map(u => {
      const live = presenceManager.getUserPresence(u._id);
      return {
        ...u.toObject(),
        presenceStatus: live.status,
      };
    });

    res.status(200).json({
      success: true,
      users: formatted,
    });
  } catch (error) {
    next(error);
  }
};
