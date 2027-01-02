require("dotenv").config({
  quiet: true,
});

const { Sequelize } = require("sequelize");

const {
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
  DB_PORT,
  NODE_ENV,
} = process.env;

const host = process.env.DB_HOST || "127.0.0.1";

if (!DB_NAME || !DB_USER || !DB_PASSWORD) {
  throw new Error(
    "Check DB_NAME, DB_USER and DB_PASSWORD in backend/.env"
  );
}

const local =
  NODE_ENV === "development" &&
  ["127.0.0.1", "localhost", "::1"].includes(host);

const sequelize = new Sequelize(
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
  {
    dialect: "mysql",

    host: host,

    port: Number(DB_PORT || 3306),

    logging: false,

    dialectOptions: {
      allowPublicKeyRetrieval: local,
      supportBigNumbers: true,
      bigNumberStrings: true,
      ssl:local ? undefined:{
        rejectUnauthorized:true
      }
    },
  }
);

module.exports = sequelize;
