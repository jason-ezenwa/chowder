module.exports = {
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async up(db) {
    // The Orders tab: a user's orders, newest first.
    await db
      .collection('orders')
      .createIndex({ user: 1, placedAt: -1 }, { name: 'user_1_placedAt_-1' });

    // One Chowder order per Chowdeck order, however often a save is retried.
    await db
      .collection('orders')
      .createIndex(
        { chowdeckOrderId: 1 },
        { unique: true, name: 'chowdeckOrderId_1' },
      );

    // Quotes are only needed while the card is on screen; a week covers any
    // chat left open.
    await db
      .collection('quotes')
      .createIndex(
        { createdAt: 1 },
        { expireAfterSeconds: 7 * 24 * 60 * 60, name: 'createdAt_ttl' },
      );
  },

  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async down(db) {
    await db.collection('orders').dropIndex('user_1_placedAt_-1');
    await db.collection('orders').dropIndex('chowdeckOrderId_1');
    await db.collection('quotes').dropIndex('createdAt_ttl');
  },
};
