module.exports = {
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async up(db) {
    // One Chowdeck connection per user.
    await db
      .collection('chowdeck-connections')
      .createIndex({ user: 1 }, { unique: true, name: 'user_1' });

    // The callback looks a pending sign-in up by its state.
    await db
      .collection('chowdeck-oauth-states')
      .createIndex({ state: 1 }, { unique: true, name: 'state_1' });

    // Pending sign-ins go once they expire.
    await db
      .collection('chowdeck-oauth-states')
      .createIndex(
        { expiresAt: 1 },
        { expireAfterSeconds: 0, name: 'expiresAt_1' },
      );
  },

  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async down(db) {
    await db.collection('chowdeck-connections').dropIndex('user_1');
    await db.collection('chowdeck-oauth-states').dropIndex('state_1');
    await db.collection('chowdeck-oauth-states').dropIndex('expiresAt_1');
  },
};
