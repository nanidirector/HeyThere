const {
  Model,
  DataTypes: T,
} = require("sequelize");

const User = require("./User");

class Group extends Model {}

class Member extends Model {}

class GroupMessage extends Model {}

async function initGroups(sequelize, userType) {
  const options = {
    sequelize,
    charset: "utf8mb4",
    updatedAt: false,
  };

  const foreign = (type, model) => ({
    type,
    allowNull: false,
    references: {
      model,
      key: "id",
    },
  });

  Group.init(
    {
      name: {
        type: T.STRING(60),
        allowNull: false,
      },

      ownerId: foreign(userType, User),

      invite: {
        type: T.UUID,
        allowNull: false,
        unique: true,
      },
    },
    {
      ...options,
      tableName: "chat_groups",
    }
  );

  Member.init(
    {
      userId: {
        ...foreign(userType, User),
        primaryKey: true,
      },

      groupId: {
        ...foreign(T.INTEGER, Group),
        primaryKey: true,
      },
    },
    {
      ...options,
      tableName: "group_members",
    }
  );

  GroupMessage.init(
    {
      groupId: foreign(T.INTEGER, Group),

      senderId: {
        ...foreign(userType, User),
        unique: "group_request",
      },

      clientId: {
        type: T.UUID,
        allowNull: false,
        unique: "group_request",
      },

      text: {
        type: T.TEXT,
        allowNull: false,
      },

      media: {
        type: T.JSON,
        allowNull: true,
      },

      createdAt: {
        type: T.DATE(3),
        allowNull: false,
      },
    },
    {
      ...options,
      tableName: "group_messages",
      indexes: [
  {
    name: "group_archive_age",
    fields: ["createdAt", "id"],
  },

  {
    name: "group_history",
    fields: ["groupId", "id"],
  },
],
    }
  );

  Member.belongsTo(Group, {
    as: "group",
    foreignKey: "groupId",
  });

  GroupMessage.belongsTo(User, {
    as: "sender",
    foreignKey: "senderId",
  });

  await Group.sync();

  await Member.sync();

  await GroupMessage.sync();
}

module.exports = {
  initGroups,
  Group,
  Member,
  GroupMessage,
};