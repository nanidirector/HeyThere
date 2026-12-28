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
  NODE_ENV,
} = process.env;

if (!DB_NAME || !DB_USER || !DB_PASSWORD) {
  throw new Error(
    "Please configure DB_NAME, DB_USER and DB_PASSWORD in backend/.env"
  );
}

const host = DB_HOST || "127.0.0.1";

const isLocalDevelopment =
  NODE_ENV === "development" &&
  ["localhost", "127.0.0.1", "::1"].includes(host);

const sequelize = new Sequelize(
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
  {
    host: host,

    port: Number(DB_PORT || 3306),

    dialect: "mysql",

    logging: false,

    dialectOptions: {
      allowPublicKeyRetrieval: isLocalDevelopment,
    },

    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

module.exports = sequelize;