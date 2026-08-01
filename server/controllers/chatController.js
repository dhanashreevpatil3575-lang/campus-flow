const db = require('../config/database');
const aiService = require('../services/aiService');

const sendMessage = async (req, res, next) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message content cannot be empty' });
    }

    const userId = req.user.id;
    let conversation = await db.get('SELECT id FROM conversations WHERE user_id = ?', [userId]);

    if (!conversation) {
      const convId = 'conv_' + userId + '_' + Date.now();
      await db.run(
        `INSERT INTO conversations (id, user_id, title) VALUES (?, ?, ?)`,
        [convId, userId, 'CampusFlow Assistance']
      );
      conversation = { id: convId };
    }

    // Save user message
    await db.run(
      `INSERT INTO messages (conversation_id, sender, content) VALUES (?, ?, ?)`,
      [conversation.id, 'user', message.trim()]
    );

    // Fetch conversation context
    const recentMessages = await db.all(
      `SELECT sender, content FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 6`,
      [conversation.id]
    );

    // Context in chronological order
    const chatHistory = recentMessages.reverse();

    // Call AI Service
    const botReply = await aiService.generateResponse(message.trim(), chatHistory);

    // Save bot reply
    await db.run(
      `INSERT INTO messages (conversation_id, sender, content) VALUES (?, ?, ?)`,
      [conversation.id, 'bot', botReply]
    );

    res.json({
      success: true,
      userMessage: message.trim(),
      botMessage: botReply
    });
  } catch (err) {
    next(err);
  }
};

const getHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const conversation = await db.get('SELECT id FROM conversations WHERE user_id = ?', [userId]);

    if (!conversation) {
      return res.json({ success: true, messages: [] });
    }

    const messages = await db.all(
      `SELECT id, sender, content, created_at FROM messages WHERE conversation_id = ? ORDER BY id ASC`,
      [conversation.id]
    );

    res.json({ success: true, messages });
  } catch (err) {
    next(err);
  }
};

const clearHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const conversation = await db.get('SELECT id FROM conversations WHERE user_id = ?', [userId]);

    if (conversation) {
      await db.run(`DELETE FROM messages WHERE conversation_id = ?`, [conversation.id]);
      await db.run(`DELETE FROM conversations WHERE id = ?`, [conversation.id]);
    }

    res.json({ success: true, message: 'Chat history cleared' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  sendMessage,
  getHistory,
  clearHistory
};
