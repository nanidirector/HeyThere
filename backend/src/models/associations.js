const { DataTypes } = require("sequelize");

const db = require("../config/database");

const User = require("./User");

const Message = require("./Message");

// Normalize the datatype returned by MySQL

function sqlType(column) {
  return column.type
    .toLowerCase()
    .replace(/\(\d+\)/g, "")
    .trim();
}

// Verify that the required columns exist

function requireColumns(table, columns, names) {
  for (const name of names) {
    if (!columns[name]) {
      throw new Error(
        "Missing column " + table + "." + name
      );
    }
  }
}

// Initialize models and relationships

module.exports = async function initModels() {
  const qi = db.getQueryInterface();

  const types = {
    int: DataTypes.INTEGER,

    "int unsigned": DataTypes.INTEGER.UNSIGNED,

    bigint: DataTypes.BIGINT,

    "bigint unsigned": DataTypes.BIGINT.UNSIGNED,
  };

  let key = "int";

  // Read the existing users table

  if (await qi.tableExists("users")) {
    const users = await qi.describeTable("users");

    requireColumns("users", users, [
      "id",
      "name",
      "email",
      "phone",
      "passwordHash",
      "createdAt",
      "updatedAt",
    ]);

    key = sqlType(users.id);
  }

  if (!types[key]) {
    throw new Error(
      "Unsupported users.id type: " + key
    );
  }

  // Check an existing messages table

  if (await qi.tableExists("messages")) {
    const messages =
      await qi.describeTable("messages");

    requireColumns("messages", messages, [
      "id",
      "senderId",
      "recipientId",
      "text",
      "clientId",
      "createdAt",
    ]);

    for (const field of [
      "senderId",
      "recipientId",
    ]) {
      if (sqlType(messages[field]) !== key) {
        throw new Error(
          "messages." +
            field +
            " must match users.id (" +
            key +
            ")"
        );
      }
    }

    const indexes =
      await qi.showIndex("messages");

    const unique = indexes.some(
      index =>
        index.unique &&
        index.fields
          .map(field => field.attribute)
          .join(",") === "senderId,clientId"
    );

    if (!unique) {
      throw new Error(
        "Missing unique index on messages(senderId, clientId)"
      );
    }
  }

  // Initialize both Sequelize models

  User.setup(db, types[key]);

  Message.setup(db, types[key]);

  // Every message belongs to a sender

  Message.belongsTo(User, {
    as: "sender",

    foreignKey: "senderId",

    onDelete: "RESTRICT",
  });

  // Every message belongs to a recipient

  Message.belongsTo(User, {
    as: "recipient",

    foreignKey: "recipientId",

    onDelete: "RESTRICT",
  });

  // One user can send multiple messages

  User.hasMany(Message, {
    as: "sentMessages",

    foreignKey: "senderId",
  });

  // One user can receive multiple messages

  User.hasMany(Message, {
    as: "receivedMessages",

    foreignKey: "recipientId",
  });

  // Create missing database tables

 await User.sync();
await Message.sync();

await require("./groups").initGroups(db, types[key]);
await require("./ArchivedChat").setup(
  db,
  types[key]
);
  console.log(
    "User and message models ready. User ID type:",
    key
  );
};