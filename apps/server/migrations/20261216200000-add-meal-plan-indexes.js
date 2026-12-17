module.exports = {
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async up(db) {
    // One current meal plan per user.
    await db
      .collection('meal-plans')
      .createIndex({ user: 1 }, { unique: true, name: 'user_1' });
  },

  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async down(db) {
    await db.collection('meal-plans').dropIndex('user_1');
  },
};
