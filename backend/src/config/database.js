const { Sequelize } = require("sequelize");

require("dotenv").config({
  quiet: true,
});

const {
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
  DB_HOST,
  DB_PORT,
} = process.env;

if (!DB_NAME || !DB_USER || !DB_PASSWORD) {
  throw new Error(
    "Set DB_NAME, DB_USER and DB_PASSWORD in backend/.env"
  );
}

const sequelize = new Sequelize(
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
  {
    host: DB_HOST || "127.0.0.1",

    port: Number(DB_PORT || 3306),

    dialect: "mysql",

    logging: false,

    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

module.exports = sequelize;