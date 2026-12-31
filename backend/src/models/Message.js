const { Model, DataTypes } = require("sequelize");

class Message extends Model {
  static setup(sequelize, userIdType) {
    this.init(
      {
        id: {
          type: DataTypes.INTEGER,
          primaryKey: true,
          autoIncrement: true,
        },

        senderId: {
          type: userIdType,
          allowNull: false,
          unique: "sender_request",
        },

        recipientId: {
          type: userIdType,
          allowNull: false,
        },

        text: {
          type: DataTypes.TEXT,
          allowNull: false,
        },

        media: {
          type: DataTypes.JSON,
          allowNull: true,
        },

        clientId: {
          type: DataTypes.UUID,
          allowNull: false,
          unique: "sender_request",
        },
      },
      {
        sequelize,
        tableName: "messages",
        indexes: [
  {
    name: "dm_archive_age",
    fields: ["createdAt", "id"],
  },
],
        charset: "utf8mb4",
        updatedAt: false,
      }
    );
  }
}

module.exports = Message;