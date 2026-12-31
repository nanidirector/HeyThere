require("dotenv").config({
  quiet: true,
});

const { CronJob } = require("cron");

const archive = require("../services/archiveService");

function failed(err) {
  console.error(
    "Archive failed",
    err.original?.code || err.message
  );
}

exports.start = () => {
  if (process.env.ARCHIVE_ENABLED !== "true") {
    return;
  }

  const job = CronJob.from({
    cronTime: "0 0 2 * * *",

    timeZone: "Asia/Kolkata",

    waitForCompletion: true,

    onTick: async () => {
      try {
        const result = await archive.run(false);

        console.log(
          "Archived",
          result
        );
      } catch (err) {
        failed(err);
      }
    },
  });

  job.start();

  console.log(
    "Next archive",
    job.nextDate().toISO()
  );

  return job;
};

if (require.main === module) {
  const db = require("../config/database");

  const initModels = require("../models/associations");

  async function main() {
    try {
      await initModels();

      const preview =
        process.argv[2] !== "--run";

      const result = await archive.run(preview);

      console.log(result);
    } finally {
      await db.close();
    }
  }

  main().catch(err => {
    failed(err);
    process.exitCode = 1;
  });
}