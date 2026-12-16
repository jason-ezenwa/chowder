module.exports = {
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async up(db) {
    // One profile per user, and the onboarding gate's lookup.
    await db
      .collection('profiles')
      .createIndex({ user: 1 }, { unique: true, name: 'user_1' });
  },

  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async down(db) {
    await db.collection('profiles').dropIndex('user_1');
  },
};
