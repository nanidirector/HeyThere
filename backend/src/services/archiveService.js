const {
  Op,
  QueryTypes,
  Transaction,
} = require("sequelize");

const Message = require("../models/Message");

const {
  GroupMessage,
} = require("../models/groups");

const ArchivedChat = require("../models/ArchivedChat");

const groups = require("./groupService");

const AppError = require("../utils/AppError");

const sources = [
  [
    Message,
    "dm",
    "messages",
    "recipientId, NULL",
  ],

  [
    GroupMessage,
    "group",
    "group_messages",
    "NULL, groupId",
  ],
];

async function moveBatch(source, cutoff) {
  const [
    Live,
    scope,
    table,
    targets,
  ] = source;

  const db = Live.sequelize;

  return db.transaction(
    {
      isolationLevel:
        Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    },

    async transaction => {
      const rows = await Live.findAll({
        attributes: ["id"],

        where: {
          createdAt: {
            [Op.lte]: cutoff,
          },
        },

        order: [
          ["createdAt", "ASC"],
          ["id", "ASC"],
        ],

        limit: 500,

        lock: transaction.LOCK.UPDATE,

        raw: true,

        transaction,
      });

      const ids = rows.map(row => row.id);

      if (!ids.length) {
        return 0;
      }

      const [, copied] = await db.query(
        "INSERT INTO ArchivedChat " +
          "(scope, id, senderId, recipientId, " +
          "groupId, text, media, clientId, " +
          "createdAt, archivedAt) " +
          "SELECT :scope, id, senderId, " +
          targets +
          ", text, media, clientId, " +
          "createdAt, UTC_TIMESTAMP(3) " +
          "FROM " +
          table +
          " WHERE id IN (:ids)",

        {
          type: QueryTypes.INSERT,

          replacements: {
            scope,
            ids,
          },

          transaction,
        }
      );

      if (copied !== ids.length) {
        throw new Error(
          "Archive copy count mismatch"
        );
      }

      const deleted = await Live.destroy({
        where: {
          id: ids,
        },

        transaction,
      });

      if (deleted !== copied) {
        throw new Error(
          "Archive delete count mismatch"
        );
      }

      return deleted;
    }
  );
}

exports.run = async (preview = true) => {
  const db = ArchivedChat.sequelize;

  const tables = await db.query(
    "SELECT ENGINE FROM information_schema.TABLES " +
      "WHERE TABLE_SCHEMA = DATABASE() " +
      "AND TABLE_NAME IN " +
      "('messages', 'group_messages', 'ArchivedChat')",

    {
      type: QueryTypes.SELECT,
    }
  );

  if (
    tables.length !== 3 ||
    tables.some(table => table.ENGINE !== "InnoDB")
  ) {
    throw new Error(
      "Check that all three message tables use InnoDB."
    );
  }

  const cutoff = new Date(
    Date.now() - 86400000
  );

  const totals = {};

  for (const source of sources) {
    const [Live, scope] = source;

    if (preview) {
      totals[scope] = await Live.count({
        where: {
          createdAt: {
            [Op.lte]: cutoff,
          },
        },
      });

      continue;
    }

    totals[scope] = 0;

    while (true) {
      const count = await moveBatch(
        source,
        cutoff
      );

      if (!count) {
        break;
      }

      totals[scope] += count;
    }
  }

  return {
    preview,
    cutoff: cutoff.toISOString(),
    ...totals,
  };
};

exports.history = async (
  me,
  scope,
  target,
  before
) => {
  const group = scope === "group";

  if (
    (!group && scope !== "dm") ||
    !/^[1-9]\d{0,19}$/.test(target) ||
    (group && Number(target) > 2147483647) ||
    (
      before !== undefined &&
      (
        typeof before !== "string" ||
        !/^[1-9]\d{0,9}$/.test(before) ||
        Number(before) > 2147483647
      )
    )
  ) {
    throw new AppError(
      "INVALID_INPUT",
      "Invalid history request."
    );
  }

  if (group) {
    await groups.checkMember(
      me,
      Number(target)
    );
  }

  const where = group
    ? {
        groupId: Number(target),
      }
    : {
        [Op.or]: [
          {
            senderId: me,
            recipientId: target,
          },
          {
            senderId: target,
            recipientId: me,
          },
        ],
      };

  if (before) {
    where.id = {
      [Op.lt]: Number(before),
    };
  }

  const options = {
    order: [["id", "DESC"]],

    limit: 51,

    include: group
      ? [
          {
            association: "sender",
            attributes: ["name"],
          },
        ]
      : [],
  };

  const Live = group
    ? GroupMessage
    : Message;

  const recent = await Live.findAll({
    ...options,
    where,
  });

  const older = await ArchivedChat.findAll({
    ...options,

    where: {
      ...where,
      scope,
    },
  });

  const byId = new Map(
    [...recent, ...older].map(row => [
      row.id,
      row,
    ])
  );

  const rows = [...byId.values()].sort(
    (a, b) => b.id - a.id
  );

  return {
    hasMore: rows.length > 50,

    messages: rows
      .slice(0, 50)
      .reverse()
      .map(row => ({
        id: row.id,
        senderId: row.senderId,
        groupId: row.groupId,
        senderName: row.sender?.name,
        text: row.text,
        media: row.media,
        at: row.createdAt.getTime(),

        mine:
          String(row.senderId) === String(me),
      })),
  };
};