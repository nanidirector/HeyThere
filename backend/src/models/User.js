const {
  Model,
  DataTypes,
} = require("sequelize");

class User extends Model {
  static setup(sequelize, idType) {
    this.init(
      {
        id: {
          type: idType,
          primaryKey: true,
          autoIncrement: true,
        },

        name: {
          type: DataTypes.STRING(80),
          allowNull: false,
        },

        email: {
          type: DataTypes.STRING(254),
          allowNull: false,
          unique: true,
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
        sequelize,

        tableName: "users",

        charset: "utf8mb4",

        collate: "utf8mb4_bin",
      }
    );
  }
}

module.exports = User;