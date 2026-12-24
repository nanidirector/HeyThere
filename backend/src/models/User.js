const { DataTypes } = require("sequelize");

const sequelize = require("../config/database");

const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,

      primaryKey: true,

      autoIncrement: true,
    },

    name: {
      type: DataTypes.STRING(80),

      allowNull: false,

      validate: {
        notEmpty: true,

        len: [2, 80],
      },
    },

    email: {
      type: DataTypes.STRING(254),

      allowNull: false,

      unique: true,

      validate: {
        isEmail: true,
      },
    },

    phone: {
      type: DataTypes.STRING(16),

      allowNull: false,

      unique: true,
    },

    passwordHash: {
      type: DataTypes.STRING(255),

      allowNull: false,
    },
  },
  {
    tableName: "users",

    timestamps: true,

    charset: "utf8mb4",

    collate: "utf8mb4_bin",
  }
);

module.exports = User;