const { DataTypes } = require("sequelize");

const sequelize = require("../config/database");

const User = require("./User");

// Get the datatype of the User primary key

const userIdType = User.getAttributes().id.type;

// Define Message model

const Message = sequelize.define(
  "Message",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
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

    clientId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: "sender_request",
    },
  },

  {
    tableName: "messages",

    timestamps: true,

    updatedAt: false,

    charset: "utf8mb4",

    collate: "utf8mb4_unicode_ci",
  }
);

Message.belongsTo(User, {
  as: "sender",

  foreignKey: "senderId",

  onDelete: "RESTRICT",

  onUpdate: "CASCADE",
});

Message.belongsTo(User, {
  as: "recipient",

  foreignKey: "recipientId",

  onDelete: "RESTRICT",

  onUpdate: "CASCADE",
});

User.hasMany(Message, {
  as: "sentMessages",

  foreignKey: "senderId",
});

User.hasMany(Message, {
  as: "receivedMessages",

  foreignKey: "recipientId",
});

module.exports = Message;