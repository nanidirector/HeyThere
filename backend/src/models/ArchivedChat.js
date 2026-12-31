const {
  Model,
  DataTypes: T,
} = require("sequelize");

const User = require("./User");
const Message = require("./Message");

const {
  GroupMessage,
} = require("./groups");

const AppError = require("../utils/AppError");

class ArchivedChat extends Model {
  static async setup(sequelize, userType) {
    this.init(
      {
        scope: {
          type: T.ENUM("dm", "group"),
          primaryKey: true,
        },

        id: {
          type: T.INTEGER,
          primaryKey: true,
        },

        senderId: {
          type: userType,
          allowNull: false,
        },

        recipientId: {
          type: userType,
          allowNull: true,
        },

        groupId: {
          type: T.INTEGER,
          allowNull: true,
        },

        text: {
          type: T.TEXT,
          allowNull: false,
        },

        media: {
          type: T.JSON,
          allowNull: true,
        },

        clientId: {
          type: T.UUID,
          allowNull: false,
        },

        createdAt: {
          type: T.DATE(3),
          allowNull: false,
        },

        archivedAt: {
          type: T.DATE(3),
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: "ArchivedChat",
        timestamps: false,
        charset: "utf8mb4",
        engine: "InnoDB",

        indexes: [
          {
            unique: true,
            fields: [
              "scope",
              "senderId",
              "clientId",
            ],
          },

          {
            fields: [
              "scope",
              "senderId",
              "recipientId",
              "id",
            ],
          },

          {
            fields: [
              "scope",
              "groupId",
              "id",
            ],
          },
        ],
      }
    );

    this.belongsTo(User, {
      as: "sender",
      foreignKey: "senderId",
      constraints: false,
    });

    await this.sync();

    for (const [scope, Live] of [
      ["dm", Message],
      ["group", GroupMessage],
    ]) {
      Live.beforeCreate(async row => {
        const where = {
          scope,
          senderId: row.senderId,
          clientId: row.clientId,
        };

        const old = await this.findOne({
          where,
          attributes: ["id"],
        });

        if (old) {
          throw new AppError(
            "CONFLICT",
            "This message was already archived."
          );
        }
      });
    }
  }
}

module.exports = ArchivedChat;