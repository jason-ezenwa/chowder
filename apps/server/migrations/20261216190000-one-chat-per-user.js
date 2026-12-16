module.exports = {
  // One chat per user: earlier sessions go with their messages and notes
  // (production has none).
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async up(db) {
    await db
      .collection('agent-sessions')
      .dropIndex('user_1_archivedAt_1_createdAt_-1');

    await db.collection('agent-sessions').dropIndex('user_1_createdAt_-1');

    await db.collection('agent-sessions').deleteMany({});
    await db.collection('messages').deleteMany({});
    await db.collection('notes').deleteMany({});

    // One chat per user.
    await db
      .collection('agent-sessions')
      .createIndex({ user: 1 }, { unique: true, name: 'user_1' });

    // A chat's messages in stored order, ties broken on the id, so paging
    // and the latest compaction read from the index without sorting.
    await db.collection('messages').dropIndex('session_1_createdAt_1');

    await db
      .collection('messages')
      .createIndex(
        { session: 1, createdAt: 1, _id: 1 },
        { name: 'session_1_createdAt_1__id_1' },
      );
  },

  // Restores the old indexes only: the deleted sessions don't come back.
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async down(db) {
    await db.collection('messages').dropIndex('session_1_createdAt_1__id_1');

    await db
      .collection('messages')
      .createIndex(
        { session: 1, createdAt: 1 },
        { name: 'session_1_createdAt_1' },
      );

    await db.collection('agent-sessions').dropIndex('user_1');

    await db
      .collection('agent-sessions')
      .createIndex(
        { user: 1, archivedAt: 1, createdAt: -1 },
        { name: 'user_1_archivedAt_1_createdAt_-1' },
      );

    await db
      .collection('agent-sessions')
      .createIndex({ user: 1, createdAt: -1 }, { name: 'user_1_createdAt_-1' });
  },
};
