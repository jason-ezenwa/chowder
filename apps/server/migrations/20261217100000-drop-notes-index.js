// Notes are gone, so their index goes too. A fresh database may have neither.
async function dropIndexIfPresent(collection, name) {
  try {
    await collection.dropIndex(name);
  } catch (error) {
    if (!['IndexNotFound', 'NamespaceNotFound'].includes(error.codeName)) {
      throw error;
    }
  }
}

module.exports = {
  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async up(db) {
    await dropIndexIfPresent(db.collection('notes'), 'session_1_createdAt_-1');
  },

  /**
   * @param db {import('mongodb').Db}
   * @returns {Promise<void>}
   */
  async down(db) {
    await db
      .collection('notes')
      .createIndex(
        { session: 1, createdAt: -1 },
        { name: 'session_1_createdAt_-1' },
      );
  },
};
