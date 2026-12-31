const test = require("node:test");
const assert = require("node:assert/strict");

const {
  suggest,
} = require("../src/services/aiService");

const User = require("../src/models/User");
const Message = require("../src/models/Message");

const {
  Member,
} = require("../src/models/groups");

test(
  "AI uses the right mode and rejects unsafe or unrelated context",
  async t => {
    t.mock.method(
      User,
      "findByPk",
      async () => ({
        id: 2,
      })
    );

    t.mock.method(
      Message,
      "findAll",
      async () => [
        {
          id: 1,
          senderId: 1,
          text: "Hi 🙂",
        },
        {
          id: 2,
          senderId: 2,
          text: "Lunch?",
        },
      ]
    );

    t.mock.method(
      Member,
      "findOne",
      async () => null
    );

    const calls = [];

    const fake = async data => {
      calls.push(data);

      return {
        candidates: [
          {
            finishReason: "STOP",
          },
        ],

        text: JSON.stringify({
          suggestions: [
            "Sure!",
            "What time?",
            "SURE!",
          ],
        }),
      };
    };

    const run = changes =>
      suggest(
        1,
        {
          scope: "dm",
          target: "2",
          ids: [1, 2],
          draft: "",
          ...changes,
        },
        new AbortController().signal,
        fake
      );

    assert.equal(
      (await run({})).length,
      2
    );

    assert.equal(
      calls[0].mode,
      "reply"
    );

    assert.equal(
      calls[0].style.emoji,
      true
    );

    await run({
      draft: "Meet at ",
    });

    assert.equal(
      calls[1].mode,
      "predict"
    );

    assert.deepEqual(
      await run({
        draft: "OTP 123456",
      }),
      []
    );

    assert.deepEqual(
      await run({
        ids: [1],
      }),
      []
    );

    await assert.rejects(
      run({
        scope: "group",
      }),
      {
        code: "FORBIDDEN",
      }
    );

    await assert.rejects(
      run({
        ids: [99],
      }),
      {
        code: "FORBIDDEN",
      }
    );

    assert.equal(calls.length, 2);
  }
);